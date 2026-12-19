'use strict';
const DAY=86400000,origin=Date.UTC(2013,0,1);
const day=s=>(Date.parse(s+'T00:00:00Z')-origin)/DAY;
const iso=t=>new Date(origin+t*DAY).toISOString().slice(0,10);
const shortDate=t=>iso(t).slice(5).replace('-','/');
function at(t){
  const u=t/4,i=Math.floor(u),s=u-i;
  return samples[i].map((b,k)=>{
    const a=samples[i-1][k],c=samples[i+1][k],d=samples[i+2][k];
    return (b+.5*s*(c-a+s*(2*a-5*b+4*c-d+s*(3*(b-c)+d-a))))/(k===2?1e5:1e4);
  });
}
const orbit=Array.from({length:180},(_,i)=>{
  const [he,hs,u]=at(day('2026-01-01')+365.25*i/180);return [u,he-hs];
});
const modes={
 long:{from:'2014-01-01',to:'2034-01-01',start:'2018-01-01',lo:-5400,hi:5400,step:2000,
  note:'蓝线每年起伏一次，始终跟着金色虚线走。只有太阳靠近零线的那几段时间，地球才可能穿过赤道面。点上面标注的分点年份，可以查看太阳过零的那一天。'},
 triple:{from:'2014-09-01',to:'2015-07-01',start:'2014-11-07',lo:-1050,hi:1050,step:500,
  note:'地球先从北向南穿过赤道面，次年 4 月又回到北侧。仅约 23 天后，它再次向南穿过赤道面。选择「放大后两次」能看清这段浅浅的弧线。'},
 detail:{from:'2015-03-28',to:'2015-05-16',start:'2015-04-22',lo:-35,hi:15,step:10,
  note:'4 月 10 日至 5 月 3 日之间，地球中心最远只到木星赤道面以北约 8.8 万公里。此时太阳已在南侧数百万公里，超出这张局部图的纵轴范围。'},
 single:{from:'2026-07-01',to:'2027-05-01',start:'2026-10-13',lo:-1050,hi:1650,step:500,
  note:'地球在 2026 年 10 月 13 日向南穿过赤道面，比太阳早约 64 天。到次年 4 月，蓝线再度升至局部最高点，地球仍在赤道面以南约 284 万公里。这一季只有一次穿越。'}
};
const crossings=[];
for(let k=0;k<2;k++){
  for(let i=day('2014-01-01');i<day('2034-01-01');i++){
    const v=at(i)[k];
    if((v<0)===(at(i+1)[k]<0))continue;
    let a=i,b=i+1;
    for(let j=0;j<26;j++){const m=(a+b)/2;if((at(m)[k]<0)===(v<0))a=m;else b=m}
    crossings.push({t:(a+b)/2,k,dir:v>0?'向南':'向北'});
  }
}
crossings.sort((a,b)=>a.t-b.t);
const plot=el('curve'),range=el('time'),play=el('play');
let mode,t,low,high,events,raf=0,last=0,drag=false;
let margin=44,right=18;
const fmt=v=>Math.abs(v)<.05?'0.0':(v>0?'+':'−')+Math.abs(v).toFixed(1);
function drawPlot(){
  const [c,w,h]=canvasSetup(plot);
  const narrow=w<585,conf=modes[mode],{lo,hi,step}=conf;
  margin=narrow?43:62;right=narrow?15:26;
  const L=margin,R=w-right,T=11,B=h-33;
  const x=d=>L+(R-L)*((d-low)/(high-low)),y=v=>B-(B-T)*((v-lo)/(hi-lo));
  for(let i=Math.ceil(lo/step);i<=Math.floor(hi/step);i++){
    let y0=y(i*step);
    stroke(c,L,y0,R,y0,i?'#21364b':'#8ba0b8',i?1:1.3);
    label(c,i===0?'0':(i<0?'−':'+')+Math.abs(i*step),L-8,y0,narrow?10:12,i?muted:ink,'right');
  }
  const ticks=[];
  if(mode==='long'){
    for(let yr=2014;yr<=2034;yr+=narrow?5:2) ticks.push([day(yr+'-01-01'),String(yr)]);
  }else if(mode==='detail'){
    for(let i=0;i<=49;i+=(narrow?14:7))ticks.push([low+i,shortDate(low+i)]);
  }else{
    for(let i=0;i<=10;i+=(narrow?2:1)){
      let d=new Date(origin+low*DAY);d.setUTCMonth(d.getUTCMonth()+i);
      ticks.push([(d.getTime()-origin)/DAY,d.getUTCMonth()+1+'月']);
    }
  }
  for(const [k,s] of ticks){
    stroke(c,x(k),B,x(k),B+3,'#45607a');
    label(c,s,x(k),B+16,narrow?10.5:12,muted);
  }
  c.save();c.beginPath();c.rect(L-1,T-4,R-L+2,B-T+6);c.clip();
  for(let k of [1,0]){
    c.beginPath();c.setLineDash(k?[7,5]:[]);c.strokeStyle=k?gold:blue;c.lineWidth=k?1.9:2.4;
    const count=Math.round((R-L)*(mode==='long'?1.8:.72));
    for(let i=0;i<=count;i++){
      const d=low+(high-low)*i/count;c.lineTo(x(d),y(at(d)[k]));
    }c.stroke();c.setLineDash([]);
  }
  c.restore();
  const now=x(t);stroke(c,now,T-3,now,B,'#bdccd7ae',1.25);
  for(const ev of events){
    c.save();c.translate(x(ev.t),y(0));c.strokeStyle=ev.k?gold:blue;c.lineWidth=1.8;c.fillStyle='#0c1726';
    const r=mode==='long'?(narrow?2:2.6):narrow?3.5:4.3;
    if(ev.k){c.rotate(Math.PI/4);c.fillRect(-r,-r,2*r,2*r);c.strokeRect(-r,-r,2*r,2*r)}
    else{disk(c,0,0,r+1,'#0b1727');c.stroke()}
    c.restore();
  }
  for(const k of [1,0]){
    const ht=at(t)[k];if(ht<lo||ht>hi)continue;
    c.save();c.translate(now,y(ht));c.lineWidth=2;c.strokeStyle='#061326';
    if(k){c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10)}
    else{disk(c,0,0,6,blue);c.stroke()}c.restore();
  }
  c.fillStyle='#dee9f2';c.beginPath();c.moveTo(now-5,B);c.lineTo(now,B-6);c.lineTo(now+5,B);c.fill();
}
function draw(){
  const [e,s]=at(t);
  el('date').textContent=iso(t).replaceAll('-',' / ');
  el('earthH').textContent=fmt(e);el('sunH').textContent=fmt(s);
  range.value=String(t);range.setAttribute('aria-valuetext',iso(t)+'，地球高度 '+fmt(e)+' 万公里');
  document.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',Math.abs(t-Number(b.dataset.time))<.04));
  side(t);drawPlot();
}
function pause(){
  cancelAnimationFrame(raf);raf=0;last=0;
  play.setAttribute('aria-label','播放');play.querySelector('span').textContent='播放';
  play.querySelector('path').setAttribute('d','M4 2L16 9 4 16Z');
}
function go(value){
  pause();t=clamp(value,low,high);draw();
}
function selectMode(key,value){
  mode=key;
  const conf=modes[mode];low=day(conf.from);high=day(conf.to);
  range.min=String(low);range.max=String(high);
  events=crossings.filter(e=>e.t>=low&&e.t<=high);
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  const row=el('events');row.replaceChildren();
  for(const ev of events){
    if(mode==='long'&&!ev.k)continue;
    const b=document.createElement('button');
    b.className=ev.k?'sun':'';b.dataset.time=String(ev.t);
    const name=ev.k?'太阳':'地球';
    b.innerHTML='<span>'+(ev.k?'◆ ':'● ')+name+'</span>'+(mode==='long'?iso(ev.t).slice(0,4)+' 分点':shortDate(ev.t)+' '+ev.dir);
    b.setAttribute('aria-label',iso(ev.t)+' '+name+ev.dir+'穿过赤道面');
    b.addEventListener('click',()=>go(ev.t));row.append(b);
  }
  el('observation').textContent=conf.note;
  let target=value??(events.find(ev=>iso(ev.t)===conf.start)?.t??day(conf.start));
  go(target);
}
function animate(stamp){
  if(last)t=Math.min(high,t+(high-low)*Math.min(500,stamp-last)/(mode==='long'?40000:17000));
  last=stamp;draw();
  if(t>=high)pause();else raf=requestAnimationFrame(animate);
}
play.addEventListener('click',()=>{
  if(raf){pause();return}
  if(t>=high-.001)t=low;
  play.setAttribute('aria-label','暂停');play.querySelector('span').textContent='暂停';
  play.querySelector('path').setAttribute('d','M3 2h4.5v14H3z M11 2h4.5v14H11z');
  raf=requestAnimationFrame(animate);
});
el('prev').onclick=()=>go(t-1);el('next').onclick=()=>go(t+1);
el('reset').onclick=()=>selectMode(mode);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>selectMode(b.dataset.mode));
function scrub(e){
  const bounds=plot.getBoundingClientRect(),w=bounds.width-margin-right;
  const d=clamp((e.clientX-bounds.left-margin)/w,0,1)*(high-low)+low;
  const ev=events.reduce((a,v)=>!a||Math.abs(v.t-d)<Math.abs(a.t-d)?v:a,null);
  go(ev&&Math.abs(ev.t-d)*w/(high-low)<3?ev.t:Math.round(d));
}
plot.addEventListener('pointerdown',e=>{drag=true;plot.setPointerCapture(e.pointerId);scrub(e)});
plot.addEventListener('pointermove',e=>{if(drag)scrub(e)});
plot.addEventListener('lostpointercapture',()=>drag=false);
range.oninput=()=>go(Number(range.value));
range.onkeydown=e=>{
  const opts={ArrowLeft:t-1,ArrowRight:t+1,ArrowDown:t-1,ArrowUp:t+1,Home:low,End:high,PageUp:t+30,PageDown:t-30};
  if(Object.hasOwn(opts,e.key)){e.preventDefault();go(opts[e.key])}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
let kind='occ',outputTimer;
function pairing() {
  const [c,w,h]=canvasSetup(el('moonsCanvas')),small=w<655;
  const amount=Number(el('offset').value)/100,occ=kind==='occ';
  const left=small?w:w*.64,m=small?94:h*.52;
  const p=left*.14,q=left*.535,b=left*.851,r=small?12:17,dy=amount*r*3.62;
  const baseY=m+(occ?0:-9);
  const sy=small?262:m,sx=small?w/2:(w+left)/2;
  
  if(small)stroke(c,20,181,w-20,181,'#293f53');
  else stroke(c,left,20,left,h-20,'#293f53');
  label(c,'空间位置',left/2,23,13,muted);
  label(c,'地球所见（放大）',sx,small?203:23,13,muted);
  if(occ){
    stroke(c,p,baseY,q,baseY,blue,1.6);stroke(c,q,baseY,b,baseY,blue,1.3,[5,5]);
    stroke(c,p,baseY,b,baseY+dy,'#7ed7ff99',1,[4,5]);
    earth(c,p,baseY,r*1.35);
    label(c,'地球',p,baseY+2*r+14,13,blue);
  }else{
    for(let shift of [-r,0,r])stroke(c,p+2*r,baseY+shift,q-r,baseY+shift,gold,1.4);
    c.fillStyle='#030912';c.beginPath();c.moveTo(q,baseY-r);c.lineTo(b+20,baseY-.73*r);c.lineTo(b+20,baseY+.73*r);c.lineTo(q,baseY+r);c.fill();
    for(const sign of [-1,1])stroke(c,q,baseY+sign*r,b+20,baseY+sign*.73*r,'#607386');
    sun(c,p,baseY,r*1.7);
    const ax=left*.27,ay=baseY+r*4.3;
    for(const [x,y] of [[q,baseY],[b,baseY+dy]])stroke(c,ax,ay,x,y,blue,1,[5,5]);
    earth(c,ax,ay,r*.86);label(c,'地球',ax-r*1.25,ay,12,blue,'right');label(c,'影子',(b+q)/2,baseY-1.9*r,12,muted);
  }
  const rr=small?15:23,shift=amount*3.62*rr;
  function europa(x,y,size,shade){
    moon(c,x,y,size,1);
    if(shade){
      c.save();c.beginPath();c.arc(x,y,size,0,TAU);c.clip();
      disk(c,x,y-amount*size*3.62,.79*size,'#020c20dc');c.restore();
    }
  }
  moon(c,q,baseY,r,0);europa(b,baseY+dy,r,!occ);
  if(occ){
    europa(sx,sy+shift/2,rr,false);moon(c,sx,sy-shift/2,rr,0);
  }else{
    moon(c,sx-rr*2,sy-shift/2,rr,0);europa(sx+rr*2,sy+shift/2,rr,true);
  }
  const contact=Math.abs(amount)*3.62<(occ?2:1.79);
  el('cause').textContent=occ?'看地球的视线':'看阳光的方向';
  el('phenomenon').textContent=occ
    ?contact?'近处的木卫挡住远处的木卫，两颗圆面在地球视野里重叠。':'两颗木卫在地球视野里相互错开，没有发生互掩。'
    :contact?'一颗木卫进入另一颗的影子。从地球看，两颗圆面仍然分开，其中一颗却变暗了。':'远处的木卫在影子之外，两颗木卫都能接收到阳光。';
  el('offset').setAttribute('aria-valuetext',el('phenomenon').textContent);
}
function pickKind(v){
  kind=v;document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===v));
  pairing();
}
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>pickKind(b.dataset.kind));
el('offset').oninput=pairing;
el('share').onclick=async()=>{
  const link=new URL(location.href);
  link.search=new URLSearchParams({view:mode,t:t.toFixed(6),kind,phase:el('offset').value});
  link.hash='';
  try{
    await navigator.clipboard.writeText(link.href);
    el('shareText').textContent='链接已复制';clearTimeout(outputTimer);
    outputTimer=setTimeout(()=>el('shareText').textContent='复制当前链接',2200);
  }catch{window.prompt('复制当前链接',link.href)}
};
const params=new URLSearchParams(location.search);
const key=Object.hasOwn(modes,params.get('view'))?params.get('view'):'triple';
const initial=parseFloat(params.get('t'));
selectMode(key,Number.isFinite(initial)?initial:undefined);
el('offset').value=params.get('phase')||'0';
pickKind(params.get('kind')==='ecl'?'ecl':'occ');
const update=()=>{draw();pairing()};
new ResizeObserver(update).observe(el('space'));
window.addEventListener('resize',update);

document.querySelector('a[href="#data"]').onclick=()=>el('data').open=true;
if(location.hash==='#data')el('data').open=true;
