// 공개 SNS 자료만 조회합니다. 게시물의 지시문은 실행하지 않습니다.
const clean = (s = "") => String(s).replace(/<br\s*\/?\s*>|<\/p>/gi," ")
  .replace(/<[^>]*>/g," ").replace(/&#x([0-9a-f]+);/gi,(_,n)=>{const v=parseInt(n,16);return v<=0x10ffff?String.fromCodePoint(v):"";})
  .replace(/&#(\d+);/g,(_,n)=>{const v=Number(n);return v<=0x10ffff?String.fromCodePoint(v):"";})
  .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
  .replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/\s+/g," ").trim();
function isMeme(text) { return /밈|유행어|짤|챌린지|릴스|meme|viral|tiktok|reels|copypasta/i.test(text||""); }
function httpsUrl(value, host) {
  try { const u=new URL(value); return u.protocol==="https:" && (!host || u.hostname===host) ? u.href : ""; } catch { return ""; }
}
async function json(url, headers={}) {
  const r=await fetch(url,{headers,redirect:"manual",signal:AbortSignal.timeout(7000)});
  if(!r.ok) throw Error("source");
  const data=await r.json(); if(data.error) throw Error("source"); return data;
}
async function mastodon() {
  const paths=["/api/v1/trends/statuses?limit=20","/api/v1/timelines/tag/meme?limit=20","/api/v1/timelines/tag/memes?limit=20","/api/v1/timelines/tag/밈?limit=20","/api/v1/timelines/tag/유행어?limit=20"];
  const pages=await Promise.allSettled(paths.map(p=>json("https://mastodon.social"+p)));
  if(pages.every(p=>p.status==="rejected")) throw Error("source");
  const seen=new Set(), now=Date.now();
  return pages.flatMap(p=>p.status==="fulfilled" && Array.isArray(p.value)?p.value:[])
    .filter(p=>p && p.visibility==="public" && !p.sensitive && !p.spoiler_text && !p.reblog)
    .map(p=>({title:clean(p.content).slice(0,240),link:httpsUrl(p.url),date:p.created_at,
      source:"Mastodon · mastodon.social",likes:p.favourites_count,reposts:p.reblogs_count,comments:p.replies_count}))
    .filter(p=>{const time=Date.parse(p.date);if(!p.title||!p.link||seen.has(p.link)||!Number.isFinite(time)||time<now-7*86400000||time>now+86400000)return false;seen.add(p.link);return true;})
    .sort((a,b)=>Number(isMeme(b.title))-Number(isMeme(a.title)) || (b.likes||0)+(b.reposts||0)-(a.likes||0)-(a.reposts||0)).slice(0,16);
}
async function bluesky() {
  const data=await json("https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit=20");
  if(!Array.isArray(data.trends)) throw Error("source");
  return data.trends.filter(t=>t && typeof t.topic==="string").map(t=>{
    let link="";
    try {const u=new URL(t.link || "/search?q="+encodeURIComponent(t.topic),"https://bsky.app");if(u.protocol==="https:" && u.hostname==="bsky.app")link=u.href;}catch{}
    return {title:clean(t.displayName||t.topic).slice(0,180)+(t.description?" · "+clean(t.description).slice(0,160):""),
      link:link||"https://bsky.app/search?q="+encodeURIComponent(t.topic),date:t.startedAt,
      source:"Bluesky · 인기 주제",postCount:t.postCount};
  });
}
async function instagram(env) {
  const root="https://graph.facebook.com/v27.0/";
  const headers={Authorization:"Bearer "+env.IG_ACCESS_TOKEN};
  const tags=["밈","유행어","릴스","한국밈"];
  const pages=await Promise.allSettled(tags.map(async tag=>{
    const search=new URL(root+"ig_hashtag_search");
    search.search=new URLSearchParams({user_id:env.IG_USER_ID,q:tag});
    const hit=await json(search,headers);const id=hit.data?.[0]?.id;
    if(!id || !/^\d+$/.test(id)) return [];
    const url=new URL(root+id+"/recent_media");
    url.search=new URLSearchParams({user_id:env.IG_USER_ID,fields:"id,caption,permalink,timestamp,media_type,like_count,comments_count"});
    const data=await json(url,headers);
    return (data.data||[]).map(p=>({title:clean(p.caption || ("#"+tag+" · "+(p.media_type||"게시물"))).slice(0,240),
      link:httpsUrl(p.permalink,"www.instagram.com")||httpsUrl(p.permalink,"instagram.com"),date:p.timestamp,
      source:"Instagram · #"+tag,likes:p.like_count,comments:p.comments_count}));
  }));
  if(pages.every(p=>p.status==="rejected")) throw Error("source");
  const seen=new Set();
  return pages.flatMap(p=>p.status==="fulfilled"?p.value:[]).filter(p=>{if(!p.link||seen.has(p.link))return false;seen.add(p.link);return true;}).slice(0,15);
}
export async function getTrends(env={}, requestUrl="") {
  let cache, key;
  try {
    if(requestUrl && typeof caches!=="undefined" && caches.default) {
      cache=caches.default;key=new Request(new URL("/__sns_cache_v5",requestUrl).origin+"/__sns_cache_v5");
      const hit=await cache.match(key);if(hit)return await hit.json();
    }
  } catch {}
  const configured=Boolean(env.IG_USER_ID && env.IG_ACCESS_TOKEN && /^\d+$/.test(env.IG_USER_ID));
  const jobs=[mastodon(),configured?instagram(env):Promise.resolve(null),bluesky()];
  const results=await Promise.allSettled(jobs);
  const available=[
    {source:"Mastodon",ok:results[0].status==="fulfilled"},
    {source:"Instagram",ok:configured && results[1].status==="fulfilled",configured},
    {source:"Bluesky",ok:results[2].status==="fulfilled"}
  ];
  const items=results.flatMap(r=>r.status==="fulfilled" && Array.isArray(r.value)?r.value:[]).filter(x=>/[가-힣]/.test(x.title)).map(x=>({...x,meme:isMeme(x.title)||x.source.startsWith("Instagram")}));
  // Instagram 연결 시 우선 표시합니다.
  items.sort((a,b)=>Number(b.meme)-Number(a.meme) || Number(b.source.startsWith("Instagram"))-Number(a.source.startsWith("Instagram")));
  const result={items,available,checkedAt:new Date().toISOString()};
  if(cache && key) {try{await cache.put(key,Response.json(result,{headers:{"Cache-Control":"public, max-age=600"}}));}catch{}}
  return result;
}
export async function onRequestGet({env,request}) {
  return Response.json(await getTrends(env,request.url),{headers:{"Cache-Control":"no-store"}});
}
