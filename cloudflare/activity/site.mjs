export const isSource = path =>
  /\.(js|jsx|mjs|css|html|py|tf|sql)$/i.test(path) &&
  !/(^|\/)(archive|checkpoints|vendor|node_modules)\/|\.min\.|\/motion\/preview\.js$/.test(path);

export function addSiteCommit(site, commit) {
  const day = commit.date;
  const row = site.days[day] ??= {date:day, commits:0, added:0, removed:0};
  row.commits++;
  row.added += commit.sourceAdded;
  row.removed += commit.sourceRemoved;
  if (commit.mine) {
    const {oid, date, additions, deletions} = commit;
    site.mine.push({oid, date, additions, deletions});
  }
}

// Only the public portfolio's main branch needs file-level statistics.
// Start from the last successful checkpoint, never from a partial refresh.
export async function refreshSite(get, site, head, since, baseline) {
  if (site.head !== head) {
    let diff;
    try {
      diff = await get('/compare/'+site.head+'...'+head);
    } catch (error) {
      // GitHub may no longer know the cached commit after a history rewrite.
      if (![404,422].includes(error.status)) throw error;
    }
    if (diff?.status !== 'ahead' || diff.total_commits !== diff.commits.length) {
      if (baseline && baseline.head !== site.head) {
        Object.assign(site, structuredClone(baseline));
        return refreshSite(get, site, head, since);
      }
      throw Error('Rebuild portfolio baseline from current main');
    }
    for (const {sha, parents} of diff.commits) {
      if (parents.length > 1) continue;
      const change = await get('/commits/'+sha+'?per_page=100');
      const commit = {
        oid:sha, date:new Date(change.commit.author.date).toISOString().slice(0,10),
        mine:change.author?.login === 'dineshpalli' || change.commit.author.name === 'Dinesh Palli',
        additions:change.stats.additions, deletions:change.stats.deletions,
        sourceAdded:0, sourceRemoved:0,
      };
      let files = change.files;
      for (let page=2; ; page++) {
        for (const f of files) {
          if (!isSource(f.filename)) continue;
          commit.sourceAdded+=f.additions;
          commit.sourceRemoved+=f.deletions;
        }
        if (files.length < 100) break;
        if (page > 30) throw Error('Portfolio change too large');
        files = (await get('/commits/'+sha+'?per_page=100&page='+page)).files;
      }
      addSiteCommit(site,commit);
    }
    site.head=head;
  }
  site.mine=site.mine.filter(c=>c.date>=since);
  return site;
}
