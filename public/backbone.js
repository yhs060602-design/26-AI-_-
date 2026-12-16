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
  function motif(c,x,y,w,h,p,n) {
    c.save();c.translate(x,y);
    rounded(c,0,0,w,h,18,p[4]);
    c.beginPath();c.roundRect(0,0,w,h,18);c.clip();
    const cx=w*.53,cy=h*.53,r=Math.min(w,h)*.37;
    if(n%3===0){
      circle(c,cx,cy,r*1.3,p[2]);circle(c,cx,cy,r*.82,p[3]);circle(c,cx,cy,r*.36,p[0]);
      c.strokeStyle=p[1];c.lineWidth=1.5;
      for(let i=0;i<5;i++){c.beginPath();c.arc(cx,cy,r*(1.1+i*.15),-.9,1.7);c.stroke();}
    } else if(n%3===1){
      c.save();c.translate(cx,cy);c.rotate(-.16);
      for(let i=0;i<4;i++)rounded(c,-r*1.3+i*r*.23,-r*.95+i*r*.27,r*2.1,r*.65,9,[p[0],p[3],p[2],p[1]][i]);
      c.restore();
    } else {
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        const sx=w*(i+.5)/4,sy=h*(j+.5)/3;
        if((i+j)%2)circle(c,sx,sy,Math.min(w/4,h/3)*.32,p[2]);
        else {c.save();c.translate(sx,sy);c.rotate(Math.PI/4);rounded(c,-r*.19,-r*.19,r*.38,r*.38,3,p[3]);c.restore();}
      }
    }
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
      motif(c,22,235,316,123,p,index);
      write(c,card.body,22,373,316,3,16,600,fg,1.3);
    } else if(last) {
      write(c,card.headline,22,75,316,4,33,800,fg,1.12);
      motif(c,22,229,316,105,[p[1],p[0],p[3],p[2],p[4]],index);
      write(c,card.body,22,352,316,3,17,600,fg,1.25);
    } else if(card.layout==="quote") {
      write(c,"“",20,58,80,1,65,800,p[2],1);
      write(c,card.headline,24,118,312,4,30,800,fg,1.14);
      write(c,card.body,24,276,306,4,17,600,fg,1.3);
      motif(c,24,367,312,49,p,index);
    } else {
      write(c,card.headline,22,71,316,4,29,800,fg,1.14);
      motif(c,22,214,316,116,p,index);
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
  return {draw,download};
})();
