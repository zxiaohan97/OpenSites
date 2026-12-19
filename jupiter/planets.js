'use strict';
// All planet illustrations are drawn locally. Their diameters are schematic.
const ink='#f3f6fa', blue='#77d9ff', gold='#ffca74', muted='#a8bfd1';
const TAU=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const el=id=>document.getElementById(id);
function canvasSetup(canvas) {
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2.5);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);
  return [ctx,w,h];
}
function disk(ctx,x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill()}
function stroke(ctx,x,y,u,v,color,width=1,dash=[]){
  ctx.beginPath();ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=color;
  ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([]);
}
function label(ctx,str,x,y,size=13,color=ink,align='center'){
  ctx.font='500 '+size+'px Inter,system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif';
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,x,y);
}
function fade(ctx,x,y,r,colors){
  const fill=ctx.createRadialGradient(x,y,0,x,y,r);
  colors.forEach(([s,c])=>fill.addColorStop(s,c));disk(ctx,x,y,r,fill);
}
function rng(n){return ()=>((n=n*16807%2147483647)/2147483647)}
function texture(size,paint){
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d');ctx.translate(size/2,size/2);ctx.scale(size/2,size/2);
  ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.clip();paint(ctx);return c;
}
const jupiterImg=texture(700,ctx=>{
  const r=rng(711);
  const bands=[[0,'#f3dfba'],[.075,'#f3c891'],[.122,'#d9b386'],[.14,'#eadbbd'],[.19,'#b56c43'],[.235,'#c78657'],[.266,'#a35b36'],[.32,'#c6865d'],[.345,'#dab695'],[.38,'#f0d8b2'],[.442,'#d8b990'],[.46,'#ad805b'],[.518,'#c4976e'],[.55,'#e9d8ba'],[.60,'#ba9777'],[.65,'#b7947e'],[.68,'#d4bfa0'],[.72,'#ad826e'],[.78,'#ba9884'],[.83,'#ab8e78'],[.88,'#977967'],[.98,'#675c56']];
  const storm=[.38,.332];
  function layer(y,x=-1,span=2){
    ctx.beginPath();
    for(let u=x;u<x+span+.02;u+=.01){
      let d=Math.hypot((u-storm[0])*.62,y-storm[1]);
      let v=y+.014*Math.sin(18*u+10*y)*Math.sin(31*y+u)+.007*Math.sin(60*u+45*y)+.0016*Math.sin(270*u+y*873);
      v+=Math.sign(y-storm[1])*.073*Math.exp(-43*d*d);v+=.009*u*u;
      ctx.lineTo(u,v);
    }
  }
  for(let i=-520;i<520;i++){
    let y=i/510,t=Math.abs(y*(y<0?1.11:1)+.006*Math.sin(150*y));
    layer(y);ctx.strokeStyle=bands.filter(b=>b[0]<=t).pop()[1];ctx.lineWidth=.015;ctx.stroke();
    ctx.strokeStyle=r()<.62?'#fff4ce44':'#482a1b44';ctx.lineWidth=.0028;ctx.stroke();
  }
  for(let i=0;i<3100;i++){
    let x=r()*2-1,y=r()*2-1;
    layer(y,x,r()*.17);ctx.strokeStyle=r()<.54?'#fff2d146':'#4325163b';ctx.lineWidth=r()*.0045;ctx.stroke();
  }
  for(let i=0;i<30;i++){
    const x=r()*1.8-.9,y=(r()<.4?-1:1)*(.405+r()*.31);
    ctx.fillStyle='#ffedcfbb';ctx.beginPath();ctx.ellipse(x,y,r()*.034+.01,.006+r()*.013,0,0,TAU);ctx.fill();
  }
  for(let i=0;i<32;i++){
    const k=1-i/33;ctx.fillStyle=(i<5?'#f3d5aa':i<10?'#c4764e':i<18?'#db875f':'#ac4626');
    ctx.beginPath();ctx.ellipse(storm[0]+.015*Math.sin(i*.4),storm[1]+.006*Math.sin(i*.9),.196*k,.104*k,-.13,0,TAU);ctx.fill();
  }
  const sh=ctx.createRadialGradient(.45,-.17,.02,.18,-.05,1.23);
  [[0,'#fffedc2e'],[.36,'#ffecc405'],[.63,'#251e2840'],[.84,'#0e131fb8'],[1,'#020913']].forEach(([p,c])=>sh.addColorStop(p,c));
  ctx.fillStyle=sh;ctx.fillRect(-1,-1,2,2);
  fade(ctx,0,0,1,[[0,'#06102300'],[.86,'#06102300'],[.99,'#040f2238'],[1,'#fef8e252']]);
});
const earthImg=texture(128,ctx=>{
  const r=rng(26);ctx.fillStyle='#238eca';ctx.fillRect(-1,-1,2,2);
  for(let i=0;i<68;i++){
    let a=i/12;disk(ctx,(i<37?-.3:.7)+Math.sin(a)*.24+r()*.25-.125,(i%36)/26-.73,.09+.12*r(),r()<.6?'#8cdab8':'#c7dba2');
  }
  for(let i=0;i<22;i++){
    let x=r()*2-1,y=r()*2-1;ctx.beginPath();ctx.moveTo(x-.4,y+.08);ctx.quadraticCurveTo(x,y-.17,x+.27,y);ctx.strokeStyle='#efffff9c';ctx.lineWidth=.024+r()*.07;ctx.stroke();
  }
  fade(ctx,0,0,1,[[0,'#ffffff11'],[.5,'#12347633'],[.95,'#061a5690'],[1,'#b1fcff']]);
});
function earth(ctx,x,y,r){
  fade(ctx,x,y,2.4*r,[[0,'#59cfff8a'],[1,'#176eff00']]);
  disk(ctx,x,y,r+1.1,'#a7e6ff');ctx.drawImage(earthImg,x-r,y-r,2*r,2*r)
}
function sun(ctx,x,y,r){
  fade(ctx,x,y,r*4.7,[[0,'#ffef9dff'],[.2,'#ffc5579c'],[.38,'#ff9e333b'],[.72,'#ff77140b'],[1,'#ff7e0b00']]);
  fade(ctx,x,y,r,[[0,'#fffce4'],[.73,'#ffe291'],[.96,'#ffbb4b'],[1,'#fff4bb']]);
  const rnd=rng(1194);
  for(let i=0;i<360;i++){let a=rnd()*TAU,d=r*Math.sqrt(rnd());disk(ctx,x+Math.cos(a)*d,y+Math.sin(a)*d,.6,'#ff98183b')}
}
function moon(ctx,x,y,r,i=0){
  const g=ctx.createRadialGradient(x-r*.35,y-r*.31,0,x,y,r);
  const palette=[['#fff2b1','#eab155','#99512e'],['#faf7ea','#c4d7ea','#667796'],['#faf6e6','#b9b2a6','#675641'],['#e0dbd6','#958a84','#554c4c']][i];
  palette.forEach((s,k)=>g.addColorStop(k*.5,s));disk(ctx,x,y,r,g);
  if(r<8)return;
  ctx.save();ctx.clip();const ran=rng(113+i*481);
  for(let j=0;j<42;j++){
    const a=x+(ran()*2-1)*r,b=y+(ran()*2-1)*r;
    if(i===1)stroke(ctx,a,b,a+r*.65,b+r*1.3,'#71585052',.55);
    else disk(ctx,a,b,r*(ran()*.11+.02),j%2?'#a94b2859':'#ffef9585');
  }ctx.restore();
}
function starfield(ctx,w,h) {
  const r=rng(91337);
  const bg=ctx.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#0f2439');bg.addColorStop(.45,'#0a1626');bg.addColorStop(1,'#0c1d32');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  for(let i=0;i<w*.58;i++){
    const a=r()*w,b=r()*h;
    ctx.globalAlpha=r()*.54;disk(ctx,a,b,.22+r()**4*1.05,i%3?'#c7e5ff':'#ffe2b2');
  }ctx.globalAlpha=1;
}
function side(t){
  const [c,w,h]=canvasSetup(el('spaceCanvas')),small=w<610,cy=h*.5;
  starfield(c,w,h);
  const [he,hs,u]=at(t);
  const xs=w*(small?.722:.765),xj=w*(small?.166:.147),j=Math.min(w*.104,h*.29);
  const rx=w*(small?.199:.165);
  const scale=(h/2-20)/({long:5200,triple:1550,single:1640,detail:1240})[mode];
  const xe=xs+rx*u,ye=cy-he*scale,ys=cy-hs*scale;
  c.beginPath();
  for(const [x,y] of orbit)c.lineTo(xs+rx*x,ys-y*scale);
  c.closePath();c.strokeStyle='#83c3e58c';c.lineWidth=1.25;c.stroke();
  stroke(c,0,cy,w,cy,'#b5c7d584',1.1,[6,5]);
  stroke(c,xj,cy,xs,ys,'#ffca77bc',1.7,[7,5]);stroke(c,xj,cy,xe,ye,'#71d5ff',1.8);
  const off=he+hs>0?1:-1;
  const labelX=w*(small?.388:.39);
  const labelY=cy+off*(small?22:26);
  c.save();c.shadowColor='#06101e';c.shadowBlur=4;
  label(c,'木星赤道面',labelX,labelY,small?11:13,'#d4e2ee');c.restore();
  fade(c,xj,cy,j*1.37,[[0,'#c6966040'],[.75,'#ecac5626'],[1,'#ffbc7700']]);
  c.drawImage(jupiterImg,xj-j,cy-.936*j,2*j,1.872*j);
  for(let [i,v] of [-1.48,-1.19,1.31,1.75].entries())moon(c,xj+j*v,cy,j*[.042,.036,.059,.05][i]+.8,i);
  label(c,'木星',xj,cy+j+17,small?12:14,'#f7dbb1');
  const sr=mode==="long"?(small?8:11):(small?14:21),er=mode==="long"?(small?5:7):(small?7:10);
  sun(c,xs,ys,sr);earth(c,xe,ye,er);
  function textBody(text,x,y,dy,clr){
    c.save();c.shadowColor='#07101b';c.shadowBlur=4;
    label(c,text,x,clamp(y+dy,13,h-14),small?12:14,clr);c.restore();
  }
  let sunDir=ys>ye?1:-1;if(ys<45)sunDir=1;if(ys>h-45)sunDir=-1;
  let earthDir=ye>ys?1:-1;if(ye<38)earthDir=1;if(ye>h-38)earthDir=-1;
  if(Math.abs(xe-xs)<51&&sunDir===earthDir){
    const sign=xe<xs?1:-1;
    textBody("太阳",xs+sign*(sr+21),ys,0,gold);
    textBody("地球",xe-sign*(er+19),ye,0,blue);return;
  }
  textBody('太阳',xs,ys,sunDir*(sr+16),gold);
  textBody('地球',xe,ye,earthDir*(er+15),blue);
}
