'use strict';
const $=s=>document.querySelector(s);
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i'+k+'"/></svg>';
const spots=[
 ['Brest','France',-4.49,48.39],['Plymouth','United Kingdom',-4.14,50.38],
 ['Cork','Ireland',-8.47,51.9],['Galway','Ireland',-9.05,53.27],
 ['La Rochelle','France',-1.15,46.16],['Bilbao','Spain',-2.94,43.26],
 ['Porto','Portugal',-8.61,41.15],['Brighton','United Kingdom',-.14,50.82],
 ['Dublin','Ireland',-6.26,53.35],['Santander','Spain',-3.8,43.46]
];
const rates={kts:1,'km/h':1.852,mph:1.150779,'m/s':1.852/3.6};
const options=Object.keys(rates).map(k=>'<option>'+k+'</option>').join('');
const prefs={favorites:[],unit:'kts',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('aievraz')))}catch{}
function save(){try{localStorage.setItem('aievraz',JSON.stringify(prefs))}catch{}}
const speed=n=>Math.round(n*rates[prefs.unit]);
const {sin,cos,exp,hypot,PI}=Math;
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
function weather(x,y,h){
 const t=(h-12)/16, dx=(x+16-2*sin(t))*.69,dy=51.2+1.6*sin(.7*t)-y;
 const r=hypot(dx,dy),a=Math.atan2(dy,dx);
 const ripple=sin(x*.6+y*.38+t)+.7*cos(y*1.35-x*.45-t)+.3*sin(x*2+y*2.7+t)+.16*sin(x*5-y*6)+.09*cos(11*x+12*y);
 const ring=r+1.3*sin(a*2+r*.6+t*.4)+.48*ripple;
 const band=y-47-2.9*sin(.21*x+t*.5)-.28*ripple;
 const wind=clamp(10+3*ripple+3*sin(x*.37-y*.27+t)+20*exp(-((ring-5)**2)/6)+10*exp(-band*band/6)+5*cos(.5*x+.2*y-t)-10*exp(-r*r/3),1,45);
 const u=dy/(r+.01)+.075*dx+sin(y*.42+t)*.22,v=-dx/(r+.01)+.06*dy+.3*sin(x*.43+t);
 return [wind,wind*1.32+2,wind/11+.45+.36*cos(x+y+t),17-(y-48)*.84+2*ripple+3*cos(t*4.19),Math.atan2(v,u)];
}
function list(el,q='',fav=false){
 el.innerHTML=spots.map(([name,c,x,y],id)=>{
  if((fav&&!prefs.favorites.includes(id))||!(name+' '+c).toLowerCase().includes(q.trim().toLowerCase()))return '';
  const w=weather(x,y,12);
  return '<a class="place" href="./index.html#spot-'+id+'"><div><strong>'+name+'</strong><small>'+c+'</small></div><span>'+speed(w[0])+' '+prefs.unit+'<small>'+w[2].toFixed(1)+' m waves</small></span></a>';
 }).join('')||'<p>'+(fav?'Use the star on a map location to save it here.':'No matches. Try France or Cork.')+'</p>';
}
let refresh=()=>{};
if($('#places')){
 $('#filter').oninput=e=>list($('#places'),e.target.value);
 refresh=()=>list($('#places'),$('#filter').value);
 refresh();
}
const modal=$('dialog'),body=$('#body');
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal&& !modal.matches(':hover'))modal.close()};
document.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{
 const mode=b.dataset.show;
 $('#modalTitle').textContent=mode[0].toUpperCase()+mode.slice(1);
 body.onchange=null;body.innerHTML='';
 if(mode==='more')body.innerHTML='<a href="./explore.html">Locations</a><a href="./index.html#convert">Wind speed converter</a><a href="./index.html#help">Map help</a><a href="./about.html">About Aievraz</a><a href="./privacy.html">Privacy</a>';
 if(mode==='favorites')list(body,'',true);
 if(mode==='search'){
  body.innerHTML='<input aria-label="Search locations" type="search" placeholder="City or country"><div></div>';
  const input=body.querySelector('input');
  input.oninput=()=>list(body.lastChild,input.value);
  input.oninput();
 }
 if(mode==='settings'){
  body.innerHTML='<label>Wind speed<select>'+options+'</select></label><label>Animate wind trails<input type="checkbox"></label>';
  const sel=body.querySelector('select'),box=body.querySelector('input');
  sel.value=prefs.unit;box.checked=prefs.motion;
  body.onchange=()=>{prefs.unit=sel.value;prefs.motion=box.checked;save();refresh()};
 }
 modal.showModal();
 if(mode==='search')body.firstChild.focus();
});
body.onclick=e=>{if(e.target.closest('a')){modal.close();if($('#map')&&e.target.closest('a').hash===location.hash&&location.hash.startsWith('#spot-')){$('#target').click();window.scrollTo(0,0)}}};
if($('#map'))initMap();
function initMap(){
 const units=$('#units'),num=$('#speed');
 units.innerHTML=options;
 function convert(){
  $('#results').innerHTML=num.value===''||!num.validity.valid?'Enter a speed from 0 to 1,000.':Object.keys(rates).filter(k=>k!==units.value).map(k=>'<span>'+(num.value*rates[k]/rates[units.value]).toFixed(2)+' '+k+'</span>').join('');
 }
 units.onchange=num.oninput=convert;convert();
 const map=$('#map'),flow=$('#flow'),ctx=map.getContext('2d'),fc=flow.getContext('2d');
 const layers=[...document.querySelectorAll('.layers button')];
 const palettes=[
 ['#304e98','#3269b3','#168dcc','#13bcbf','#28c994','#98d956','#f9d857','#fa8237','#d93758'],
 ['#213e80','#2355a0','#167cb3','#0bacb8','#32c293','#c2db54','#ffbb43','#f36438','#cf345a'],
 ['#203e80','#2060ab','#2486c3','#12b6bf','#36cdac','#abdc79','#ffdc67','#f99149','#c34b82'],
 ['#6043a2','#3767bb','#2999d3','#22c3bf','#a4da78','#ffda59','#ff993d','#e75533','#bf2553']
 ];
 const labels=[['London',-.12,51.51],['Paris',2.35,48.85],['Birmingham',-1.9,52.48],['Manchester',-2.24,53.48],['Edinburgh',-3.19,55.95],['Glasgow',-4.25,55.86],['Belfast',-5.93,54.6],['Cardiff',-3.18,51.48],['Nantes',-1.55,47.22],['Bordeaux',-.58,44.84],['Toulouse',1.44,43.6],['Madrid',-3.7,40.42],['Lisbon',-9.14,38.72],['Barcelona',2.17,41.38],['Valencia',-.38,39.47],['Lyon',4.83,45.76],['Marseille',5.37,43.3],['Brussels',4.35,50.85],['Amsterdam',4.9,52.37],['Frankfurt',8.68,50.11],['Munich',11.58,48.14],['Berlin',13.4,52.52],['Milan',9.19,45.46],['Zurich',8.54,47.37],['Nice',7.26,43.71],['A Coruña',-8.4,43.37],['Seville',-5.99,37.39],['Rouen',1.1,49.44],['Leeds',-1.55,53.8],['Hamburg',10,53.55],['Turin',7.68,45.07],...spots.map(([n,c,x,y])=>[n,x,y])];
 let W,H,s,zoom=1,cx,cy,selected=0,hour=12,layer=0,trails=[],frame,drag,timer;
 const mobile=()=>W<=650;
 const X=x=>(x-cx)*s+W/2,Y=y=>(cy-y)*s*1.5+H/2;
 const lon=x=>(x-W/2)/s+cx,lat=y=>cy-(y-H/2)/(1.5*s);
 function center(){
  cx=spots[selected][2]+(mobile()?W*.14/s:0);
  cy=spots[selected][3]+(mobile()?.047:.02)*H/(1.5*s);
 }
 function choose(){
  selected=Number(location.hash.match(/^#spot-([0-9])$/)?.[1]||0);
  $('article').hidden=false;center();render();
 }
 function resize(){
  W=map.clientWidth;H=map.clientHeight;s=Math.max(W/49,H/31)*zoom;
  const d=Math.min(devicePixelRatio,2);
  for(const canvas of [map,flow]){
   canvas.width=W*d;canvas.height=H*d;
   canvas.getContext('2d').scale(d,d);
  }
  center();render();
 }
 function draw(){
  const field=document.createElement('canvas'),g=field.getContext('2d');
  const w=field.width=Math.ceil(W/3),h=field.height=Math.ceil(H/3);
  const pixels=g.createImageData(w,h),colors=palettes[layer].map(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)));
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
   const v=weather(lon(i*3),lat(j*3),hour)[layer];
   const p=clamp(layer===2?v*2:layer===3?(v+5)/5:v/5,0,7.99),a=Math.floor(p);
   for(let c=0;c<3;c++)pixels.data[k++]=colors[a][c]+(colors[a+1][c]-colors[a][c])*(p-a);
   pixels.data[k++]=255;
  }
  g.putImageData(pixels,0,0);ctx.drawImage(field,0,0,W,H);
  ctx.save();ctx.translate(X(0),Y(0));ctx.scale(s/100,s*1.5/100);
  ctx.fillStyle=layer===2?'#344d62':'rgba(13,44,86,.32)';ctx.fill(coastline,'evenodd');
  ctx.lineWidth=83/s;ctx.strokeStyle='#143861aa';ctx.stroke(coastline);
  ctx.lineWidth=22/s;ctx.strokeStyle='#ffffff99';ctx.stroke(coastline);ctx.restore();
  ctx.save();ctx.textAlign='center';ctx.shadowColor='#002444';ctx.shadowBlur=4;ctx.shadowOffsetY=1;
  const anchor=X(spots[selected][2]),pin=Y(spots[selected][3]);
  const used=[[anchor,pin,50]];
  const blocked=(u,v,r)=> !$('#spot').hidden && !$('article').hidden && Math.abs(u-anchor)<r+(mobile()?104:128) && v>pin-(mobile()?171:194) && v<pin-12;
  for(const [name,x,y] of labels){
   const u=X(x),v=Y(y);
   if(u<0||u>W||v<0||v>H)continue;
   const capital=['Paris','London','Madrid','Dublin','Lisbon','Berlin'].includes(name);
   ctx.font=capital?'bold 16px Arial':'500 13px Arial';
   const width=ctx.measureText(name).width/2;
   if(blocked(u,v,width)||used.some(([a,b,r])=>Math.abs(u-a)<r+width+13&&Math.abs(v-b)<35))continue;
   used.push([u,v,width]);ctx.fillStyle='white';ctx.beginPath();ctx.arc(u,v,capital?2.8:2,0,2*PI);ctx.fill();
   ctx.strokeStyle='#13376188';ctx.lineWidth=2;ctx.strokeText(name,u,v+17);ctx.fillText(name,u,v+17);
  }
  for(const [name,x,y] of [['F R A N C E',2,46.6],['S P A I N',-3,41.65],['I R E L A N D',-8,53.7],['G E R M A N Y',10.4,51.7],['U N I T E D   K I N G D O M',-2.6,54.5],['P O R T U G A L',-8,39.8],['Bay of Biscay',-5.7,45.9],['North Atlantic Ocean',-17,47.7],['North Sea',3,55.2],['Celtic Sea',-8.2,49.7]]){
   const ocean=name!==name.toUpperCase();
   ctx.font=ocean?'italic 16px Georgia':'bold 12px Arial';ctx.fillStyle=ocean?'#ffffffde':'#ffffffc9';
   if(!blocked(X(x),Y(y),ctx.measureText(name).width/2)&&!used.some(([a,b,r])=>Math.abs(X(x)-a)<r+ctx.measureText(name).width/2&&Math.abs(Y(y)-b-12)<24))ctx.fillText(name,X(x),Y(y));
  }
  ctx.restore();
  trails=[];
  let seed=976;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<W*H/245;i++){
   const x=rand()*W,y=rand()*H,w=weather(lon(x),lat(y),hour),a=w[4],l=5+rand()*w[0]*1.45;
   trails.push([x,y,cos(a),sin(a),l,rand(),rand()*.65+.16]);
  }
  cancelAnimationFrame(frame);animate(0);
 }
 let last=0;
 function animate(t){
  if(prefs.motion&&layer<2)frame=requestAnimationFrame(animate);
  if(t&&t-last<40)return;
  last=t;fc.clearRect(0,0,W,H);
  if(layer>1)return;
  fc.strokeStyle='white';fc.lineWidth=1.15;fc.lineCap='round';
  for(const [x,y,u,v,l,phase,opacity] of trails){
   const p=(phase+t*.00046)%1,offset=(p-.5)*l*2;
   fc.globalAlpha=opacity*sin(PI*p);
   fc.beginPath();fc.moveTo(x+offset*u,y+offset*v);fc.lineTo(x+(offset+l)*u,y+(offset+l)*v);fc.stroke();
  }
 }
 function updateSpot(){
  const [name,c,x,y]=spots[selected],v=weather(x,y,hour);
  const pt=$('#spot'),left=X(x),top=Y(y);
  pt.style.left=left+'px';pt.style.top=top+'px';
  pt.hidden=left<10||left>W-10||top<20||top>H-120;
  $('article').style.visibility=top<177||left<110||left>W-110?'hidden':'';
  $('#city').textContent=name;
  $('#value').textContent=layer<2?speed(v[layer]):v[layer].toFixed(layer===2?1:0);
  $('#unit').textContent=layer<2?prefs.unit:layer===2?'m':'°C';
  $('#air').hidden=layer===3;$('.read img').hidden=layer===3;$('#air').textContent=Math.round(v[3])+'°C';
  const angle=v[4]*180/PI;
  $('#dir').innerHTML=icon('arrow')+['W','NW','N','NE','E','SE','S','SW'][(Math.round(angle/45)+8)%8];
  $('#dir svg').style.transform='rotate('+(angle+135)+'deg)';
  $('#detail').innerHTML='<span>'+ (layer===1?'Wind '+speed(v[0]):'Gusts '+speed(v[1]))+' '+prefs.unit+'</span><span>'+(layer===2?'Wind '+speed(v[0])+' '+prefs.unit:'Waves '+v[2].toFixed(1)+' m')+'</span>';
  $('#star').setAttribute('aria-pressed',prefs.favorites.includes(selected));
 }
 $('#star').onclick=()=>{
  prefs.favorites=prefs.favorites.includes(selected)?prefs.favorites.filter(i=>i!==selected):[...prefs.favorites,selected];
  save();updateSpot();
 };
 $('#dismiss').onclick=()=>{$('article').hidden=true;draw()};
 $('#point').onclick=()=>{center();$('article').hidden=false;render()};
 const time=$('#time'),days=$('#days');
 for(let i=0;i<7;i++){
  const d=new Date(Date.now()+i*86400000),b=document.createElement('button');
  b.textContent=(i?d.toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}):'Today')+'\n'+d.getUTCDate();
  b.onclick=()=>{hour=i*24+12;render()};days.append(b);
 }
 function render(){
  time.value=hour;
  const pos=hour/167*100;
  time.style.setProperty('--progress',pos+'%');
  $('#hour').style.left='clamp(22px,'+pos+'%,calc(100% - 32px))';
  $('#hour').textContent=String(hour%24).padStart(2,'0')+':00 UTC';
  [...days.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===Math.floor(hour/24)));
  layers.forEach((b,i)=>b.setAttribute('aria-pressed',i===layer));
  $('#scale').textContent=layer<2?prefs.unit:layer===2?'m':'°C';
  $('#colors').style.background='linear-gradient(90deg,'+palettes[layer].join(',')+')';
  $('#colors').innerHTML=palettes[layer].map((_,i)=>'<span>'+(layer<2?speed(i*5):layer===2?i/2:i*5-5)+'</span>').join('');
  updateSpot();draw();
 }
 time.oninput=()=>{hour=+time.value;render()};
 $('#play').onclick=function(){
  if(timer){clearInterval(timer);timer=null}
  else timer=setInterval(()=>{hour=(hour+1)%168;render()},950);
  this.innerHTML=icon(timer?'pause':'play');this.setAttribute('aria-label',timer?'Pause timeline':'Play timeline');
 };
 layers.forEach((b,i)=>b.onclick=()=>{layer=i;render()});
 $('#plus').onclick=()=>{zoom=Math.min(4,zoom*1.28);resize()};
 $('#minus').onclick=()=>{zoom=Math.max(.78,zoom/1.28);resize()};
 $('#target').onclick=()=>{zoom=1;$('article').hidden=false;resize()};
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cy]};
 let pending;
 map.onpointermove=e=>{
  if(!drag)return;
  cx=clamp(drag[2]-(e.clientX-drag[0])/s,-17,12);
  cy=clamp(drag[3]+(e.clientY-drag[1])/(s*1.5),39,57);
  cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{updateSpot();draw()});
 };
 map.onlostpointercapture=()=>drag=null;
 refresh=render;
 window.addEventListener('resize',resize);
 window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#spot-')){window.scrollTo(0,0);choose()}});
 resize();if(location.hash.startsWith('#spot-'))choose();
}
