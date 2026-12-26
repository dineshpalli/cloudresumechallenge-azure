import baseline from './baseline.json' with {type:'json'};
import {sync} from './sync.mjs';

function github(token){
  if(!token) throw Error('Missing GitHub credential');
  let requests=0;
  async function request(path,body) {
    if(++requests>46) throw Error('Activity request limit reached');
    const result=await fetch('https://api.github.com'+path,{
      // This Workers compatibility date supports manual redirects. The
      // result.ok check below rejects 3xx without forwarding credentials.
      method:body?'POST':'GET', redirect:'manual',
      headers:{Authorization:'Bearer '+token,'User-Agent':'portfolio-activity',
        Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:body && JSON.stringify(body),
    });
    if(!result.ok) throw Object.assign(Error('GitHub request failed ('+result.status+')'),{status:result.status});
    return result.json();
  }
  return {
    async graphql(query,variables){
      const response=await request('/graphql',{query,variables});
      if(response.errors?.length || !response.data) throw Error('Incomplete GitHub response');
      return response.data;
    },
    get:path=>request('/repos/dineshpalli/cloudresumechallenge-azure'+path),
  };
}

export default {
  async scheduled(event,env) {
    await sync(env.DB,github(env.GITHUB_TOKEN),baseline,event.scheduledTime);
  },
};
