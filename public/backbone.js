// 카드뉴스 시안을 1080 × 1350 PNG로 그립니다. 외부 이미지를 사용하지 않습니다.
window.Backbone = (() => {
  const palettes = {
    indigo: ["#F1F0FF","#20234E","#4D48D8","#D2F27A","#B7B5FF"],
    coral: ["#FFF0E8","#502A36","#D94D53","#FFD166","#F7A5A0"],
    mint: ["#E8F6EF","#193D34","#16765F","#E7C96E","#9BD6BB"],
    ink: ["#F3F0E8","#1D2434","#314A76","#F1B85B","#A7B8D4"]
  };
  function rounded(c,x,y,w,h,r,fill) {
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  }
  function circle(c,x,y,r,color) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function lines(c,text,width) {
    const out=[];let line="";
    for(const ch of Array.from(String(text||""))) {
      if(ch==="\n"){out.push(line);line="";continue;}
      if(line && c.measureText(line+ch).width>width){out.push(line.trim());line=ch===" "?"":ch;}
      else line+=ch;
    }
    if(line)out.push(line.trim());return out;
  }
  function write(c,text,x,y,w,max,size,weight,color,leading) {
    let s=size, rows=[];
    do {c.font=weight+" "+s+"px Pretendard, sans-serif";rows=lines(c,text,w);if(rows.length<=max)break;s-=1;} while(s>13);
    c.fillStyle=color;c.textBaseline="top";
    rows.slice(0,max).forEach((v,i)=>c.fillText(v+(i===max-1 && rows.length>max?"…":""),x,y+i*s*leading));
  }
  function icon(c,kind,p) {
    const stroke=p[1], fill=p[0], accent=p[2], gold=p[3];
    c.lineWidth=3;c.lineJoin="round";c.lineCap="round";c.strokeStyle=stroke;
    function rect(x,y,w,h,r,col){rounded(c,x,y,w,h,r,col);c.stroke();}
    function dot(x,y,r,col){circle(c,x,y,r,col);c.stroke();}
    function path(pts,col,close=true){c.beginPath();pts.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));if(close)c.closePath();if(col){c.fillStyle=col;c.fill();}c.stroke();}
    if(kind==="clock"){
      dot(50,50,34,fill);dot(50,50,4,gold);
      for(let i=0;i<12;i++){let a=i*Math.PI/6;path([[50+Math.cos(a)*26,50+Math.sin(a)*26],[50+Math.cos(a)*30,50+Math.sin(a)*30]],null,false);}
      path([[50,32],[50,50],[64,56]],null,false);
    } else if(kind==="book"||kind==="layers"){
      if(kind==="book"){path([[12,23],[34,20],[50,29],[66,20],[88,23],[88,74],[66,71],[50,79],[34,71],[12,74]],fill);path([[50,29],[50,79]],null,false);path([[20,35],[36,35],[43,39]],null,false);path([[57,39],[65,35],[79,35]],null,false);}
      else for(let i=0;i<3;i++)path([[13,54-i*13],[50,35-i*13],[87,54-i*13],[50,73-i*13]],[fill,gold,accent][i]);
    } else if(kind==="phone"||kind==="calendar"){
      if(kind==="phone"){rect(27,10,46,80,9,fill);rect(33,21,34,52,3,accent);dot(50,81,3,gold);}
      else{rect(15,22,70,62,8,fill);rect(15,22,70,17,5,accent);path([[30,15],[30,28]],null,false);path([[70,15],[70,28]],null,false);for(let i=0;i<3;i++)for(let j=0;j<2;j++)dot(30+i*20,51+j*17,3,gold);}
    } else if(kind==="chat"){
      path([[12,22],[78,22],[86,30],[86,60],[76,68],[43,68],[27,80],[28,68],[12,68]],fill);
      for(let i=0;i<3;i++)dot(31+i*19,45,4,accent);
    } else if(kind==="target"){
      dot(47,52,33,fill);dot(47,52,23,accent);dot(47,52,12,gold);
      path([[47,52],[75,24],[83,24],[82,16],[74,21]],null,false);
    } else if(kind==="heart"){
      c.beginPath();c.moveTo(50,80);c.bezierCurveTo(39,69,12,54,12,35);c.bezierCurveTo(12,16,38,14,50,32);c.bezierCurveTo(64,12,88,18,88,35);c.bezierCurveTo(88,54,65,70,50,80);c.closePath();c.fillStyle=accent;c.fill();c.stroke();
    } else if(kind==="bulb"){
      dot(50,39,24,gold);rect(37,54,26,15,4,fill);path([[41,75],[59,75]],null,false);
      for(let i=0;i<5;i++){const a=Math.PI+i*Math.PI/4;path([[50+Math.cos(a)*30,39+Math.sin(a)*30],[50+Math.cos(a)*37,39+Math.sin(a)*37]],null,false);}
    } else if(kind==="leaf"){
      c.beginPath();c.moveTo(20,78);c.bezierCurveTo(11,35,43,14,85,14);c.bezierCurveTo(85,56,62,81,20,78);c.fillStyle=accent;c.fill();c.stroke();path([[17,84],[69,29]],null,false);
    } else if(kind==="person"){
      dot(50,31,17,gold);c.beginPath();c.arc(50,79,30,Math.PI,0);c.closePath();c.fillStyle=accent;c.fill();c.stroke();
    } else {
      path([[50,10],[58,38],[87,47],[59,56],[50,88],[41,57],[12,47],[41,38]],gold);
    }
  }
  function motif(c,x,y,w,h,p,n,kind) {
    c.save();c.translate(x,y);
    rounded(c,0,0,w,h,18,p[4]);
    c.beginPath();c.roundRect(0,0,w,h,18);c.clip();
    c.globalAlpha=.38;
    for(let i=0;i<Math.ceil(w/15);i++)for(let j=0;j<Math.ceil(h/15);j++)circle(c,7+i*15,7+j*15,1.2,p[2]);
    c.globalAlpha=1;
    c.strokeStyle=p[2];c.lineWidth=2;
    const cy=h/2;
    for(let i=0;i<3;i++){c.beginPath();c.arc(w*.18,cy,Math.max(5,h*(.25+i*.16)),-1.1,1.1);c.stroke();
      c.beginPath();c.arc(w*.82,cy,Math.max(5,h*(.25+i*.16)),Math.PI-1.1,Math.PI+1.1);c.stroke();}
    const sz=Math.min(h*.89,118),cx=w/2;
    circle(c,cx+3,cy+4,sz*.52,p[2]);circle(c,cx,cy,sz*.52,p[0]);
    c.translate(cx-sz/2,cy-sz/2);c.scale(sz/100,sz/100);icon(c,kind||"spark",p);
    c.restore();
  }
  function draw(canvas,card,index,total,palette) {
    const p=palettes[palette]||palettes.indigo;
    canvas.width=1080;canvas.height=1350;
    const c=canvas.getContext("2d");c.scale(3,3);
    const cover=index===0, last=index===total-1;
    const dark=last; const bg=dark?p[1]:p[0], fg=dark?p[0]:p[1];
    c.fillStyle=bg;c.fillRect(0,0,360,450);
    c.fillStyle=dark?p[3]:p[2];c.fillRect(0,0,360,5);
    rounded(c,22,22,28,5,2,dark?p[3]:p[2]);
    write(c,card.label||"카드뉴스",22,37,230,1,13,700,fg,1.15);
    write(c,String(index+1).padStart(2,"0")+" / "+String(total).padStart(2,"0"),287,36,55,1,11,700,fg,1.1);
    if(cover){
      write(c,card.headline,22,68,316,4,35,800,fg,1.12);
      motif(c,22,235,316,123,p,index,card.visual);
      write(c,card.body,22,373,316,3,16,600,fg,1.3);
    } else if(last) {
      write(c,card.headline,22,75,316,4,33,800,fg,1.12);
      motif(c,22,229,316,105,[p[1],p[0],p[3],p[2],p[4]],index,card.visual);
      write(c,card.body,22,352,316,3,17,600,fg,1.25);
    } else if(card.layout==="quote") {
      write(c,"“",20,58,80,1,65,800,p[2],1);
      write(c,card.headline,24,118,312,4,30,800,fg,1.14);
      write(c,card.body,24,276,306,4,17,600,fg,1.3);
      motif(c,24,367,312,49,p,index,card.visual);
    } else {
      write(c,card.headline,22,71,316,4,29,800,fg,1.14);
      motif(c,22,214,316,116,p,index,card.visual);
      write(c,card.body,22,345,316,4,17,600,fg,1.25);
    }
    c.strokeStyle=dark?"#FFFFFF55":p[1]+"40";c.lineWidth=1;c.beginPath();c.moveTo(22,427);c.lineTo(338,427);c.stroke();
    c.fillStyle=dark?p[3]:p[2];c.fillRect(22,427,316*(index+1)/total,2);
    canvas.setAttribute("role","img");canvas.setAttribute("aria-label",(index+1)+"장 "+card.headline+" "+card.body);
  }
  function download(canvas,name) {
    canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},"image/png");
  }
  return {draw,download,icon,rounded,circle,lines};
})();

