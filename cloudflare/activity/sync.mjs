import {refreshSite} from './site.mjs';

const dayMs=86400000;
const day=t=>new Date(t).toISOString().slice(0,10);
const valid=n=>Number.isSafeInteger(n) && n>=0;
const repoFields=`id isPrivate refs(refPrefix:"refs/heads/",first:100){
  pageInfo{hasNextPage} nodes{target{oid ... on Commit {committedDate}}}
}`;
const profile=`query($start:DateTime!, $middle:DateTime!, $next:DateTime!, $end:DateTime!) {
  repository(owner:"dineshpalli", name:"cloudresumechallenge-azure"){ref(qualifiedName:"refs/heads/main"){target{oid}}}
  viewer {
    id login createdAt
    repositories(first:100, affiliations:[OWNER,COLLABORATOR,ORGANIZATION_MEMBER]){
      pageInfo{hasNextPage} nodes{...Repo}
    }
    earlier:contributionsCollection(from:$start,to:$middle){...Period}
    later:contributionsCollection(from:$next,to:$end){...Period}
  }
}
fragment Period on ContributionsCollection {
  contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}
  commitContributionsByRepository(maxRepositories:100){repository{...Repo}}
}
fragment Repo on Repository { ${repoFields} }`;

// Two half-windows avoid GitHub's one-year query boundary on non-leap years.
export function calendarTotals(periods, since, asOf) {
  const totals={}, seen=new Set();
  for(const {contributionCalendar:calendar} of periods){
    let sum=0;
    for(const week of calendar.weeks){
      for(const {date,contributionCount:n} of week.contributionDays){
        if(date<since || date>asOf || seen.has(date) || !valid(n)) throw Error('Invalid calendar day');
        seen.add(date);
        sum+=n;
        if(n) totals[date]=n;
      }
    }
    if(sum!==calendar.totalContributions) throw Error('Invalid calendar total');
  }
  for(let t=Date.parse(since);t<=Date.parse(asOf);t+=dayMs) {
    if(!seen.has(day(t))) throw Error('Incomplete calendar');
  }
  return totals;
}

export async function lineTotals(graphql,viewer,periods,site,since,asOf,end) {
  const repos=new Map(viewer.repositories.nodes.map(repo=>[repo.id,repo]));
  for(const period of periods) {
    for(const {repository:r} of period.commitContributionsByRepository) repos.set(r.id,r);
  }
  if(viewer.repositories.pageInfo.hasNextPage || !viewer.repositories.nodes.some(r=>r.isPrivate)){
    throw Error('Incomplete repository access');
  }
  const start=new Date(Date.parse(since)-dayMs).toISOString();
  const queue=[], tips=new Set();
  for(const {id,refs} of repos.values()){
    if(!refs || refs.pageInfo.hasNextPage) throw Error('Incomplete branch history');
    for(const {target} of refs.nodes){
      if(!target || target.committedDate<start || tips.has(target.oid)) continue;
      tips.add(target.oid);
      queue.push({id,tip:target.oid,after:null});
    }
  }
  // Include portfolio author history from before the personal account was linked.
  const commits=new Map(site.mine.map(c=>[c.oid,c]));
  while(queue.length){
    const batch=queue.splice(0,10);
    const fields=batch.map(({id,tip,after},i)=>`r${i}:node(id:${JSON.stringify(id)}){... on Repository{
      object(oid:${JSON.stringify(tip)}){... on Commit{
        history(first:100,after:${JSON.stringify(after)},since:$start,until:$end,author:{id:$author}){
          pageInfo{hasNextPage endCursor}
          nodes{oid authoredDate additions deletions parents(first:1){totalCount}}
        }
      }}
    }}`);
    const data=await graphql('query($author:ID!, $start:GitTimestamp!, $end:GitTimestamp!){'+fields.join('\n')+'}',{author:viewer.id,start,end});
    batch.forEach((job,i)=>{
      const history=data['r'+i].object.history;
      for(const c of history.nodes){
        if(!c.oid || !valid(c.parents.totalCount)) throw Error('Invalid commit');
        if(c.parents.totalCount>1 || commits.has(c.oid)) continue;
        commits.set(c.oid,{...c,date:day(c.authoredDate)});
      }
      if(history.pageInfo.hasNextPage) {
        if(!history.pageInfo.endCursor) throw Error('Missing cursor');
        queue.push({...job,after:history.pageInfo.endCursor});
      }
    });
  }
  const changes={};
  for(const {date,additions,deletions} of commits.values()){
    if(date<since || date>asOf) continue;
    if(!valid(additions) || !valid(deletions)) throw Error('Invalid line counts');
    if(!additions && !deletions) continue;
    const row=changes[date] ??= {added:0,removed:0};
    row.added+=additions;
    row.removed+=deletions;
  }
  return changes;
}

export async function calendarWindow(api,now) {
  const asOf=day(now);
  const midnight=Date.parse(asOf);
  const since=day(midnight-365*dayMs);
  const end=new Date(now).toISOString();
  const split=midnight-182*dayMs;
  const {viewer,repository}=await api.graphql(profile,{
    start:since+'T00:00:00Z',middle:day(split-dayMs)+'T23:59:59Z',next:day(split)+'T00:00:00Z',end,
  });
  if(viewer.login!=='dineshpalli') throw Error('Unexpected account');
  const periods=[viewer.earlier,viewer.later];
  const totals=calendarTotals(periods,since,asOf);
  return {viewer,repository,periods,totals,since,asOf,end};
}

export async function collect(api,site,now,baseline) {
  const {viewer,repository,periods,totals,since,asOf,end}=await calendarWindow(api,now);
  await refreshSite(api.get,site,repository.ref.target.oid,since,baseline);
  const changes=await lineTotals(api.graphql,viewer,periods,site,since,asOf,end);
  const siteDays=Object.values(site.days).sort((a,b)=>a.date.localeCompare(b.date));
  return {asOf,totals,changes,siteDays,refreshedAt:end};
}

export const saveSql=`INSERT INTO github_activity(id, refreshed_at, payload, site_cache)
  VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET
  refreshed_at=excluded.refreshed_at, payload=excluded.payload, site_cache=excluded.site_cache
  WHERE excluded.refreshed_at > github_activity.refreshed_at`;

export async function sync(db,api,baseline,now) {
  const previous=await db.prepare("SELECT site_cache FROM github_activity WHERE id = 1").first();
  const cached=previous && JSON.parse(previous.site_cache);
  // Only extend checkpoints derived from this build's UTC baseline.
  // Legacy caches lack baselineHead and used local dates for some commits.
  const site=cached?.baselineHead===baseline.head ? cached : structuredClone(baseline);
  site.baselineHead=baseline.head;
  const data=await collect(api,site,now,baseline);
  // One conditional write. A failed or delayed run cannot replace fresher data.
  await db.prepare(saveSql).bind(data.refreshedAt,JSON.stringify(data),JSON.stringify(site)).run();
  return data;
}
