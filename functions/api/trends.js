import { curated } from "../_memes.js";

function decode(s="") {
  return String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1")
    .replace(/&#x([0-9a-f]+);/gi,(_,n)=>{const v=parseInt(n,16);return v<=0x10ffff?String.fromCodePoint(v):"";})
    .replace(/&#(\d+);/g,(_,n)=>{const v=Number(n);return v<=0x10ffff?String.fromCodePoint(v):"";})
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").trim();
}
function field(xml,tag) {
  const m=xml.match(new RegExp("<"+tag+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/"+tag+">","i"));
  return m?decode(m[1]):"";
}
function youtubeLink(value) {
  try {
    let u=new URL(value);
    if(u.hostname==="www.bing.com" || u.hostname==="bing.com") {
      const enc=u.searchParams.get("u");
      if(enc?.startsWith("a1")) {
        const b=enc.slice(2).replace(/-/g,"+").replace(/_/g,"/");
        u=new URL(atob(b));
      }
    }
    const host=u.hostname.replace(/^www\./,"");
    let id="";
    if(host==="youtube.com") id=u.searchParams.get("v")||u.pathname.match(/^\/(?:shorts|live)\/([\w-]{11})/)?.[1]||"";
    if(host==="youtu.be") id=u.pathname.slice(1);
    return /^[\w-]{11}$/.test(id)?"https://www.youtube.com/watch?v="+id:"";
  } catch { return ""; }
}
async function request(url,headers={}) {
  const r=await fetch(url,{headers,redirect:"manual",signal:AbortSignal.timeout(7000)});
  if(!r.ok) throw Error("source");
  return r;
}
function recent(date,days=60) {
  const n=Date.parse(date);return Number.isFinite(n) && n>Date.now()-days*86400000 && n<=Date.now()+86400000;
}
function video(title,link,date,source) {
  return {thumbnail:"https://i.ytimg.com/vi/"+new URL(link).searchParams.get("v")+"/hqdefault.jpg",title:decode(title).replace(/<[^>]*>/g,"").slice(0,180),link,date,source,kind:"참고 영상",meme:true,
    description:"영상 제목으로 찾은 참고 자료입니다. 영상 내용과 실제 밈 여부는 확인이 필요합니다."};
}
// 공개 웹 검색 RSS. 검색 결과는 영상 제목과 링크만 사용합니다.
async function searchRss() {
  const url=new URL("https://www.bing.com/search");
  url.search=new URLSearchParams({q:'site:youtube.com/watch "밈 정리" OR "요즘 밈"',format:"rss",setlang:"ko-KR",cc:"KR"});
  const xml=(await (await request(url)).text()).slice(0,500000);
  return [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,12).map(m=>{
    const title=field(m[1],"title"),link=youtubeLink(field(m[1],"link")),date=field(m[1],"pubDate");
    return title && link && /[가-힣]/.test(title) && /밈|유행어|챌린지/.test(title) && recent(date)
      ?video(title,link,date,"웹 검색 · YouTube"):null;
  }).filter(Boolean);
}
// 키가 있을 때만 공식 YouTube Data API를 사용합니다.
async function youtube(env) {
  const url=new URL("https://youtube.googleapis.com/youtube/v3/search");
  url.search=new URLSearchParams({part:"snippet",type:"video",q:"밈|유행어|밈정리",regionCode:"KR",relevanceLanguage:"ko",
    publishedAfter:new Date(Date.now()-45*86400000).toISOString(),order:"date",maxResults:"15"});
  const data=await (await request(url,{"X-Goog-Api-Key":env.YOUTUBE_API_KEY})).json();
  return (data.items||[]).filter(x=>/^[\w-]{11}$/.test(x.id?.videoId||"") && /[가-힣]/.test(x.snippet?.title||""))
    .map(x=>video(x.snippet.title,"https://www.youtube.com/watch?v="+x.id.videoId,x.snippet.publishedAt,"YouTube Data API"));
}
export async function getMemes(env={},requestUrl="") {
  let cache,key;
  try {
    if(requestUrl && typeof caches!=="undefined" && caches.default) {
      cache=caches.default;key=new Request(new URL("/__meme_cache_v2",requestUrl).href);
      const hit=await cache.match(key);if(hit)return await hit.json();
    }
  } catch {}
  const configured=Boolean(env.YOUTUBE_API_KEY);
  const jobs=await Promise.allSettled([searchRss(),configured?youtube(env):Promise.resolve([])]);
  const seen=new Set(),dynamic=jobs.flatMap(r=>r.status==="fulfilled"?r.value:[])
    .filter(x=>{if(!x.link||seen.has(x.link))return false;seen.add(x.link);return true;}).slice(0,10);
  const result={items:[...curated,...dynamic],checkedAt:new Date().toISOString(),
    available:[{source:"웹 검색",ok:jobs[0].status==="fulfilled"},{source:"YouTube",ok:configured&&jobs[1].status==="fulfilled",configured}]};
  if(cache&&key){try{await cache.put(key,Response.json(result,{headers:{"Cache-Control":"public, max-age=3600"}}));}catch{}}
  return result;
}
export async function onRequestGet({env,request}) {
  return Response.json(await getMemes(env,request.url),{headers:{"Cache-Control":"no-store"}});
}

