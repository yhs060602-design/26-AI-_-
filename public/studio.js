const $=id=>document.getElementById(id);
function crc32(bytes){
  let crc=0xffffffff;
  for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
async function saveZip(){
  if(!canvases.length)return;if(plan.cards.some((_,i)=>!photos[i])&&!confirm("이미지가 없는 장은 문구만 저장돼요. 계속할까요?"))return;
  $("saveAll").disabled=true;
  try{
    const enc=new TextEncoder(),parts=[],central=[];let offset=0,centralSize=0;
    const header=(size)=>{const b=new Uint8Array(size);return [b,new DataView(b.buffer)];};
    for(let i=0;i<canvases.length;i++){
      const blob=await new Promise((resolve,reject)=>canvases[i].toBlob(b=>b?resolve(b):reject(Error()),"image/png"));
      const data=new Uint8Array(await blob.arrayBuffer()),name=enc.encode("card-"+String(i+1).padStart(2,"0")+".png"),crc=crc32(data);
      const [l,lv]=header(30);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);
      const [c,cv]=header(46);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);
      parts.push(l,name,data);central.push(c,name);offset+=l.length+name.length+data.length;centralSize+=c.length+name.length;
    }
    const [end,ev]=header(22);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,canvases.length,true);ev.setUint16(10,canvases.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
    const url=URL.createObjectURL(new Blob([...parts,...central,end],{type:"application/zip"})),a=document.createElement("a");a.href=url;a.download="card-news-designs.zip";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{$("status").textContent="ZIP 저장에 실패했습니다. 각 카드에서 PNG를 저장해 주세요.";}
  finally{$("saveAll").disabled=false;}
}
const ids="topic target goal brand tone style count color note".split(" "), work=$("work"),statusBox=$("status");
let feed=[], matches=[], pick,ideas=[],idea,plan,canvases=[],index=0,busy=false,step=0;
const values=()=>Object.fromEntries(ids.map(k=>[k,$(k).value]));
function node(tag,t,cl){const n=document.createElement(tag);n.textContent=t||"";if(cl)n.className=cl;return n}
function btn(t,fn,cl){let b=node("button",t,cl);b.onclick=fn;return b}
function row(...nodes){const d=node("div","","row");d.append(...nodes);return d}
function info(t){statusBox.textContent=t}
function page(n,title){
 step=n;info("");$("library").hidden=true;$("start").hidden=!!n;work.replaceChildren();
 document.querySelector("nav").replaceChildren(...["입력","밈 선택","콘셉트","시안","편집·저장"].map((t,i)=>node("span","0"+(i+1)+"  "+t,i===n?"on":"")));
 if(n)work.append(node("h1",title));window.scrollTo(0,0)
}
function art(cv,card,i,total,style=$("style").value){
 const col=$("color").value,ink="#17241e",paper="#fffef8",rgb=col.slice(1).match(/../g).map(x=>parseInt(x,16)),fg=rgb[0]*.3+rgb[1]*.58+rgb[2]*.12>145?ink:paper;
 cv.width=1080;cv.height=1350;cv.setAttribute("aria-label",card.headline+" "+card.body);cv.setAttribute("role","img");
 const c=cv.getContext("2d");c.scale(3,3);const {rounded,lines}=Backbone;
 function box(x,y,w,h,r,color){rounded(c,x,y,w,h,r,color)}
 function txt(t,x,y,w,h,s,weight,color=ink,family="Pretendard,sans-serif"){
 let a;do{c.font=weight+" "+s+"px "+family;a=lines(c,String(t).replace(/\s+/g," "),w);if(a.length*s*1.2<=h)break;s--}while(s>6);
 c.textBaseline="top";c.fillStyle=color;a.forEach((l,k)=>c.fillText(l,x,y+k*s*1.2,w))}
 const a=card.headline,b=card.body,brand=$("brand").value||"넘김",num=String(i+1).padStart(2,"0")+"   /   "+total;
 const photo=cv.id==="preview"?null:photos[i]?.img;
 function imageAt(x,y,w,h){
  const scale=Math.max(w/photo.width,h/photo.height),sw=w/scale,sh=h/scale;
  c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)/2,sw,sh,x,y,w,h);
 }
 function mast(color){txt(brand,20,18,232,20,14,800,color);txt(num,278,19,70,18,12,750,color)}
 box(0,0,360,450,0,paper);
 if(!photo){
  box(0,0,360,450,0,col);mast(fg);
  txt(a,21,89,318,176,49,900,fg);box(22,291,46,4,0,fg);txt(b,22,320,316,105,21,550,fg);return
 }
 if(style==="매거진형"&&(i===0||i===total-1)||style==="감성형"){
  imageAt(0,0,360,450);
  const g=c.createLinearGradient(0,0,0,450);g.addColorStop(0,"#000a");g.addColorStop(.24,"#0000");g.addColorStop(.45,"#0002");g.addColorStop(.68,"#000b");g.addColorStop(1,"#000f");box(0,0,360,450,0,g);mast(paper);
  box(22,246,60,5,0,col);txt(a,20,263,320,92,39,850,paper,style==="감성형"?"serif":"Pretendard,sans-serif");txt(b,22,365,316,72,18,500,paper)
 }else if(style==="밈형"){
  box(0,0,360,450,0,col);mast(fg);txt(a,18,47,324,72,32,900,fg);imageAt(12,126,336,232);box(12,358,336,80,0,ink);txt(b,24,368,312,60,22,750,paper)
 }else if(style==="정보형"){
  box(0,0,360,450,0,col);mast(fg);imageAt(18,50,324,211);box(18,261,324,172,0,paper);txt(a,32,276,296,72,31,850,ink);txt(b,32,353,296,68,18,500,ink)
 }else{
  imageAt(0,0,360,263);box(0,263,360,187,0,col);box(14,13,332,30,3,paper);mast(ink);txt(a,19,281,322,78,33,900,fg);txt(b,20,365,320,71,18,550,fg)
 }
}
let photos=[];
async function photoFrom(blob){
 const img=new Image(),url=URL.createObjectURL(blob);
 try{img.src=url;await img.decode();return {img,blob}}finally{URL.revokeObjectURL(url)}
}
async function paint(i){
 const card=plan.cards[i];
 const scene=(card.scene?.trim()||[$("topic").value,card.headline,card.body].join(" ")).slice(0,700);
 const r=await fetch("/api/image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({scene,style:card.style||$("style").value,color:$("color").value}),signal:AbortSignal.timeout(65000)});
 if(!r.ok)throw Error("이미지 생성에 실패했어요. 잠시 후 다시 시도해 주세요.");
 photos[i]=await photoFrom(await r.blob());
 art(canvases[i],card,i,plan.cards.length,card.style);
}
async function paintSet(){
 const queue=plan.cards.map((_,i)=>i).filter(i=>!photos[i]);
 let done=0;
 const progress=()=>info("AI 이미지 생성 중 · "+done+" / "+queue.length+"장 처리");
 progress();const ids=queue.slice();
 async function worker(){while(ids.length){const i=ids.shift();try{await paint(i)}catch{}done++;progress()}}
 await Promise.all([worker(),worker()]);
 const failed=plan.cards.map((_,i)=>i+1).filter(n=>!photos[n-1]);
 info(failed.length?failed.join(", ")+"장 이미지 생성 실패 · 문구 시안으로 표시했어요.":"AI 이미지가 모두 준비됐어요.");
 if(failed.length)work.prepend(btn("빠진 이미지 다시 생성",()=>run("재시도 중…",async()=>{overview();await paintSet()}),"dark"))
}
function imageStore(id,mode,blobs){
 return new Promise((resolve,reject)=>{
 const db=indexedDB.open("neomgim-media",1);db.onupgradeneeded=()=>db.result.createObjectStore("images");db.onerror=()=>reject(db.error);
 db.onsuccess=()=>{
 const tx=db.result.transaction("images",mode==="get"?"readonly":"readwrite"),s=tx.objectStore("images");
 const op=mode==="put"?s.put(blobs,id):mode==="get"?s.get(id):s.delete(id);
 tx.oncomplete=()=>{db.result.close();resolve(op.result)};tx.onabort=()=>reject(tx.error)
 }
 })
}
async function restorePhotos(id){
 photos=[];
 if(id)try{const blobs=await imageStore(id,"get");photos=await Promise.all(blobs.map(b=>b?photoFrom(b):null))}catch{photos=[]}
}
function preview(){art($("preview"),{headline:$("topic").value.slice(0,32)||"공부 빼고 다 재밌는 시험 전날",body:"분명 펜 하나 찾으려고 서랍을 열었는데…",scene:""},0,+$("count").value)}
$("brief").oninput=preview;
$("ref").onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const im=await createImageBitmap(f,{resizeWidth:60,resizeHeight:60});let c=node("canvas");c.width=c.height=60;let ctx=c.getContext("2d");ctx.drawImage(im,0,0,60,60);im.close();const d=ctx.getImageData(0,0,60,60).data,m=new Map();
 for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;let rgb=[...d.slice(i,i+3)],key=rgb.map(x=>x>>5).join("");let z=m.get(key)||{n:0,rgb};z.n+=1+(Math.max(...rgb)-Math.min(...rgb))/50;m.set(key,z)}
 const opts=[...m.values()].sort((a,b)=>b.n-a.n).slice(0,6).map(z=>"#"+z.rgb.map(x=>x.toString(16).padStart(2,"0")).join(""));if(!opts.length)throw Error();
 $("refnote").replaceChildren("추출한 색을 눌러 적용하세요. ",...opts.map(hex=>{let b=btn("　",()=>{$("color").value=hex;preview()});b.type="button";b.style.background=hex;b.title=hex;b.setAttribute("aria-label",hex);return b}));$("color").value=opts[0];preview()
 }catch{info("이미지를 읽을 수 없어요. 다른 파일을 골라 주세요.")}}
function data(){let v=values();return {주제:v.topic,타깃:v.target,목적:v.goal,브랜드:v.brand,말투:v.tone,장수:+v.count,참고:v.note,스타일:v.style}}
async function run(msg,fn){
 if(busy)return;busy=true;info(msg);document.querySelector("header").inert=true;$("start").inert=work.inert=true;
 try{await fn()}catch(e){info(e.message||"다시 시도해 주세요.")}finally{busy=false;$("start").inert=work.inert=document.querySelector("header").inert=false}}
async function ai(mode,extra){
 const r=await fetch("/api/studio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,data:{...data(),...extra}}),signal:AbortSignal.timeout(100000)});
 if(!r.ok)throw Error("AI 응답을 받지 못했어요. 다시 시도해 주세요.");const o=await r.json();if(o.error)throw Error(o.error);return o}
function link(s){const a=node("a","출처 보기 ↗");if(/^https:\/\//.test(s.link)){a.href=s.link;a.target="_blank";a.rel="noopener noreferrer"}return a}
async function recommend(){
 const r=await fetch("/api/trends",{cache:"no-store"});if(!r.ok)throw Error("밈 자료를 불러오지 못했어요.");const d=await r.json();feed=d.items;matches=[];
 try{const res=await ai("match",{자료:feed.map((s,i)=>({id:i+1,이름:s.title,설명:s.description}))});for(const m of res.items){if(feed[m.id-1]&&!matches.some(x=>x.id===m.id))matches.push(m);if(matches.length===3)break}}catch{}
 if(matches.length<3){
 const topic=$("topic").value.trim().slice(0,34);
 const rules=[
 [6,/시험|대학|선택|고민|점심|간식|결정/,"작은 선택에 긴장감을 더해 댓글로 각자의 선택을 물어봐요.","난 여기서 이런 선택을 해버려"],
 [5,/회고|연말|기록|공부|시험|올해/,"첫 장의 자조를 뒤집고, 실제로 한 일을 하나씩 보여줘요.","한 게 없다고? 사진첩은 다르게 말하는데"],
 [2,/연애|친구|반응|공감|팀플/,"두 사람의 반응 차이를 대화처럼 나란히 보여줘요.","나만 이렇게 진심이었어?"],
 [7,/문제|실패|불편|도전/,"골치 아픈 문제에 친구들의 해결책이 모이는 과정을 담아요.","이거 하나에 단톡방 전원 소집"],
 [1,/브랜드|학과|학교|동아리|회사/,"타깃이 공감하는 습관을 가상의 마을 규칙으로 만들어요.","이 마을에선 이게 규칙입니다"],
 [8,/취향|선물|추천|크리스마스/,"좋아하는 물건을 모으고 독자의 취향도 물어봐요.","너라면 여기에 뭘 더할래?"]];
 const query=topic+" "+$("target").value;
 for(const [id,re,reason,copy] of rules.sort((a,b)=>Number(b[1].test(query))-Number(a[1].test(query)))){
 if(matches.length>=3)break;if(!matches.some(m=>+m.id===id))matches.push({id,reason:"형식 제안 · "+reason,copy:topic+" — "+copy})}
 }
 showFeed()}
$("brief").onsubmit=e=>{e.preventDefault();if($("topic").value.trim())run("한국어 밈을 비교하고 있어요…",recommend)};
function tile(s,m){
 const a=node("article");if(s.thumbnail){let im=node("img");im.src=s.thumbnail;im.alt=s.title;im.onerror=()=>im.remove();a.append(im)}
 a.append(node("small",s.period||s.date?.slice(0,10),"tag"),node("h3",s.title),node("p",s.description,"hint"));
 if(m)a.append(node("b","추천 이유"),node("p",m.reason),node("div",m.copy,"sample"));
 a.append(row(link(s),btn("이 밈 선택",()=>choose(s),"cta")));return a}
function showFeed(){
 page(1,"어떤 밈으로 풀어볼까?");work.append(row(btn("← 입력 수정",()=>page(0)),btn("밈 없이 진행",()=>choose({title:"밈 없이"})),btn("다시 추천",()=>run("추천을 새로 만들고 있어요…",recommend))));
 if($("note").value.trim())work.append(btn("내가 입력한 밈 사용",()=>choose({title:"직접 입력",description:$("note").value}),"dark"));
 let g=node("div","","three");matches.forEach(m=>g.append(tile(feed[m.id-1],m)));work.append(g,node("h2","밈 자료실"),node("p","선정 사례 "+feed.filter(x=>!x.thumbnail).length+"개 · 검색 영상 "+feed.filter(x=>x.thumbnail).length+"개. 영상은 제목 기준 후보예요. 검색은 한 시간 단위로 갱신되며 현재 인기를 보장하지 않아요.","hint"));
 let all=node("div","","three");[...feed].reverse().forEach(s=>all.append(tile(s)));work.append(all)}
function choose(s){run("세 가지 콘셉트를 만들고 있어요…",async()=>{
 const out=await ai("idea",{선택밈:s});const topic=$("topic").value.trim().slice(0,32);
 const base=matches.find(m=>feed[m.id-1]?.title===s.title)?.copy||topic;
 pick=s;ideas=[...(out.items||[]).filter(x=>x.title&&x.hook&&x.story),
 {title:"반전형 · 기본안",hook:base,story:"처음 예상한 결과와 실제 상황을 대비해 마지막에 반전을 보여줘요."},
 {title:"상황극 · 기본안",hook:topic+" 때 나만 이래?",story:"같은 상황에서 다른 반응을 보이는 두 사람의 대화로 전개해요."},
 {title:"참여형 · 기본안",hook:topic+"에 대한 너의 선택은?",story:"서로 다른 선택지를 보여주고 댓글로 경험을 받아요."}].slice(0,3);showIdeas()})}
function showIdeas(){
 page(2,"어떤 흐름이 어울릴까?");work.append(row(btn("← 밈 다시 선택",showFeed),node("b",pick.title),btn("다른 콘셉트",()=>choose(pick))));
 let g=node("div","","three");ideas.forEach((x,i)=>{let a=node("article");a.append(node("small","CONCEPT 0"+(i+1),"tag"),node("h2",x.title),node("div",x.hook,"sample"),node("p",x.story),btn("시안 만들기 →",()=>make(x),"cta"));g.append(a)});work.append(g)}
const valid=c=>c&&typeof c.headline==="string"&&typeof c.body==="string"&&c.headline.trim();
function make(x){run("카피와 카드 시안을 만들고 있어요…",async()=>{
 const out=await ai("make",{선택밈:pick,콘셉트:x});if(out.cards?.length!==+$("count").value||!out.cards.every(valid))throw Error("요청한 장수가 완성되지 않았어요. 시안 만들기를 다시 눌러 주세요.");
 idea=x;plan=out;index=0;photos=[];overview();await paintSet()})}
function drawAll(){canvases=plan.cards.map((c,i)=>{let v=node("canvas");art(v,c,i,plan.cards.length,c.style);return v})}
function overview(){
 page(3,"카드 흐름을 확인해 봐요");drawAll();work.append(row(btn("← 콘셉트",showIdeas),btn("편집·저장 →",edit,"cta")),node("h2",idea.title),node("p",plan.direction));if(pick.link)work.append(link(pick));
 let g=node("div","","three");canvases.forEach((c,i)=>{let b=btn("",()=>{index=i;edit()});b.append(c);g.append(b)});work.append(g,node("p",plan.check,"hint"),btn("편집·저장 →",edit,"cta"))}
function edit(){
 page(4,"한 장씩 다듬기");drawAll();
 work.append(row(btn("← 전체 시안",overview),btn("기획안 저장",saveLocal,"dark"),btn("PNG 전체 ZIP 저장",saveZip,"cta")));work.lastChild.lastChild.id="saveAll";
 const thumbs=node("div");thumbs.id="thumbs";work.append(thumbs);
 const g=node("div","","grid"),left=node("section"),right=node("section"),screen=node("div"),cap=node("p");screen.id="screen";cap.id="cap";g.append(left,right);work.append(g);
 const counter=node("b");left.append(row(node("b",$("brand").value||"피드 미리보기"),counter),screen,row(btn("← 이전",()=>go(-1)),btn("PNG 저장",()=>Backbone.download(canvases[index],"card-"+(index+1)+".png")),btn("다음 →",()=>go(1))),cap);
 function go(d){index=(index+d+canvases.length)%canvases.length;show()}
 let sx;screen.ontouchstart=e=>sx=e.touches[0].clientX;screen.ontouchend=e=>{let dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>45)go(dx>0?-1:1)};
 function field(t,v,fn,tag="textarea"){let l=node("label",t),f=node(tag);f.value=v||"";f.oninput=()=>fn(f.value);l.append(f);right.append(l);return f}
 function show(){
 const c=plan.cards[index];right.replaceChildren();counter.textContent=(index+1)+" / "+canvases.length;
 thumbs.replaceChildren(...canvases.map((v,i)=>{let b=btn("",()=>{index=i;show()},i===index?"active":"");b.append(v);return b}));
 thumbs.children[index].scrollIntoView({block:"nearest",inline:"nearest"});
 function redraw(){art(canvases[index],c,index,canvases.length,c.style);let big=node("canvas");art(big,c,index,canvases.length,c.style);screen.replaceChildren(big)}
 redraw();cap.textContent=plan.caption;field("제목",c.headline,v=>{c.headline=v;redraw()},"input").maxLength=45;field("본문",c.body,v=>{c.body=v;redraw()}).maxLength=100;
 let sel=$("style").cloneNode(true);sel.removeAttribute("id");sel.value=c.style||$("style").value;sel.onchange=()=>{c.style=sel.value;redraw()};right.append(node("b","이 장의 디자인"),sel);
 let change=field("수정 요청","",()=>{},"input");change.placeholder="예) 한 줄로 더 짧고 재치 있게";change.oninput=null;
 right.append(row(btn("이 장만 다시 쓰기",()=>run("선택한 장을 다시 쓰고 있어요…",async()=>{
 let out=await ai("redo",{선택밈:pick,콘셉트:idea,기존카드:plan.cards,요청장:index+1,수정:change.value.slice(0,250)});if(!valid(out))throw Error("다시 시도해 주세요.");plan.cards[index]={...out,style:c.style,previous:{headline:c.headline,body:c.body,scene:c.scene}};show();info("이 장만 다시 썼어요.")}),"cta"),btn("이미지 다시 생성",()=>run("이 장의 이미지를 새로 만들고 있어요…",async()=>{await paint(index);redraw();info("이미지를 바꿨어요.")}))));
 const desc=field("AI 이미지 설명",c.scene||"",v=>c.scene=v);desc.maxLength=700;desc.placeholder="예) 밤늦게 책상에 엎드린 대학생과 펼쳐진 노트";
 right.append(node("p",photos[index]?"설명을 바꾼 뒤 이미지 다시 생성을 눌러 주세요.":"현재 문구 시안이에요. 이미지 다시 생성으로 사진을 추가하세요.","hint"));
 if(c.previous)right.append(btn("다시 쓰기 취소",()=>{Object.assign(c,c.previous);delete c.previous;show()}));
 field("게시글 캡션",plan.caption,v=>cap.textContent=plan.caption=v);
 right.append(row(btn("기획안 복사",async()=>{try{await navigator.clipboard.writeText(fullText());info("복사했어요.")}catch{info("복사 권한을 확인해 주세요.")}}),btn("TXT 저장",()=>{let a=node("a");a.href=URL.createObjectURL(new Blob([fullText()],{type:"text/plain;charset=utf-8"}));a.download="plan.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})));
 right.append(node("p",plan.check,"hint"))}
 show()}
function fullText(){return [values().topic,pick.title,pick.link,idea.title,idea.story,plan.direction,...plan.cards.map((c,i)=>(i+1)+"장 "+c.headline+"\n"+c.body),plan.caption,plan.check].join("\n\n")}
const key="hansol.meme.v3";
function saved(){return JSON.parse(localStorage.getItem(key)||"[]")}
function saveLocal(){run('저장 중…',async()=>{const media=crypto.randomUUID();try{let list=saved();await imageStore(media,'put',photos.map(p=>p?.blob||null));list.unshift({media,time:new Date().toLocaleString("ko-KR"),v:values(),plan,pick,idea,ideas,feed,matches});localStorage.setItem(key,JSON.stringify(list));info("이 브라우저에 저장했어요.")}catch{imageStore(media,"delete").catch(()=>{});info("브라우저 저장 공간을 확인해 주세요.")}})}
$("history").onclick=()=>{
 let lib=$("library");lib.hidden=!lib.hidden;if(lib.hidden)return;lib.replaceChildren(node("h2","저장한 기획안"));
 try{let list=saved();if(!list.length)lib.append(node("p","아직 저장한 기획안이 없어요."));
 list.forEach((s,i)=>lib.append(row(node("p",s.v.topic+" · "+s.time),btn("열기",()=>run("시안을 불러오고 있어요…",async()=>{if(plan&&!confirm("현재 편집 화면을 저장한 기획안으로 바꿀까요?"))return;ids.forEach(k=>$(k).value=s.v[k]);({plan,pick,idea,ideas,feed,matches}=s);$("ref").value="";$("refnote").textContent="저장한 키컬러를 적용했어요.";await restorePhotos(s.media);preview();index=0;edit()})),btn("삭제",()=>{if(confirm("이 저장본을 삭제할까요?")){list.splice(i,1);localStorage.setItem(key,JSON.stringify(list));if(s.media)imageStore(s.media,'delete').catch(()=>{});lib.hidden=true;$("history").click()}}))))}catch{info("저장소를 열 수 없어요.")}};
page(0);preview();
