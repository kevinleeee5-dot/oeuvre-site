/* The handpan a visitor plays on stillora.co.nz: gold turns into lines from the rim inwards, night falls, the lines lean back and can be played.
   This is the website's own code (s.js), cut out by a script and not written again; only the stage round it is this page's: where it stands, how large, and what sets it off. */
const STILLPAN = (() => {
"use strict";
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2,LIFT0=.239,DOME=.36,HALF=605.5;
const NOTES=[['D3',146.83],['A3',220],['B♭3',233.08],['C4',261.63],['D4',293.66],['E4',329.63],['F4',349.23],['G4',392],['A4',440]];
const KEYS=['G','B','V','N','F','H','R','Y','T'];
// Traced from the photograph of the gold D Kurd 9, in its pixels: each note's flat field, then the hollow in it (for the centre note, the raised dome). x, y, two radii, angle.
const TRACE=[[[603,545,210,243,0],[604,538,96,116,0]],[[762,990,98,106,0],[761,993,36,39,0]],[[445,980,110,116,0],[446,986,46,43,0]],[[1005,779,101,122,0],[1007,778,43,50,0]],[[205,757,109,131,0],[204,757,43,54,0]],[[1037,446,137,110,70],[1044,445,64,46,65]],[[183,420,130,102,-66],[174,415,60,47,-66]],[[813,173,148,88,14],[815,169,66,41,12]],[[430,151,149,68,-14],[410,143,67,33,-12]]].map(p=>p.map(([x,y,a,b,g])=>({x,y,a,b,c:Math.cos(g*TAU/360),s:Math.sin(g*TAU/360)})));
const dome=(x,y)=>DOME*(1-x*x-y*y),smooth=(a,b,v)=>{const u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u);};
// from the photograph to the instrument seen from above, and back
const flat=(px,py)=>{const x=px/HALF-1,q=py/HALF-1;let y=q;for(let i=0;i<8;i++)y=q+dome(x,y)*LIFT0;return[x,y];};
const inside=(e,x,y)=>{const u=(x+1)*HALF-e.x,v=(y-dome(x,y)*LIFT0+1)*HALF-e.y;return Math.hypot((u*e.c+v*e.s)/e.a,(v*e.c-u*e.s)/e.b);};
const MID=TRACE.map(([f])=>flat(f.x,f.y)),POS=TRACE.map(([,d])=>flat(d.x,d.y));
// height above the plain dome: the field is flat with a clear edge; in the middle of it a hollow, or on the centre note a dome with a step
function relief(x,y){for(let k=0;k<9;k++){const[f,d]=TRACE[k],e=inside(f,x,y);if(e>1.06)continue;const r2=(x-MID[k][0])**2+(y-MID[k][1])**2,q=inside(d,x,y);let g=(1-smooth(.9,1.06,e))*(DOME*r2*(k?1:.5)-(k?.03:.036));if(q<1)g+=k?-.05*(1-q*q)**1.25:.1*(1-q*q)**.6-.02*Math.exp(-(((q-.66)/.07)**2));return[g,q<1];}return[0,false];}
// The circles of the drawing are the instrument's own: round at the rim, and by the centre note exactly the edge of its field, then of its dome. s runs from 0 in the middle to 1 at the rim.
const RINGS=[[0,[604,533,0,0]],[.175,[604,538,96,116]],[.374,[603,545,210,243]],[1,[HALF,HALF,HALF,HALF]]];
const ringAt=s=>{let i=1;while(i<3&&s>RINGS[i][0])i++;const[a,p]=RINGS[i-1],[b,q]=RINGS[i],u=(s-a)/(b-a),m=k=>p[k]+(q[k]-p[k])*u;return{x:m(0),y:m(1),a:m(2),b:m(3)};};
const depthOf=(px,py)=>{let a=0,b=1.02;for(let i=0;i<12;i++){const s=(a+b)/2,e=ringAt(s);Math.hypot((px-e.x)/(e.a||1e-6),(py-e.y)/(e.b||1e-6))>1?a=s:b=s;}return(a+b)/2;};
// how much light falls on the steel at a point, from the upper left: 0 dark, 1 bright
const steel=(x,y)=>dome(x,y),light=(x,y)=>{const e=.005,u=-(steel(x+e,y)-steel(x-e,y))/e/2,v=-(steel(x,y+e)-steel(x,y-e))/e/2;return Math.min(1,Math.max(0,.62+(-.5*u-.62*v)/Math.hypot(u,v,1)*.95));};
const PX=[],PY=[],PH=[],PG=[],PR=[],PD=[],TONE=[],SKIP=[],LINES=[];
function line(pts,o){const from=PX.length;for(const[x,y]of pts){const[g,q]=relief(x,y);PX.push(x);PY.push(y);PH.push(dome(x,y));PG.push(g);PD.push(o.drop||0);PR.push(depthOf((x+1)*HALF,(y-dome(x,y)*LIFT0+1)*HALF));SKIP.push(o.ring&&q?1:0);TONE.push(o.edge?1:4-Math.min(4,light(x,y)*5|0));}const l={from,to:PX.length,...o};LINES.push(l);return l;}
const turn360=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n*TAU));
const ringPts=(s,n)=>{const e=ringAt(s);return turn360(n,a=>flat(e.x+Math.cos(a)*e.a,e.y+Math.sin(a)*e.b));};
for(let i=1;i<56;i++){const s=1-i*.0148;if(s<.19)break;line(ringPts(s,Math.max(140,540*s|0)),{ring:true,odd:i%2,R:s});}
// the rubber edge that runs round the rim, and its thickness
const RIM=[[1,0],[.966,0],[1,.022],[1,.044]].map(([s,drop])=>line(ringPts(s,400),{edge:true,R:s,drop}));
const NOTE=TRACE.map(([f,d],k)=>{const loop=(e,m,o)=>line(turn360(k?120:200,a=>{const u=Math.cos(a)*e.a*m,v=Math.sin(a)*e.b*m;return flat(e.x+u*e.c-v*e.s,e.y+u*e.s+v*e.c);}),{R:Math.hypot(...MID[k]),...o});
 const field=loop(f,1,{edge:true}),hole=loop(d,1,{edge:true});for(const m of k?[.82,.64,.46,.28]:[.88,.76,.64,.5,.36,.22])loop(d,m,{odd:m*50&1,core:k?m<.6:m<.4});return{field,hole};});
const NP=PX.length,DIST=POS.map(q=>Float32Array.from(PX,(x,i)=>Math.hypot(x-q[0],PY[i]-q[1]))),TOP=POS.map(([x,y])=>[dome(x,y),relief(x,y)[0]]);
// where the name of each note goes: on the flat, half way between the hollow and the edge of the field, straight to the right
const reach=(e,px,py)=>{let a=0,b=400;for(let i=0;i<16;i++){const m=(a+b)/2,u=px+m-e.x,v=py-e.y;Math.hypot((u*e.c+v*e.s)/e.a,(v*e.c-u*e.s)/e.b)<1?a=m:b=m;}return a;};
const NAME=TRACE.map(([f,d])=>{const[x,y]=flat(d.x+(reach(f,d.x,d.y)+reach(d,d.x,d.y))/2,d.y);return[x,y,dome(x,y),relief(x,y)[0]];});
const mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
let V={x:0,y:0,R:1,tilt:1,lift:LIFT0,deep:1,line:0,front:9,cy:1,sy:0,sl:0,hd:0};
const PAPER=[252,252,253],BLACK=[11,11,15],tint=(a,b)=>a.map((v,i)=>Math.round(mix(v,b[i],night))).join();
let cv,cx,cw=1,ch=1,at={x:0,y:0,R:1},hits=[],spin=0,aim=0,ready=false,prog=0,night=0,auto,mine=false,paused=false,held=0,lying='',gold=true,named=false,pads=[],mark=()=>{},told=()=>{};
// However the phone is held is level; only a change from that moves the drawing, and it settles again. now: where the phone is, rest: how it is usually held, both as [side, fore] angles.
const turnd={now:null,rest:null,side:0,fore:0};
function onTurn(e){if(e.beta===null||e.gamma===null)return;const D=Math.PI/180,b=e.beta*D,g=e.gamma*D;let x=Math.cos(b)*Math.sin(g),y=Math.sin(b);const z=Math.cos(b)*Math.cos(g),a=(screen.orientation?.angle||0)*D;[x,y]=[x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a)];turnd.now=[Math.atan2(x,Math.hypot(y,z)),Math.atan2(y,Math.abs(z)+.15)];turnd.rest??=[...turnd.now];window.heroTurn?.(...turnd.now);}
function lean(t,n){const o=turnd,on=o.now&&!paused&&!calm&&t>0,lim=(v,m)=>m*Math.tanh(v/m);if(on)for(const i of[0,1])o.rest[i]+=(o.now[i]-o.rest[i])*(1-.998**n);
 o.side+=((on?lim((o.now[0]-o.rest[0])*1.7,.78):0)-o.side)*(1-.88**n);o.fore+=((on?lim((o.now[1]-o.rest[1])*1.4,.5):0)-o.fore)*(1-.88**n);
 const a=Math.acos(Math.min(1,V.tilt)),k=a>.01?V.lift/Math.sin(a):0,L=Math.min(1.25,Math.max(.05,a-o.fore*t));if(k){V.tilt=Math.cos(L);V.lift=k*Math.sin(L);}V.sl=Math.sin(L);V.hd=k*Math.cos(L);V.cy=Math.cos(o.side*t);V.sy=Math.sin(o.side*t);}
const proj=(x,y,h)=>{const c=Math.cos(spin),s=Math.sin(spin),u=x*c-y*s,v=x*s+y*c;return[V.x+(u*V.cy+(v*V.sl+h*V.hd)*V.sy)*V.R,V.y+(v*V.tilt-h*V.lift)*V.R];};
const X=new Float32Array(NP),Y=new Float32Array(NP),E=new Float32Array(NP),WAVE=new Float32Array(260);
const spot=k=>proj(POS[k][0],POS[k][1],TOP[k][0]+TOP[k][1]*V.deep);
function draw(){const t=performance.now()/1000;spin+=(aim-spin)*.04;hits=hits.filter(h=>t-h.t<6);cx.clearRect(0,0,cw,ch);if(V.line<=0)return;E.fill(0);
 // The light travels far, the lines themselves hardly move. A wave leaves the note that was struck. A tap passes quickly; a held note keeps moving until the finger leaves.
 for(const h of hits){const a=t-h.t,gone=h.off?Math.exp(-(t-h.off)*(h.off-h.t<.22?1:.9)):1,D=DIST[h.k];for(let i=0;i<260;i++){const d=i/120,f=a*.85-d;WAVE[i]=f>0?h.v*1.7*gone*smooth(0,.2,f)*Math.sin(f*h.q)*Math.exp(-f*(h.off?2.1:1.7))*Math.exp(-a*.45)/(1+d*.35):0;}
  for(let i=0;i<NP;i++){const u=D[i]*120,j=u|0;E[i]+=WAVE[j]+(WAVE[j+1]-WAVE[j])*(u-j);}}
 const c=Math.cos(spin)*V.R,s=Math.sin(spin)*V.R,T=V.tilt,H=V.lift*V.R,G=V.deep,cy=V.cy,sv=V.sl*V.sy,sh=V.hd*V.sy*V.R;for(let i=0;i<NP;i++){const x=PX[i],y=PY[i],w=E[i]/(1+Math.abs(E[i])*.95)*(1-.8*smooth(.8,.99,PR[i]));const v=x*s+y*c,h=PH[i]-PD[i]*V.t+PG[i]*G+w*.095;X[i]=V.x+(x*c-y*s)*cy+v*sv+h*sh;Y[i]=V.y+v*T-h*H;E[i]=w<0?-w:w;}
 cx.lineJoin='round';const near=1-V.line,small=V.R<260;if(V.shade>0)model3d(V.shade);
 // Lines arrive from the rim inwards, pale while they lie on metal and ink once it has gone. The drawing follows the gold D Kurd 9; on any other finish they show only where the metal has gone.
 const over=gold,path=(use,ok)=>{cx.beginPath();for(const l of LINES){if(!use(l)||l.R<near||small&&l.odd)continue;let pen=false;for(let i=l.from;i<l.to;i++){if(!SKIP[i]&&ok(i)){pen?cx.lineTo(X[i],Y[i]):cx.moveTo(X[i],Y[i]);pen=true;}else{if(pen)cx.lineTo(X[i],Y[i]);pen=false;}}}cx.stroke();};
 const plain=l=>!l.edge&&!(l.core&&V.t>.5),edge=l=>l.edge&&!(l.drop&&V.t<.02);
 if(V.front>0&&over){cx.strokeStyle='rgba(255,238,208,.5)';cx.lineWidth=.55;path(plain,i=>PR[i]<V.front);cx.strokeStyle='rgba(255,238,208,.8)';cx.lineWidth=.8;path(edge,i=>PR[i]<V.front);}
 // the same line is finer in the light and heavier in the shade, which is what makes it round
 const pen0=tint([21,21,43],[244,236,222]);for(let k=0;k<5;k++){cx.strokeStyle=`rgba(${pen0},${mix(.44,mix([.17,.3,.44,.62,.82][k],[.6,.48,.38,.28,.18][k],night),V.shade)})`;cx.lineWidth=mix(.55,mix([.45,.5,.58,.75,.95][k],[.8,.66,.56,.5,.45][k],night),V.shade);path(plain,i=>TONE[i]===k&&PR[i]>=V.front);}
 cx.strokeStyle=`rgba(${pen0},.72)`;cx.lineWidth=.8;path(edge,i=>PR[i]>=V.front);
 if(night>0&&V.t>0){const a=V.y-V.R*(V.tilt+V.lift*.12),b=V.y-V.R*V.tilt*.02,g=cx.createLinearGradient(0,a,0,b);for(const[p,o]of[[0,.8],[.3,.66],[.65,.3],[1,0]])g.addColorStop(p,`rgba(${BLACK},${o*night*V.t})`);cx.save();cx.globalCompositeOperation='source-atop';cx.fillStyle=g;cx.fillRect(0,0,cw,b);cx.restore();}
 if(hits.length)for(const[lo,col,o,wd]of[[.07,tint([150,108,40],[196,146,66]),.7,.8],[.24,tint([184,128,36],[255,206,112]),.9,1.15],[.55,tint([198,138,30],[255,232,176]),1,1.3]]){cx.strokeStyle=`rgba(${col},${o})`;cx.lineWidth=wd;path(l=>plain(l)||edge(l),i=>E[i]>=lo);}
 if(named)pads.forEach((b,k)=>{const l=NOTE[k].hole;let q=spot(k);if(k){let x=0,y=0;for(let i=l.from;i<l.to-1;i++){x+=X[i];y+=Y[i];}const n=l.to-l.from-1;q=[x/n,y/n];}const m=NAME[k],p=proj(m[0],m[1],m[2]+m[3]*V.deep);b.style.transform=`translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-50%)`;b.style.setProperty('--nx',(p[0]-q[0]).toFixed(1)+'px');b.style.setProperty('--ny',(p[1]-q[1]).toFixed(1)+'px');});}
// soft tone under the lines: the shadow on the ground, the round of the shell, each flat, each hollow, and the dome in the middle
function shape(l){cx.beginPath();let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=l.from;i<l.to;i+=2){const x=X[i],y=Y[i];cx.lineTo(x,y);a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y);}cx.closePath();return[a,b,c,d];}
function shade(l,stops,k){const[a,b,c,d]=shape(l),w=c-a,h=d-b,g=cx.createLinearGradient(a+w*.24,b,c-w*.24,d);for(const[p,col,o]of stops)g.addColorStop(p,`rgba(${col},${o*k})`);cx.fillStyle=g;cx.fill();}
const DARK='30,28,62',LIT='255,255,255';
// the dome is lit like a ball: bright at the upper left, falling away evenly
function ball(l,stops,k){const[a,b,c,d]=shape(l),w=c-a,h=d-b;cx.save();cx.clip();cx.translate(a+w*(.36-turnd.side*.45),b+h*(.27+turnd.fore*.4));cx.scale(1,h/w);const g=cx.createRadialGradient(0,0,0,0,0,w*.86);for(const[p,col,o]of stops)g.addColorStop(p,`rgba(${col},${o*k})`);cx.fillStyle=g;cx.fillRect(-w,-w*2,w*2.4,w*5);cx.restore();}
const WARM='255,240,218',NIGHT='0,0,0',DAY={shell:[[0,DARK,.03],[.3,DARK,0],[.6,DARK,.035],[1,DARK,.15]],field:[[0,DARK,.085],[.5,DARK,.04],[1,DARK,.005]],hole:[[0,DARK,.3],[.5,DARK,.12],[1,LIT,.5]],ball:[[0,LIT,1],[.3,LIT,.75],[.52,DARK,.02],[.78,DARK,.13],[1,DARK,.27]]},
 DIM={shell:[[0,WARM,.17],[.35,WARM,.09],[.7,WARM,.03],[1,WARM,0]],field:[[0,NIGHT,.34],[.5,NIGHT,.16],[1,WARM,.07]],hole:[[0,NIGHT,.7],[.5,NIGHT,.4],[1,WARM,.24]],ball:[[0,WARM,.5],[.25,WARM,.28],[.55,WARM,.07],[.8,NIGHT,.2],[1,NIGHT,.5]]};
function model3d(k){const T=V.t,D=1-night;if(T>0){cx.save();cx.translate(V.x,V.y+V.R*(V.tilt+.025));cx.scale(1,.085);const g=cx.createRadialGradient(0,0,0,0,0,V.R*.94);for(const[p,o]of[[0,.3],[.35,.2],[.7,.06],[1,0]])g.addColorStop(p,night>.5?`rgba(${WARM},${o*T*(night-.5)*.5})`:`rgba(${DARK},${o*T*(1-2*night)})`);cx.fillStyle=g;cx.fillRect(-V.R,-V.R,V.R*2,V.R*2);cx.restore();
  cx.fillStyle=`rgb(${tint([217,216,227],[30,29,35])})`;cx.globalAlpha=T;shape(RIM[3]);cx.fill();cx.globalAlpha=1;}
 cx.fillStyle=`rgba(${tint(PAPER,[20,20,25])},${k})`;shape(RIM[0]);cx.fill();
 for(const[S,o]of[[DAY,D],[DIM,night]])if(o>0){shade(RIM[0],S.shell,k*o);NOTE.forEach(({field,hole},i)=>{shade(field,S.field,k*o);i?shade(hole,S.hole,k*o):ball(hole,S.ball,k*o);});}}
function hit(k,hand){if(!ready)return()=>{};const h={k,t:performance.now()/1000,v:hand?1:.55,q:15+k*1.5};hits.push(h);if(hits.length>8)hits.shift();mark(k,true);const lift=()=>{if(h.off)return;h.off=performance.now()/1000;setTimeout(()=>mark(k,false),Math.max(0,240-(h.off-h.t)*1000));};if(!hand){setTimeout(lift,200);return lift;}
 mine=true;held++;let up=false;clearInterval(auto);const off=PanSound.press(k,POS[k][0]*.45);return()=>{if(!up){up=true;held--;}lift();off();};}
const press=(el,at)=>{const down=new Map,end=e=>{const d=down.get(e.pointerId);if(!d)return;down.delete(e.pointerId);clearTimeout(d.wait);if(d.off)d.off();else if(e.type==='pointerup'&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<10){const off=hit(d.k,true);setTimeout(off,110);}};
 el.addEventListener('pointerdown',e=>{const k=at(e);if(k<0||e.button)return;const d={x:e.clientX,y:e.clientY,k};down.set(e.pointerId,d);if(e.pointerType==='mouse')d.off=hit(k,true);else d.wait=setTimeout(()=>{d.off=hit(k,true);},150);});
 el.addEventListener('pointermove',e=>{const d=down.get(e.pointerId);if(d&&!d.off&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>10){clearTimeout(d.wait);down.delete(e.pointerId);}});
 addEventListener('pointerup',end);addEventListener('pointercancel',end);el.addEventListener('contextmenu',e=>{if(e.pointerType!=='mouse')e.preventDefault();});};
const inField=(l,x,y)=>{let c=false;for(let i=l.from,j=l.to-1;i<l.to;j=i++)if((Y[i]>y)!==(Y[j]>y)&&x<(X[j]-X[i])*(y-Y[i])/(Y[j]-Y[i])+X[i])c=!c;return c;};
const near=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(const k of[1,2,3,4,5,6,7,8,0])if(inField(NOTE[k].field,x,y))return k;let b=-1,m=V.R*.34;POS.forEach((p,i)=>{const q=spot(i),d=Math.hypot(q[0]-x,(q[1]-y)*1.5);if(d<m){m=d;b=i;}});return b;};
const SONG=[0,4,6,2,5,1,7,3];let si=0;
function demo(){clearInterval(auto);if(ready&&!mine&&!calm&&!paused)auto=setInterval(()=>hit(SONG[si++%8]),1700);}
/* a canvas of the size of the window, as fine as there; on a very large screen a little less */
function on(c,w,h){cv=c;cw=w;ch=h;const d=Math.min(2,Math.max(1,Math.sqrt(14e6/(w*h)))),W=Math.round(w*d),H=Math.round(h*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H;}cx=c.getContext('2d');cx.setTransform(d,0,0,d,0,0);}
/* one moment of it: go says whether the change plays forwards; o: at (where the photographed one stands), and where the played one goes. Times and curves are the website's */
function pose(c,w,h,dt,go,o){on(c,w,h);at=o.at;gold=o.gold;dt=Math.min(.05,dt);
 if(calm)prog=go?1:0;else prog=go?Math.min(.86,prog+dt/3.6):Math.max(0,prog-dt/1.9);
 const dark=go?prog>.14:prog>.6;night=calm?+dark:dark?Math.min(1,night+dt/.8):Math.max(0,night-dt/.8);
 const narrow=cw<620,tilt=narrow?.84:.52,lift=narrow?.36:.5,t=ease(.5,.76,prog),foot=o.foot,top=o.top,R1=Math.min(o.wide,(ch-foot-top)/(tilt*2+.12),640);
 V={x:mix(at.x,o.x,t),y:mix(at.y,top+(ch-foot-top)/2+R1*.05,t),R:mix(at.R,R1,t),tilt:mix(1,tilt,t),lift:mix(LIFT0,lift,t),deep:mix(.3,narrow?.8:.8,t),t,shade:ease(.4,.6,prog),line:ease(.06,.3,prog),front:prog<.28?9:mix(1.1,-.12,Math.min(1,(prog-.28)/.2))};
 lean(t,dt*60);
 const is=prog>.8&&go;if(is!==ready){ready=is;if(!is){aim=0;hits=[];}demo();told(is);}
 named=prog>.5;draw();const f=V.front;const e=ringAt(Math.min(1,Math.max(.02,f))),pc=v=>(v/HALF*50).toFixed(2)+'%',m=f>1.09?'':`radial-gradient(${pc(e.a*1.5)} ${pc(e.b*1.5)} at ${pc(e.x)} ${pc(e.y)},#000 ${Math.max(0,66.7-6/Math.max(.09,f)).toFixed(1)}%,transparent ${(66.7+6/Math.max(.09,f)).toFixed(1)}%)`;
 return{around:1-ease(.02,.13,prog),shade:1-ease(.24,.42,prog),gone:f<=-.1,mask:m,paper:`rgb(${tint(PAPER,BLACK)})`};}
/* the same drawing lying flat, for the rings that come to rest on it */
function flatly(c,w,h,v){const is=[w,h,v.x,v.y,v.R].join();if(is===lying&&!hits.length)return;lying=hits.length?'':is;on(c,w,h);const k=[night,spin,aim];night=1;spin=aim=0;named=false;V={x:v.x,y:v.y,R:v.R,tilt:1,lift:LIFT0,deep:.3,line:1,front:-1,t:0,shade:1,cy:1,sy:0,sl:0,hd:LIFT0};draw();[night,spin,aim]=k;}
return{NOTES,KEYS,BLACK,pose,flatly,press,near,hit,turnd,onTurn,
 ring(k){const h={k,t:performance.now()/1000,v:.55,q:15+k*1.5};hits.push(h);setTimeout(()=>{h.off=performance.now()/1000;},200);},
 dress(p,m,t){pads=p;mark=m;told=t;},point(x){if(ready&&!calm)aim=(x/cw-.5)*.3;},
 jump(go){prog=go?.86:0;night=go?1:0;},get prog(){return prog;},get night(){return night;},get ready(){return ready;},get paused(){return paused;},get held(){return held;},
 pause(){paused=!paused;if(paused){hits=[];mine=false;}demo();return paused;},
 rest(){ready=false;aim=0;hits=[];clearInterval(auto);told(false);}};
})();
