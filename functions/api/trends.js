// 공개 RSS를 읽습니다. 사용자 입력은 외부 검색 서비스에 전송하지 않습니다.
const feeds = [
  { name: "Google 트렌드 · 한국 검색", url: "https://trends.google.com/trending/rss?geo=KR" },
  { name: "Google 뉴스 · 밈·숏폼", url: "https://news.google.com/rss/search?q=" + encodeURIComponent("인터넷 밈 OR 유행어 OR 인스타그램 트렌드") + "&hl=ko&gl=KR&ceid=KR:ko" }
];
function decode(s = "") {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => { const v = parseInt(n,16); return v <= 0x10ffff ? String.fromCodePoint(v) : ""; })
    .replace(/&#(\d+);/g, (_, n) => { const v = Number(n); return v <= 0x10ffff ? String.fromCodePoint(v) : ""; })
    .replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").trim();
}
function field(xml, tag) {
  const m = xml.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)<\/" + tag + ">","i"));
  return m ? decode(m[1]) : "";
}
export async function getTrends() {
  const results = await Promise.all(feeds.map(async feed => {
    try {
      const r = await fetch(feed.url, { signal: AbortSignal.timeout(7000), headers: { "Accept": "application/rss+xml, application/xml, text/xml" } });
      if (!r.ok) throw new Error("feed");
      const xml = (await r.text()).slice(0, 500000);
      const items = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,12).map(m => {
        const title = field(m[1],"title").slice(0,220);
        const raw = field(m[1],"link");
        let link = "";
        try { const u = new URL(raw); if (u.protocol === "https:" && (u.hostname === "news.google.com" || u.hostname === "trends.google.com")) link = u.href; } catch {}
        return { title, link, date: field(m[1],"pubDate"), source: feed.name };
      }).filter(x => x.title);
      return items;
    } catch { return []; }
  }));
  return { items: results.flat(), checkedAt: new Date().toISOString(), available: results.map((r,i) => ({ source: feeds[i].name, ok: r.length > 0 })) };
}
export async function onRequestGet() {
  return Response.json(await getTrends(), { headers: { "Cache-Control": "no-store" } });
}
