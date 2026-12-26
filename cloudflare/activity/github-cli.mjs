import {execFileSync} from 'node:child_process';

const gh=(path,body)=>{
  const args=['api','--hostname','github.com',path];
  if(body) args.push('--input','-');
  try {
    return JSON.parse(execFileSync('gh',args,{
      stdio:['pipe','pipe','pipe'],input:body && JSON.stringify(body),maxBuffer:12e6,
    }));
  } catch { throw Error('GitHub CLI read failed. Check access to personal GitHub repositories.'); }
};
export const api={
  graphql(query,variables){
    const res=gh('graphql',{query,variables});
    if(res.errors?.length || !res.data) throw Error('Incomplete GitHub response');
    return res.data;
  },
  get:path=>gh('repos/dineshpalli/cloudresumechallenge-azure'+path),
};
