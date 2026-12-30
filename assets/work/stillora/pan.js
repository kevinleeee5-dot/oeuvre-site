/* The line-drawn handpan from stillora.co.nz, the one a visitor plays there. Geometry, light and wave are the shop's own code; only the stage around it is new. */
const STILLPAN = (() => {
"use strict";
const TAU=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t;
const NOTES=[['D3',146.83],['A3',220],['B♭3',233.08],['C4',261.63],['D4',293.66],['E4',329.63],['F4',349.23],['G4',392],['A4',440]],KEYS=['G','B','V','N','F','H','R','Y','T'];
const LIFT0=.239,DOME=.36,HALF=605.5;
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
const reach=(e,px,py)=>{let a=0,b=400;for(let i=0;i<16;i++){const m=(a+b)/2,u=px+m-e.x,v=py-e.y;Math.hypot((u*e.c+v*e.s)/e.a,(v*e.c-u*e.s)/e.b)<1?a=m:b=m;}return a;};
const NAME=TRACE.map(([f,d])=>{const[x,y]=flat(d.x+(reach(f,d.x,d.y)+reach(d,d.x,d.y))/2,d.y);return[x,y,dome(x,y),relief(x,y)[0]];});

const X=new Float32Array(NP),Y=new Float32Array(NP),E=new Float32Array(NP),WAVE=new Float32Array(260);
let cx,cw=1,ch=1,V={x:0,y:0,R:1,tilt:.52,lift:.5,deep:.8,t:1},hits=[];
const proj=(x,y,h)=>[V.x+x*V.R,V.y+(y*V.tilt-h*V.lift)*V.R],spot=k=>proj(POS[k][0],POS[k][1],TOP[k][0]+TOP[k][1]*V.deep);
const PEN='244,236,222',WARM='255,240,218',NIGHT='0,0,0';
function shape(l){cx.beginPath();let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=l.from;i<l.to;i+=2){const x=X[i],y=Y[i];cx.lineTo(x,y);a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y);}cx.closePath();return[a,b,c,d];}
function shade(l,stops){const[a,b,c,d]=shape(l),w=c-a,g=cx.createLinearGradient(a+w*.24,b,c-w*.24,d);for(const[p,col,o]of stops)g.addColorStop(p,`rgba(${col},${o})`);cx.fillStyle=g;cx.fill();}
function ball(l,stops){const[a,b,c,d]=shape(l),w=c-a,h=d-b;cx.save();cx.clip();cx.translate(a+w*.36,b+h*.27);cx.scale(1,h/w);const g=cx.createRadialGradient(0,0,0,0,0,w*.86);for(const[p,col,o]of stops)g.addColorStop(p,`rgba(${col},${o})`);cx.fillStyle=g;cx.fillRect(-w,-w*2,w*2.4,w*5);cx.restore();}
const S={shell:[[0,WARM,.17],[.35,WARM,.09],[.7,WARM,.03],[1,WARM,0]],field:[[0,NIGHT,.34],[.5,NIGHT,.16],[1,WARM,.07]],hole:[[0,NIGHT,.7],[.5,NIGHT,.4],[1,WARM,.24]],ball:[[0,WARM,.5],[.25,WARM,.28],[.55,WARM,.07],[.8,NIGHT,.2],[1,NIGHT,.5]]};
function draw(cv,w,h,view,o){const d=Math.min(2,devicePixelRatio||1,Math.max(1,Math.sqrt(6e6/(w*h)))),pw=Math.round(w*d),ph=Math.round(h*d);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}cx=cv.getContext('2d');cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,w,h);cw=w;ch=h;V=view;const t=performance.now()/1000;hits=hits.filter(h=>t-h.t<6);E.fill(0);
 for(const h of hits){const a=t-h.t,gone=h.off?Math.exp(-(t-h.off)*(h.off-h.t<.22?1:.9)):1,D=DIST[h.k];for(let i=0;i<260;i++){const d=i/120,f=a*.85-d;WAVE[i]=f>0?h.v*1.7*gone*smooth(0,.2,f)*Math.sin(f*h.q)*Math.exp(-f*(h.off?2.1:1.7))*Math.exp(-a*.45)/(1+d*.35):0;}
  for(let i=0;i<NP;i++){const u=D[i]*120,j=u|0;E[i]+=WAVE[j]+(WAVE[j+1]-WAVE[j])*(u-j);}}
 const R=V.R,T=V.tilt,H=V.lift*R,G=V.deep;for(let i=0;i<NP;i++){const w=E[i]/(1+Math.abs(E[i])*.95)*(1-.8*smooth(.8,.99,PR[i])),h=PH[i]-PD[i]*V.t+PG[i]*G+w*.095;X[i]=V.x+PX[i]*R;Y[i]=V.y+PY[i]*R*T-h*H;E[i]=w<0?-w:w;}
 cx.lineJoin='round';const small=R<260;
 if(V.t>0){cx.fillStyle='rgb(26,25,30)';cx.globalAlpha=V.t;shape(RIM[3]);cx.fill();cx.globalAlpha=1;}
 cx.fillStyle='rgb(15,15,18)';shape(RIM[0]);cx.fill();shade(RIM[0],S.shell);NOTE.forEach(({field,hole},i)=>{shade(field,S.field);i?shade(hole,S.hole):ball(hole,S.ball);});
 const path=(use,ok)=>{cx.beginPath();for(const l of LINES){if(!use(l)||small&&l.odd)continue;let pen=false;for(let i=l.from;i<l.to;i++){if(!SKIP[i]&&ok(i)){pen?cx.lineTo(X[i],Y[i]):cx.moveTo(X[i],Y[i]);pen=true;}else{if(pen)cx.lineTo(X[i],Y[i]);pen=false;}}}cx.stroke();},plain=l=>!l.edge&&!(l.core&&V.t>.5),edge=l=>l.edge&&!(l.drop&&V.t<.02),z=Math.min(1.7,Math.max(1,R/520));
 for(let k=0;k<5;k++){cx.strokeStyle=`rgba(${PEN},${[.6,.48,.38,.28,.18][k]})`;cx.lineWidth=[.8,.66,.56,.5,.45][k]*z;path(plain,i=>TONE[i]===k);}
 cx.strokeStyle=`rgba(${PEN},.72)`;cx.lineWidth=.8*z;path(edge,()=>true);
 {const a=V.y-R*(T+V.lift*.12),b=V.y-R*T*.02,g=cx.createLinearGradient(0,a,0,b);for(const[p,q]of[[0,.8],[.3,.66],[.65,.3],[1,0]])g.addColorStop(p,`rgba(0,0,0,${q*V.t})`);cx.save();cx.globalCompositeOperation='source-atop';cx.fillStyle=g;cx.fillRect(0,0,cw,b);cx.restore();}
 if(hits.length)for(const[lo,col,q,wd]of[[.07,'196,146,66',.7,.8],[.24,'255,206,112',.9,1.15],[.55,'255,232,176',1,1.3]]){cx.strokeStyle=`rgba(${col},${q})`;cx.lineWidth=wd*z;path(l=>plain(l)||edge(l),i=>E[i]>=lo);}
 if(o)o(k=>{const q=spot(k),m=NAME[k],p=proj(m[0],m[1],m[2]+m[3]*G);return[q[0],q[1],p[0],p[1]];});}
const inField=(l,x,y)=>{let c=false;for(let i=l.from,j=l.to-1;i<l.to;j=i++)if((Y[i]>y)!==(Y[j]>y)&&x<(X[j]-X[i])*(y-Y[i])/(Y[j]-Y[i])+X[i])c=!c;return c;};
const near=(x,y)=>{for(const k of[1,2,3,4,5,6,7,8,0])if(inField(NOTE[k].field,x,y))return k;let b=-1,m=V.R*.34;POS.forEach((p,i)=>{const q=spot(i),d=Math.hypot(q[0]-x,(q[1]-y)*1.5);if(d<m){m=d;b=i;}});return b;};
// a note is struck; what comes back is the finger leaving
function hit(k,hand){const h={k,t:performance.now()/1000,v:hand?1:.55,q:15+k*1.5};hits.push(h);if(hits.length>8)hits.shift();const lift=()=>{if(!h.off)h.off=performance.now()/1000;};if(!hand){setTimeout(lift,200);return lift;}const off=PanSound.press(k,POS[k][0]*.45);return()=>{lift();off();};}
return{NOTES,KEYS,LIFT0,draw,near,hit,still(){hits=[];},busy:()=>hits.length>0};
})();
