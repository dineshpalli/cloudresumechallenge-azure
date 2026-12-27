import {pruneFitness, saveFitness} from '../activity/fitness.mjs';

const reply=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});

// Only the phone needs the random write key. The server stores its digest.
async function authorized(request,expected) {
  const key=request.headers.get('X-Sync-Key') || '';
  if(!/^[a-f0-9]{40}$/.test(key)) return false;
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  return hex===expected;
}

export default {
  async scheduled(_event,env) {
    await pruneFitness(env.DB);
  },
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.protocol!=='https:' || url.pathname!=='/sync' || url.search || !env.FITNESS_WRITE_SHA256) return reply(404);
    if(request.method!=='POST') return reply(405);
    if(!await authorized(request,env.FITNESS_WRITE_SHA256)) return reply(401);
    // Shortcuts sends the output as a File. The MIME type can vary.
    const size=Number(request.headers.get('Content-Length'));
    if(!Number.isInteger(size) || size<1 || size>65536 || request.headers.has('Content-Encoding')) return reply(413);
    const days=await request.json().catch(()=>null);
    try {
      return reply(await saveFitness(env.DB,days) ? 204 : 400);
    } catch {
      return reply(503);
    }
  }
};
