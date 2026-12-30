'use strict';
/* From the Stillora website (fly.js), as it stands there. Changed here only: the camera is handed in instead of being a global, the butterflies stay inside the picture, and scrolling does not carry them. */
/* The butterflies of the first picture, drawn live over a film that has none.
   Each starts exactly where and how the picture holds it, then lives its own life. A pointer or a finger coming near sends them off; they always come back.
   Their paper is the picture's own holds twelve wings cut from the picture and laid flat, in cells of 220 x 280 units, 1 unit = 1/200 of a wing's reach, 8 in a row.
   0-23: six wings in the light, six in shade, forewing then hind wing; 24-47 the same out of focus; 48 shadow, 49 body, 50 out of focus, 51 body in shade, 52 out of focus. */
window.Flies=(()=>{
 const CW=220,CH=280,U0=-12,V0=-172,Q=.8,COLS=8,REACH=200,GAP=7,SHUT=23;   // one cell of the sheet, its corner, its pixels per unit; reach of a wing; how far from the middle of the body the wings are hinged; how long the shutter stays open, in 60ths of a second
 const TONE=[0.928,0.688,1.063,0.517,0.823,0.621,0.199,0.324,0.245,0.347,0.086,0.322];   // how light each of the twelve wings is, 0 deep red to 1 pale
 // x, y, reach, turn, pitch, roll, angle of the right and the left wing, softness, light on the right and the left wing, [right: wing worn in light, in shade; left: the same]
 // read off the wide picture (1920 x 1080)
 const WIDE=[[1645,137,22,0.643,0.415,-1.019,0.083,1.023,3.7,0.12,0.2,[0,10,2,9]],
  [1416.3,162.9,37.4,-0.667,0.172,0.347,0.003,1.082,0,0.661,-0.376,[5,7,1,10]],
  [1038.8,177,25,0.643,0.415,-1.019,0.083,1.023,1,0.08,0.36,[4,10,0,11]],
  [1064.2,250.1,48.3,0.942,0.094,-0.904,0.343,0.579,0,0.285,1.131,[3,9,2,6]],
  [1588,234.1,38.2,-0.704,0.437,1.122,0.957,0.615,0.4,0.065,-0.424,[2,10,4,10]],
  [1521.2,283.2,48.3,-0.662,0.099,0.597,0.512,0.08,0,0.741,0.35,[1,11,3,7]],
  [812.9,255.7,24.3,-0.118,-0.855,0.41,-0.108,-0.242,1,0.08,-0.49,[0,10,2,10]],
  [1699.5,277.1,41.3,0.706,-0.465,0.532,-0.246,-0.239,0,-0.035,0.275,[4,10,0,8]],
  [925,327.6,45.8,0.643,0.415,-1.019,0.083,1.023,0,0.084,0.542,[3,10,3,6]],
  [1685.1,340.5,23.5,0.525,-0.402,0.379,-0.086,-0.245,3.1,-0.11,-0.1,[1,10,3,10]],
  [845.8,337.1,26,-0.586,-0.066,0.256,0.608,0.403,1,0.3,0.12,[0,6,2,10]],
  [1617,401.3,50.2,-0.533,0.218,0.932,0.746,0.245,0,0.992,0.251,[0,9,5,6]],
  [965.5,421.3,38.9,1.232,-0.265,-0.987,1.43,1.524,0,-0.009,0.616,[2,10,4,7]],
  [650,423,29.7,-0.959,-0.144,-0.649,-0.091,0.134,0.5,0.135,0.236,[1,11,3,8]],
  [1681,449,33,-0.667,0.172,0.347,0.003,1.082,1.5,0.264,0.255,[5,7,1,10]],
  [901.6,451,25,0.643,0.415,-1.019,0.083,1.023,3.4,0.2,0.5,[4,8,0,11]],
  [1783.6,493.1,34.6,-0.75,-0.008,0.484,0.567,1.502,0.4,0.084,-0.283,[1,10,3,10]],
  [840.4,504,54.6,0.356,-0.91,-1.114,0.989,1.256,0,-0.071,0.95,[0,10,2,9]],
  [1653,529,38,-0.539,0.313,0.936,0.722,0.302,0,0.508,-0.388,[5,7,1,10]],
  [882.2,654.8,43.2,0.704,0.089,-0.709,0.072,0.535,0,0.366,0.869,[1,9,4,8]],
  [1427.4,648.6,40.4,-0.539,0.313,0.936,0.722,0.302,0,0.694,-0.261,[0,6,2,10]],
  [1654.6,692,40.8,-0.586,-0.066,0.256,0.608,0.403,0,0.36,0.211,[5,11,1,6]],
  [727.7,708.8,23.8,-0.543,0.474,0.28,0.258,0.509,3.2,-0.024,-0.143,[3,10,5,10]]];
 const ONLYTALL=[[451.3,478.3,36.2,0.666,0.378,-0.6,0.518,0.619,1.3,0.265,0.556,[2,10,4,7]],
  [638,361,25,0.643,0.415,-1.019,0.083,1.023,3.7,0.12,0.2,[1,10,3,8]]];   // two more in the tall picture (1080 x 1920)
 const {sign,sin,cos,min,max,abs,hypot,PI,random,exp,atan2}=Math,TAU=PI*2,rnd=(a,b)=>a+(b-a)*random(),clamp=(v,a,b)=>min(b,max(a,v)),near=(v,to,rate,dt)=>to+(v-to)*exp(-rate*dt);
 const turn=(a,b)=>((b-a+PI)%TAU+TAU)%TAU-PI;                    // shortest way round

 return function(box,Kv){
  const cv=document.createElement('canvas'),sheet=new Image;let c=cv.getContext('2d');sheet.src='/assets/work/stillora/m/so-wing.webp';
  cv.className='flies';cv.setAttribute('aria-hidden','true');box.append(cv);   // over the page, not inside the picture: it reaches a little way down over what follows, so they can leave the picture
  const MORE=0;                                             // how far below the picture they can go, in heights of the picture
  let F=[],I,next=3,ch=1,near_by=true,page=null,roll=0,hand=null,lean={x:0,y:0,rx:0,ry:0,vx:0,vy:0},W=1920,H=1080,sc=1,ox=0,oy=0,dpr=1,tall=null,raf=0,last=0,time=0,run=false;
  const ptr={on:false,x:0,y:0,px:0,py:0,v:0};

  function fit(){const w=box.clientWidth,h=box.clientHeight,t=Kv.tall;dpr=min(2,Math.sqrt(8.3e6/max(1,w*h)));   /* drawn finer than an ordinary screen shows, so edges stay smooth */ch=h;cv.width=Math.round(w*dpr);cv.height=Math.round(h*(1+MORE)*dpr);
   if(tall===null){tall=t;hatch();}aim();}
  // the camera of the first picture, in the units of the picture they are living in
  function aim(){const k=Kv.cam();W=tall?1080:1920;H=tall?1920:1080;if(tall){sc=k.s/Kv.A;ox=k.x-Kv.BX*sc;oy=k.y-Kv.BY*sc;}else{sc=k.s;ox=k.x;oy=k.y;}}
  // the other picture takes over: everyone keeps its place in the scene, only the units change
  function move(){if(tall===null||Kv.tall===tall)return;tall=Kv.tall;const a=tall?.91:1/.91,bx=tall?-621:621/.91,by=tall?562:-562/.91,[X,Y]=[v=>v*a+bx,v=>v*a+by];
   for(const o of F){o.x=X(o.x);o.y=Y(o.y);o.hx=X(o.hx);o.hy=Y(o.hy);o.s*=a;o.r*=a;o.vx*=a;o.vy*=a;o.spd*=a;o.free*=a;o.q0=o.q0.map(v=>v*a);o.aim=null;for(const h of o.h||[]){h[0]=X(h[0]);h[1]=Y(h[1]);}}
   I=tall?[580,960,240]:[1320,437,264];if(tall&&!F.some(o=>o.extra))F.push(...brood(ONLYTALL));ptr.on=false;aim();}
  function hatch(){I=tall?[580,960,240]:[1320,437,264];   // where the instrument is
   F=brood(tall?WIDE.map(([x,y,s,...r])=>[.91*x-621,.91*y+562,.91*s,...r]).concat(ONLYTALL):WIDE);next=rnd(2.5,4);}
  function brood(L){const all=L===ONLYTALL?WIDE.map(l=>[0,0,.91*l[2]]):L;
   const sm=min(...all.map(l=>l[2])),sM=max(...all.map(l=>l[2])),slot=L.map((_,i)=>[random(),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
   return L.map(([x,y,s,rz,rx,ry,f1,f2,b,t1,t2,w4],i)=>{const f=(f1+f2)/2,lit=(t1+t2)/2;
    const o={extra:ONLYTALL.some(l=>l[0]===x&&l[1]===y),hx:x,hy:y,x,y,vx:0,vy:0,s,z:0,rz0:rz,rx0:rx,ry0:ry,rz,rx,ry,f,g:f,b,lit,odd:(f1-f2)/2,tn:[t1,t2],wear:w4,fast:0,
     // its own nature: how near it is (0 far, 1 near); the small beat fast and the large slowly, and no two alike; how fast it beats, how wide, how long it rests, how it holds its wings then, how easily it startles, how fast it travels, how long it stays away
     deep:(s-sm)/(sM-sm),hz:1.2*3**(.5*slot[i]/(L.length-1)+.5*(sM-s)/(sM-sm)),wits:rnd(.02,.3),far:0,burst:0,began:-9,amp:rnd(.42,.68),mid:rnd(.42,.66),rest:rnd(.9,2.7),hold:random()<.55?rnd(.02,.3):rnd(.85,1.25),nerve:rnd(.75,1.3),cruise:rnd(85,165)*(s<32?.8:1),stay:rnd(.4,1.3),side:random()<.5?-1:1,
     w:[rnd(.16,.3),rnd(.13,.26),rnd(.35,.6),rnd(.3,.55)],q:[0,0,0,0,0,0].map(()=>rnd(0,TAU)),r:rnd(9,20)*s/40,
     ph:rnd(0,TAU),rate:0,wt:0,slow:rnd(.5,1),A:.5,k:0,beat:false,left:0,to:f,mode:'home',t:0,end:0,dir:0,top:0,delay:0,settle:0,soft:0,yaw:0,spd:0,rate_:0,m:0,zs:random()<.5?-1:1,aim:null,next:0,effort:0,turning:0,bend:0,sweep:0};
    [[o.ha,o.hb,o.hc],[o.na,o.nb,o.nc]]=held(rz,rx,ry);o.l0=[1,-1].map(sd=>light(o.rx,o.ry,o.rz,sd,f+sd*o.odd));o.left=rnd(.05,2.2);o.q0=wander(o,0);o.free=hypot(x-I[0],y-I[1])-24;if(t_(o))o.hy-=80;if(LOW(x,y))o.hy=o.y-=tall?105:115;
    // upright, the words of this page stand in the sky: the two that live up there live lower down here
    if(tall&&o.extra)[o.x,o.y]=[o.hx,o.hy]=y>400?[262,604]:[905,592];return o;});}
  /* how it is held, as two directions: where the head points and where the back faces (x right, y down, z towards the viewer) */
  const unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l);},held=(rz,rx,ry)=>{const cz=cos(rz),sz=sin(rz),cx=cos(rx),sx=sin(rx),cy=cos(ry),sy=sin(ry);return[[sz*cx,-cz*cx,-sx],[cz*sy+sz*sx*cy,sz*sy-cz*sx*cy,cx*cy]];};
  const EL=.52,UP=[0,-cos(EL),sin(EL)],TO=[0,sin(EL),cos(EL)];   // we look a little down on them: what is up, and what comes towards us
  // how squarely a wing held like this faces the evening light, 0-1
  function light(rx,ry,rz,sd,f){const cz=cos(rz),sz=sin(rz),cx=cos(rx),sx=sin(rx),cy=cos(ry),sy=sin(ry),X=[cz*cy-sz*sx*sy,sz*cy+cz*sx*sy,-cx*sy],B=[-sz*cx,cz*cx,sx],Z=[cz*sy+sz*sx*cy,sz*sy-cz*sx*cy,cx*cy],A=X.map((v,i)=>v*cos(f)*sd+Z[i]*sin(f));return facing(A,B);}
  function facing(A,B){const n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];return clamp((abs(-.117*n[0]-.195*n[1]+.974*n[2])-.3)/.65,0,1);}
  const LOW=(x,y)=>{const X=tall?(x+621)/.91:x,Y=tall?(y-562)/.91:y;return X>600&&X<860&&Y>640&&Y<780;};   // the one low over the water makes room for the sentence there
  const t_=o=>tall&&o.y<400;                                    // the topmost one leaves the line of text
  const wander=(o,t)=>[o.r*(sin(t*o.w[0]*TAU+o.q[0])+.45*sin(t*o.w[2]*TAU+o.q[2])),o.r*(.8*sin(t*o.w[1]*TAU+o.q[1])+.4*sin(t*o.w[3]*TAU+o.q[3]))];
  // a slow, never repeating unrest between -1 and 1
  const unrest=(o,rate,i)=>(sin(time*rate*TAU+o.q[i])+.6*sin(time*rate*1.73*TAU+o.q[i+1])+.35*sin(time*rate*3.1*TAU+o.q[(i+2)%6]))/1.95;
  // how low it may fly: to the foot of the picture, and on over what follows as far as that shows in the window
  const low=()=>{const foot=(ch-oy)/sc,seen=0;return seen>ch*.08?foot+min(seen-ch*.06,ch*MORE*.62)/sc:min(H*.92,foot-20);};let floor=0;
  // somewhere to drift to: no plan in it, just near enough and mostly to one side
  const drift=o=>{const l=-ox/sc+30,r=(cv.width/dpr-ox)/sc-30,sd=random()<.68?sign(cos(o.yaw)):-sign(cos(o.yaw)),y0=-oy/sc+50;let x=o.x+sd*rnd(110,360);if(x<l||x>r)x=o.x-sd*rnd(110,300);o.aim=[clamp(x,l,r),clamp(o.y+(o.stroll?rnd(60,420):rnd(-150,170)),y0,floor)];o.next=rnd(.8,1.9);};
  const go=(o,mode,end)=>{if(o.mode==='home'&&mode!=='home'){/* off it goes the way it is facing, wings clapped together over its back, with a push of the legs */o.yaw=atan2(TO[1]*o.hb+TO[2]*o.hc,o.ha);o.spd=20;o.vy-=26*o.s/40;if(o.k<.6)o.ph=PI/2-.5;o.beat=true;o.began=time;o.left=rnd(.5,1.1);o.aim=null;}o.mode=mode;o.t=0;o.end=end;};

  /* one life: home (hovers, beats a few times, glides, rests) -> startled, after its own short delay -> flees, quick and zigzag, then slowing
     -> roams a while, unhurried, now beating, now gliding -> comes back along a curve, brakes with quick small beats -> home */
  function startle(o,away,g,late){if(o.delay>0)return;o.dir=away+rnd(-.75,.75);o.g0=g;o.delay=late;}
  function step(dt){time+=dt;
   // turned in the hand, the phone is a window: the near ones shift most, all of them show another side, and a quick turn is a gust
   if(hand){lean.rx+=(hand[0]-lean.rx)*(1-exp(-dt/9));lean.ry+=(hand[1]-lean.ry)*(1-exp(-dt/9));const x=near(lean.x,Math.tanh((hand[0]-lean.rx)*2.4),9,dt),y=near(lean.y,Math.tanh((hand[1]-lean.ry)*2.4),9,dt);lean.vx=(x-lean.x)/dt;lean.vy=(y-lean.y)/dt;lean.x=x;lean.y=y;}ptr.v*=exp(-5*dt);const R=ptr.finger?300:180;
   /* the page is scrolled: the picture slides away under them, and they, being in the air, are not carried along at once. The near ones stay behind most; all of them have to beat to catch up, and a hard scroll takes some of them along */
   {const y=0,d=page===null?0:clamp(y-page,-ch*.12,ch*.12)/sc;page=y;roll=near(roll,d/dt,9,dt);const w=min(1,abs(roll)*sc/1500);
    if(abs(d)>.05)for(const o of F){const give=o.mode==='home'?1:.8,off=(o.y-o.hy)*d>0?clamp(1-abs(o.y-o.hy)/(230*(.5+o.deep)),0,1):1,f=(.14+.5*o.deep)*give*off;if(o.y+d*f<(ch-oy)/sc+ch/sc*MORE*.8&&o.y+d*f>-60)o.y+=d*f;
     const ix=o.x-I[0],iy=o.y-I[1],r=hypot(ix,iy)||1,lim=min(I[2]+o.s*.75,hypot(ix,iy-d*f));if(r<lim){o.x=I[0]+ix/r*lim;o.y=I[1]+iy/r*lim;}   // not in front of the instrument
     if(w>.08){o.vx+=(roll>0?1:-1)*sin(o.q[5]+o.t)*w*130*dt;if(!o.beat&&random()<dt*(3+14*w)){o.beat=true;o.began=time;o.left=rnd(.5,1.2);o.a=o.amp*rnd(.9,1.3);}
      if(o.mode==='home'&&o.delay<=0&&random()<dt*1.5*w*w*o.nerve){o.dir=(roll>0?1:-1)*PI/2+rnd(-.9,.9);o.far=rnd(-.15,.35);go(o,'roam',rnd(1.2,2.4));}}}
    if(w>.05)for(const o of F)if(o.mode==='home')o.settle=max(o.settle,w);}
   // left alone, one of them now and then goes for a short flight of its own
   if((next-=dt)<0){next=rnd(2.2,5.5);const h=F.filter(o=>o.mode==='home'&&o.s>26);if(h.length){const o=h[random()*h.length|0];o.dir=atan2(o.y-I[1],o.x-I[0])+rnd(-1.1,1.1);o.far=rnd(-.2,.25);go(o,'roam',rnd(1.2,2.6));}}
   if(!tall&&!Kv.moving)F=F.filter(o=>!o.extra||o.y>-2*o.s);   // the two that belong to the high sky are gone once it is out of sight
   floor=low();
   for(const o of F){
    /* --- the pointer: a quick one frightens from afar, one that keeps still is soon tolerated --- */
    if(ptr.on&&!(o.mode==='flee'&&o.t<.3)){const ax=ptr.x-ptr.px,ay=ptr.y-ptr.py,l=ax*ax+ay*ay,u=l?clamp(((o.x-ptr.px)*ax+(o.y-ptr.py)*ay)/l,0,1):1,dx=o.x-(ptr.px+ax*u),dy=o.y-(ptr.py+ay*u),d=hypot(dx,dy)||1,r=R*o.nerve*(ptr.v>60||ptr.fresh?1:.38);
     if(d<r){const g=clamp((1-d/r)*1.25+min(ptr.v,2400)/7000,.15,1);startle(o,atan2(dy-.25*d,dx),g,o.wits*(.35+.65*d/r)+.2*d/r);}}
    if(o.delay>0&&(o.delay-=dt)<=0){o.delay=0;go(o,'flee',rnd(.4,.7)+.45*o.g0);o.top=(260+330*o.g0+(ptr.finger?60:0))*rnd(.75,1.25);o.burst=rnd(.2,.95);o.a=rnd(.55,.85);o.far=rnd(-.24,.36);
     // one taking off unsettles its neighbours, a moment later
     if(o.g0>.3)for(const p of F)if(p!==o&&p.mode==='home'&&hypot(p.x-o.x,p.y-o.y)<105&&random()<.45)startle(p,atan2(p.y-o.y,p.x-o.x),o.g0*.4,rnd(.12,.4));}

    /* --- where it wants to go, and how fast. In the air it can only go where its head points: to go elsewhere it has to turn, and it turns through the depth of the scene, as they do.
       It climbs by beating and comes down by gliding, on a slope: it never dives and never slides backwards --- */
    o.t+=dt;let cx_=0,uy=0,V=o.cruise,quick=5,drive=0;const hx=o.hx-o.x,hy=o.hy-o.y,dist=hypot(hx,hy)||1;
    if(o.mode==='flee'){const q=o.t/o.end;V=o.top*(1-.5*max(0,q-.3)/.7);const c0=cos(o.dir);cx_=(c0<0?-1:1)*max(.5,abs(c0))+.5*unrest(o,1.7,1);uy=V*(clamp(sin(o.dir),-.8,floor>H?.62:.12)-.34)+V*.35*unrest(o,2.2,0);quick=9;drive=1-.4*max(0,q-.35);   // startled, it climbs away in jerks, or slips off low when the fright came from above
     if(q>=1)go(o,'roam',o.stay*rnd(1.1,2.4)+((o.stroll=floor>H&&o.y>H*.42&&random()<.7)?rnd(4,7.5):0));}   // where more of the page shows, the low ones may take a longer turn; some of those happen to lead over it
    else if(o.mode==='roam'){if(!o.aim||(o.next-=dt)<0||hypot(o.aim[0]-o.x,o.aim[1]-o.y)<45)drift(o);cx_=(o.aim[0]-o.x)/120+.55*unrest(o,.9,2);uy=(o.aim[1]-o.y)*1.3+V*.4*unrest(o,1.1,3);V*=1+.25*unrest(o,.5,4);drive=.5;if(o.t>o.end)go(o,'back',0);}
    if(o.mode==='back'){/* it comes in the way it will be facing, slower and more upright all the time */const side=held(o.rz0,o.rx0,o.ry0)[0][0],ap=clamp((dist-60)/160,0,1)*110;cx_=(hx-side*ap)/70+.4*unrest(o,.9,1)*min(1,dist/140);uy=hy*1.5+V*.35*unrest(o,1.2,2)*min(1,dist/140);V=clamp(dist*1.25,34,o.cruise*1.25);drive=.55;quick=6;
     if(dist<16){go(o,'home',0);o.settle=1;o.beat=true;o.left=rnd(.5,1);o.a=o.amp*.8;const w=wander(o,o.wt);o.q0=[w[0]-(o.x-o.hx),w[1]-(o.y-o.hy)];o.ease=0;}}
    if(o.mode==='home'){/* only its wings move it: while they are still it hangs where it is, and each run of beats takes it a little way on */o.wt+=dt*o.k*clamp(.45+o.rate/TAU*.55,.6,1.9);const [wx,wy]=wander(o,o.wt),dec=exp(-.6*dt*o.k),hold=1.75+6*(1-o.k)+2.2*o.settle;if(o.ease!==undefined){o.q0[0]*=dec;o.q0[1]*=dec;}      // the place it came back to melts into its usual round
     o.vx+=((o.hx+wx-o.q0[0]-o.x)*2.4*o.k-o.vx*hold)*dt;o.vy+=((o.hy+wy-o.q0[1]-o.y)*2.4*o.k-o.vy*hold)*dt;o.rate_=0;}
    else{let sx_=0,sy_=0;// each keeps its own air: it gives way to the others
     const give=o.mode==='back'?clamp(1.3-o.t/3,0,1)*clamp(dist/110-.4,0,1):1;   // on its way home it lets nobody keep it out for long
     if(give)for(const p of F){if(p===o)continue;const ax=o.x-p.x,ay=o.y-p.y,room=(o.s+p.s)*1.75;if(abs(ax)>room||abs(ay)>room)continue;const l=hypot(ax,ay)||1;if(l<room){const w=(1-l/room)*give;cx_+=ax/l*w*1.6;uy+=ay/l*w*150;sy_+=ay/l*w*40;}}
     // straight down is not a way they fly: what lies below is reached on a slope, to one side and then the other
     if(o.mode!=='flee'&&uy>0&&abs(cx_)<.8){const far=o.mode==='back'?clamp((dist-70)/90,0,1):1,w=sin(o.t*1.9+o.q[2]);cx_+=(w<0?-1:1)*min(1,abs(w)*3)*.95*far*clamp(uy/60,0,1);}
     // round the instrument, not across it
     const ix=o.x-I[0],iy=o.y-I[1],d=hypot(ix,iy)||1,lim=min(I[2]+o.s*.9,max(o.free,I[2]*.55)),nx=ix/d,ny=iy/d,m=lim+90-d;
     if(m>0){const w=clamp(m/90,0,1)*(o.mode==='back'?clamp(2.6-o.t/4,0,1):1);if(cos(o.yaw)*nx<.2)cx_+=nx*w*1.7;uy+=(ny<0?-1:1)*w*(1-abs(nx)*.5)*120;if(d<lim&&w>0){sx_+=nx*(lim-d)*3.4;sy_+=ny*(lim-d)*3.4;}}
     const l=-ox/sc-10,r=(cv.width/dpr-ox)/sc+10,tp=-oy/sc+24;if(o.x<l)cx_=1;if(o.x>r)cx_=-1;if(o.y<tp)uy=max(uy,(tp-o.y)*3);if(o.y>floor)uy=min(uy,(floor-o.y)*2.2);
     // what is not wanted across the picture it flies towards us or away from us
     if(o.z>.26)o.zs=-1;else if(o.z<-.24)o.zs=1;cx_=clamp(cx_,-1,1);const goal=atan2(o.zs*Math.sqrt(max(.03,1-cx_*cx_)),cx_),dy=turn(o.yaw,goal);
     o.rate_=near(o.rate_,clamp(dy*quick*1.1,-quick,quick),11,dt);o.yaw+=o.rate_*dt;
     const climb=-V*.78,sink=V*(o.mode==='back'?(o.beat?.32:.45):o.beat?.45:.62);uy=clamp(uy,climb,sink);o.want=uy/V;
     o.spd=near(o.spd,V*(1-.3*max(0,-uy/V))*(1-.22*min(1,abs(o.rate_)/8)),o.mode==='flee'?5:2.6,dt);
     // each beat lifts it on the way down and drives it on the way up
     const beat=cos(o.ph)*min(1,o.k*1.1),v=o.spd*(1+.2*beat);o.fy=near(o.fy||0,uy,o.mode==='flee'?6:3.2,dt);
     o.vx=near(o.vx,v*cos(o.yaw)+sx_,16,dt);o.vy=near(o.vy,o.fy+sy_+.15*o.s*o.rate*beat+(1-o.k)*V*.1+o.spd*sin(o.yaw)*.16,16,dt);o.z=clamp(o.z+sin(o.yaw)*o.spd/620*dt,-.42,.46);}
    o.settle=max(0,o.settle-dt*.9);
    if(o.mode==='home')o.vy-=o.k*o.rate/TAU*(max(0,-cos(o.ph))*11-3.5)*(o.s/45)*dt;
    if(hand&&o.mode==='home'&&!o.beat&&hypot(lean.vx,lean.vy)>.8)o.left=min(o.left,rnd(0,.3));   // a gust sets it beating
    if(hand){o.vx+=lean.vx*60*o.nerve*dt*3;o.vy+=lean.vy*45*o.nerve*dt*3;if(hypot(lean.vx,lean.vy)>5&&o.mode==='home'&&random()<dt*5)startle(o,atan2(lean.vy,lean.vx),.35,rnd(.02,.2));}
    o.x+=o.vx*dt;o.y+=o.vy*dt;const sp=hypot(o.vx,o.vy);

    /* --- the wings: beats come in runs of uneven length, and between the runs it glides --- */
    o.effort=near(o.effort,o.mode==='home'?.3*o.settle:drive,o.mode==='flee'?16:3,dt);const e=o.effort;o.left-=dt;
    if(o.mode==='flee'&&o.t<o.burst){o.beat=true;o.left=rnd(.1,.4);}
    // at rest it does not join in when a neighbour has only just begun
    else if(o.left<=0&&!o.beat&&o.mode==='home'&&F.some(p=>p!==o&&time-p.began<.4&&hypot(p.x-o.x,p.y-o.y)<260))o.left=rnd(.15,.6);
    else if(o.mode!=='home'&&o.want<-.3&&o.beat&&o.left<=0)o.left=rnd(.15,.4);   // no gliding while it climbs
    else if(o.left<=0){o.beat=!o.beat;const away=o.mode!=='home';
     if(o.beat){o.began=time;if(o.k<.06)o.ph=rnd(0,TAU);o.left=away?rnd(.35,1.15):rnd(.6,2.2)/(o.hz/2.2);o.run=rnd(.72,1.25);o.a=o.amp*rnd(.75,1.2)*(away?1.15:1);}
     else{o.slow=rnd(.5,1)*(o.hz/2)**.35;if(!away)o.a=o.amp*rnd(.7,1.05);o.left=away?(o.want>.12?rnd(.3,.65):rnd(.1,.3)):o.rest*rnd(.5,1.7);o.to=away?rnd(.2,.42):random()<.75?o.hold+rnd(-.1,.12):rnd(.1,1.15);}}
    const hz=o.hz*(o.run||1)*(1+.12*unrest(o,.8,4))*(1+1.55*e);
    /* it never quite stops: between the quick runs the wings go on, slowly */const home=o.mode==='home',idle=!o.beat;o.rate=near(o.rate,o.beat?TAU*hz:idle?TAU*o.slow*(home?1:1.5):0,o.beat?12:4,dt);let apart=0;if(o.k>.2)for(const p of F)if(p!==o&&p.k>.2){const l=hypot(p.x-o.x,p.y-o.y);if(l<320)apart+=sin(o.ph-p.ph)*(1-l/320)*p.k;}
    o.ph+=(o.rate+clamp(apart*2.4,-.3*o.rate,.3*o.rate))*dt;   /* near ones never fall into step: each shifts away from the others' beat */
    o.k=near(o.k,o.beat?1:home?.86:.34,o.beat?11:4,dt);o.A=near(o.A,o.a||o.amp,6,dt);
    // down fast, up slower; the hind wings and the tips come a little after
    const a=o.A,mid=o.mid+.1*e,stroke=p=>mid+a*sin(p+.5*sin(p)),calm_=o.to+.05*sin(time*1.7+o.q[0])+.02*sin(time*5.3+o.q[1]),lag=.55;
    const mix=v=>calm_+(v-calm_)*o.k,was=o.f;o.f=near(o.f,mix(stroke(o.ph)),34,dt);o.fast=near(o.fast,abs(o.f-was)/dt,14,dt);o.g=near(o.g,mix(mid+(stroke(o.ph-lag)-mid)*.84),30,dt);
    o.bend=near(o.bend,clamp(-cos(o.ph)*a*o.k*(.16+.2*min(1,o.rate/40)),-.34,.34),22,dt);o.sweep=near(o.sweep,-.11*cos(o.ph)*o.k*(.5+e),18,dt);

    /* --- the body: head up always, steeper the slower it flies and the more it climbs; it nods once with every beat and leans into its turns. At home it is held as in the picture --- */
    o.m=near(o.m,o.mode==='home'?0:o.mode==='back'?clamp((dist-14)/80,0,1):1,o.mode==='home'?3:o.mode==='back'?5:9,dt);
    const j=held(o.rz0+.07*sin(o.wt*1.1+o.q[1]),clamp(o.rx0+.09*sin(o.ph+.6)*o.k,-1.05,1.05),o.ry0+.09*sin(o.wt*.9+o.q[3]));let hT=j[0],nT=j[1];
    if(o.m>.003){const th=clamp(1.02-o.spd/430+.5*clamp(-(o.fy||0)/max(60,o.spd),-.5,1),.24,1.2)+.22*o.k*sin(o.ph),c=cos(o.yaw),s=sin(o.yaw),ct=cos(th),st=sin(th),bank=clamp(o.rate_*.13,-.75,.75),
      f=[c,TO[1]*s,TO[2]*s],side=[-s,TO[1]*c,TO[2]*c],h=f.map((v,i)=>v*ct+UP[i]*st),n=UP.map((v,i)=>v*ct-f[i]*st+side[i]*bank);hT=hT.map((v,i)=>v+(h[i]-v)*o.m);nT=nT.map((v,i)=>v+(n[i]-v)*o.m);}
    {const e_=1-exp(-(o.mode==='home'?7:20)*dt),h=unit([o.ha+(hT[0]-o.ha)*e_,o.hb+(hT[1]-o.hb)*e_,o.hc+(hT[2]-o.hc)*e_]);let n=[o.na+(nT[0]-o.na)*e_,o.nb+(nT[1]-o.nb)*e_,o.nc+(nT[2]-o.nc)*e_];const k=n[0]*h[0]+n[1]*h[1]+n[2]*h[2];n=unit(n.map((v,i)=>v-k*h[i]));[o.ha,o.hb,o.hc]=h;[o.na,o.nb,o.nc]=n;}
    if(o.mode==='home')o.z=near(o.z,0,1.5,dt);
   }
   for(const o of F){const h=o.h||(o.h=[]);h.push([o.x,o.y,o.f,o.g,o.bend,o.sweep,o.ha,o.hb,o.hc,o.na,o.nb,o.nc,o.z]);if(h.length>SHUT+1)h.shift();}
   ptr.px=ptr.x;ptr.py=ptr.y;ptr.fresh=false;}

  /* the sheet in seven sizes, each about 0.7 of the one before: a butterfly is always drawn from the size next to its own, so its lines neither blur nor break up */
  const STEP=[1,.71,.5,.35,.25,.18,.125];let levels=[];
  function sizes(){levels=STEP.map((f,i)=>{const p=i>1?levelsOf[i-2]:sheet,k=document.createElement('canvas');k.width=Math.round(sheet.naturalWidth*f);k.height=Math.round(sheet.naturalHeight*f);const g=k.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(p,0,0,k.width,k.height);return levelsOf[i]=k;});}
  const levelsOf=[];

  // where the turned phone shows it: beside the instrument, never pushed in front of it
  function shown(o,n){if(!hand)return[o.x,o.y];const x=o.x+lean.x*72*n,y=o.y+lean.y*52*n,ix=x-I[0],iy=y-I[1],d=hypot(ix,iy)||1,lim=min(I[2]+o.s*.75,hypot(o.x-I[0],o.y-I[1]));if(d>=lim)return[x,y];const f=lim/d;return[I[0]+ix*f,I[1]+iy*f];}
  let FINE=42,slow=0;const main=c,KEYS=['x','y','f','g','bend','sweep','ha','hb','hc','na','nb','nc','z'],pad=[0,1].map(()=>document.createElement('canvas').getContext('2d'));
  let metal=null;const shade=document.createElement('canvas').getContext('2d'),mask_=new Image();mask_.onload=()=>metal=mask_;mask_.src='/assets/work/stillora/m/so-pan-mask.webp';
  let view=[0,0,1];                                             // what the drawing goes into: its corner and scale
  function draw(){if(!levels.length)return;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingQuality='low';const z=dpr*sc;
   shadows(z);
   for(const o of [...F].sort((a,b)=>a.s*(1+a.z)-b.s*(1+b.z))){const [sx_,sy_]=shown(o,clamp((o.s-16)/26,.2,1.25)),X=(ox+sx_*sc)*dpr,Y=(oy+sy_*sc)*dpr,m=o.s*z*1.9;if(X<-m||Y<-m||X>cv.width+m||Y>cv.height+m)continue;
    if(o.b<3){exposed(o,z);continue;}
    // far behind: thrown out of focus into soft discs of light, the way a lens does it. Drawn small, then spread twice, over a ring of five and a ring of four
    const R=(o.b-2.2)*3.6*z,h=Math.ceil(o.s*z*1.55+R*1.3),r=min(1,64/h),n=Math.ceil(2*h*r),[p,q]=pad;
    for(const g of pad){if(g.canvas.width<n||g.canvas.height<n)g.canvas.width=g.canvas.height=Math.ceil(n/16)*16+16;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,g.canvas.width,g.canvas.height);}
    view=[X-h,Y-h,r];c=p;exposed(o,z);c=main;view=[0,0,1];
    const spread=(from,to,N,rad,a0)=>{to.setTransform(1,0,0,1,0,0);to.globalAlpha=1;to.globalCompositeOperation='source-over';to.clearRect(0,0,to.canvas.width,to.canvas.height);to.globalCompositeOperation='lighter';to.globalAlpha=1/N;for(let i=0;i<N;i++)to.drawImage(from.canvas,cos(a0+i/N*TAU)*rad*r,sin(a0+i/N*TAU)*rad*r);};
    spread(p,q,5,R*.66,.3);spread(q,p,4,R*.44,.8);
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=.94;c.imageSmoothingQuality='high';c.drawImage(p.canvas,0,0,n,n,X-h,Y-h,n/r,n/r);c.imageSmoothingQuality='low';c.globalAlpha=1;}
   c.globalAlpha=1;}

  /* Shadows on the instrument: all of them first, so they lie under every wing, and only where its metal shows (pan-mask: its true outline, less the gloves).
     The higher one flies above it, the further off, the fainter its shadow. */
  function shadows(z){if(!metal)return;const [bx,by,bs]=tall?[325.4,704.9,509.6]:[1040,157,560],g=shade,n=Math.ceil(bs*z);let any=false;
   for(const o of F){if(o.b>=3)continue;const [x,y]=shown(o,clamp((o.s-16)/26,.2,1.25)),over=clamp((I[2]+o.s-hypot(x-I[0],y-I[1]))/40,0,1);if(!over)continue;
    if(!any){any=true;if(g.canvas.width!==n)g.canvas.width=g.canvas.height=n;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,n,n);}
    const up=max(min(1,hypot(o.x-o.hx,o.y-o.hy)/110)*(o.mode!=='home'),hypot(o.hx-I[0],o.hy-I[1])>I[2]?.45:0),d=o.s*z*(1+1.5*up);
    view=[(ox+bx*sc)*dpr-d*.13,(oy+by*sc)*dpr-d*.2,1];c=g;g.globalAlpha=.8*over*(1-.72*up);one(o,z,1,'shadow');}
   c=main;view=[0,0,1];if(!any)return;
   g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(metal,0,0,n,n);c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.drawImage(g.canvas,(ox+bx*sc)*dpr,(oy+by*sc)*dpr);}

  /* A slow shutter with a flash, like the picture: the flash holds the butterfly still for an instant, and what the wings swept through while the shutter stayed open lies round it as a soft trail.
     How long depends on where it is: the near ones sweep wide and soft across the lens, those by the instrument are nearly held, the far ones barely smear.
     A butterfly at rest has no trail and is exactly the one in the picture. */
  function exposed(o,z){const D=clamp(o.deep+o.z*1.3,0,1),h=o.h&&o.h.slice(-Math.round(8+14*D)-1),n=h?h.length-1:0;let M=0;
   if(n>2){let a=0,b=0;for(const v of h){a=max(a,abs(v[2]-o.f));b=max(b,hypot(v[0]-o.x,v[1]-o.y));}M=clamp((a-.08)/.5+(b/o.s-.15)*.75*(b/o.s>.15),0,1);}
   o.soft=max(min(1,M*1.6),clamp(hypot(o.vx,o.vy)/130,0,1)*(o.mode!=='home'));   // in movement nothing about it is black or hard
   if(M>.04){const now=KEYS.map(k=>o[k]),far=max(...h.map(v=>abs(v[2]-o.f)*o.s*sc+hypot(v[0]-o.x,v[1]-o.y)*sc)),N=clamp(Math.ceil(far/2.1),4,FINE),A=1-(1-(.68+.27*D)*M**.6)**(1/N);
    for(let i=0;i<N;i++){const t=n*i/N,j=t|0,u=t-j;KEYS.forEach((k,m)=>o[k]=h[j][m]+(h[j+1][m]-h[j][m])*u);one(o,z,A*(.6+.6*i/N),true);}
    KEYS.forEach((k,m)=>o[k]=now[m]);}
   one(o,z,1-(.34+.42*D)*M,false,1-.32*M);}

  function one(o,z,base,ghost,core=0){{const near_=clamp((o.s-16)/26,.2,1.25),[sx_,sy_]=shown(o,near_),X=((ox+sx_*sc)*dpr-view[0])*view[2],Y=((oy+sy_*sc)*dpr-view[1])*view[2],k=o.s*z*(1+o.z)/REACH*view[2];
    // across, along the body (tail down), towards the viewer; the phone's lean shows a little of another side
    let By=unit([-o.ha,-o.hb,-o.hc]),Rz=[o.na,o.nb,o.nc];{const k=Rz[0]*By[0]+Rz[1]*By[1]+Rz[2]*By[2];Rz=unit(Rz.map((v,i)=>v-k*By[i]));}let Rx=[By[1]*Rz[2]-By[2]*Rz[1],By[2]*Rz[0]-By[0]*Rz[2],By[0]*Rz[1]-By[1]*Rz[0]];
    if(lean.x||lean.y){const a=lean.x*.7,b=-lean.y*.55,X_=Rx.map((v,i)=>v*cos(a)-Rz[i]*sin(a)),Z_=Rz.map((v,i)=>v*cos(a)+Rx[i]*sin(a));Rx=X_;const Y_=By.map((v,i)=>v*cos(b)+Z_[i]*sin(b));Rz=Z_.map((v,i)=>v*cos(b)-By[i]*sin(b));By=Y_;}
    let lv=0;while(lv<4&&STEP[lv+1]*Q>=k*.9)lv++;const img=levels[lv],q=img.width/(COLS*CW),far=min(1,hypot(o.x-o.hx,o.y-o.hy)/70),fly_=clamp(hypot(o.vx,o.vy)/160,0,1)*(o.mode!=='home'),odd=o.odd*(1-.7*fly_),haze=clamp(max(min(1,o.b/1.3)*(1-.6*far),ghost?1:.62*o.soft,(abs(o.z)-.16)*3.2*far),0,1);   // out of focus where the picture has it so, and a little while a wing beats fast
    // one flat piece of paper hinged at the body: held at angle f, turned in its own plane by w
    const plane=(sd,f,w=0)=>{const cf=cos(f)*sd,sf=sin(f),a=[0,1,2].map(i=>Rx[i]*cf+Rz[i]*sf),cw=cos(w),sw=sin(w),A=a.map((v,i)=>v*cw+By[i]*sw),B=a.map((v,i)=>By[i]*cw-v*sw);return{A,B,z:A[2],lit:facing(A,B)};};
    const cell=(p,n,u0,u1,X0,Y0)=>{c.setTransform(p.A[0]*k,p.A[1]*k,p.B[0]*k,p.B[1]*k,X0,Y0);c.drawImage(img,(n%COLS*CW+(u0-U0))*q,(n/COLS|0)*CH*q,(u1-u0)*q,CH*q,u0,V0,u1-u0,CH);};
    // a wing wears two papers of the picture, one lit and one in shade, mixed to the light that falls on it now; the lit one is laid on the other, so its edge is not drawn twice
    const paper=(p,part,wear,m,row,u0,u1,X0,Y0)=>{if(abs(p.A[0]*p.B[1]-p.A[1]*p.B[0])<.012)return;const g=c.globalAlpha,h=row*24+part;if(m<.98)cell(p,wear[1]*2+h,u0,u1,X0,Y0);if(m<-.03){c.globalCompositeOperation='source-atop';c.globalAlpha=g*min(.72-.4*o.soft,-m*(.75-.35*o.soft));cell(p,53,u0,u1,X0,Y0);c.globalAlpha=g;c.globalCompositeOperation='source-over';}if(m>.02){if(m<.98)c.globalCompositeOperation='source-atop';c.globalAlpha=g*m;cell(p,wear[0]*2+h,u0,u1,X0,Y0);c.globalAlpha=g;c.globalCompositeOperation='source-over';}};
    const both=(fn)=>{if(haze<1){c.globalAlpha=base;fn(0);}if(haze>0){c.globalAlpha=base*(haze<1?haze:o.b>1.8?.84:.95);fn(1);}};
    const side=sd=>{const i=sd>0?0:1,wear=[o.wear[i*2],o.wear[i*2+1]],e=sd*odd,fo=plane(sd,o.f+e,-o.sweep),hi=plane(sd,o.g+e,o.sweep*.5),tip=plane(sd,o.f+e-o.bend,-o.sweep),U=92,gx=X+sd*GAP*Rx[0]*k,gy=Y+sd*GAP*Rx[1]*k,X1=gx+(fo.A[0]-tip.A[0])*U*k,Y1=gy+(fo.A[1]-tip.A[1])*U*k;
     // at rest exactly the light it has in the picture; from there it brightens and darkens as it turns
     const m=p=>clamp((o.tn[i]+(p.lit-o.l0[i])*1.0-TONE[wear[1]])/(TONE[wear[0]]-TONE[wear[1]]),-1,1);
     return{z:fo.z,fo,gx,gy,paint(row){paper(hi,1,wear,m(hi),row,U0,U0+CW,gx,gy);const l=m(fo)*.6+m(tip)*.4;if(abs(o.bend)<.03)paper(fo,0,wear,m(fo),row,U0,U0+CW,gx,gy);else{paper(fo,0,wear,l,row,U0,U+1.2,gx,gy);paper(tip,0,wear,l,row,U,U0+CW,X1,Y1);}}};};
    const a=side(1),b=side(-1);
    if(ghost==='shadow'){for(const w of[a,b])if(abs(w.fo.A[0]*w.fo.B[1]-w.fo.A[1]*w.fo.B[0])>.012)cell(w.fo,48,U0,U0+CW,w.gx,w.gy);return;}
    const [lo,hi]=a.z<b.z?[a,b]:[b,a];
    // body and feelers: a fold of paper, as wide from the side as from above
    const P=(u,v,h=0)=>[X+(Rx[0]*u+By[0]*v+Rz[0]*h)*k,Y+(Rx[1]*u+By[1]*v+Rz[1]*h)*k],L=hypot(By[0],By[1])||1,wd={A:[By[1]/L,-By[0]/L],B:By};if(wd.A[0]*Rx[0]+wd.A[1]*Rx[1]<0)wd.A=[-wd.A[0],-wd.A[1]];
    const trunk=row=>{const g=core?min(1,c.globalAlpha*core/base):c.globalAlpha,bl=clamp(o.lit*1.5+.1,0,1);c.setTransform(wd.A[0]*k,wd.A[1]*k,By[0]*k,By[1]*k,X-wd.A[0]*98*k+Rz[0]*3*k,Y-wd.A[1]*98*k+Rz[1]*3*k);
     for(const [n,al] of[[51,1],[49,bl]]){if(al<.02)continue;c.globalAlpha=g*al;c.drawImage(img,((n+row)%COLS)*CW*q,((n+row)/COLS|0)*CH*q,CW*q,CH*q,U0,V0,CW,CH);}c.globalAlpha=g;
     if(!row&&!ghost){c.setTransform(1,0,0,1,0,0);c.lineCap='round';c.strokeStyle=o.lit>.3?'rgba(222,128,138,.85)':'rgba(170,74,92,.8)';
      for(const [w0,to] of[[3.4,.55],[2.2,1]]){c.lineWidth=max(.6*dpr*min(1,sc*1.4),w0*k);c.beginPath();for(const s of[-1,1]){const e=3*sin(time*1.3+o.q[2]+s),q1=[s*4,-82,3],q2=[s*11,-104,6],q3=[s*(33+e),-134,12],mid_=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);c.moveTo(...P(...q1));c.quadraticCurveTo(...P(...mid_(q1,q2,to)),...P(...mid_(mid_(q1,q2,to),mid_(q2,q3,to),to)));}c.stroke();}}};   // the feelers thin out towards their ends
    both(row=>{lo.paint(row);if(o.f>.75){trunk(row);hi.paint(row);}else{hi.paint(row);trunk(row);}});}
   }

  const frame=t=>{raf=requestAnimationFrame(frame);let dt=min(.05,(t-last)/1000||0);slow+=((dt>.022?1:0)-slow)*.03;if(slow>.4&&FINE>6){FINE=Math.round(FINE*.7);slow=0;}   /* a device that cannot keep up gets a coarser trail */ last=t;for(;dt>0;dt-=1/60)step(min(dt,1/60));draw();};
  const start=()=>{if(run&&near_by&&!raf){page=null;last=performance.now();raf=requestAnimationFrame(frame);}},stop=()=>{cancelAnimationFrame(raf);raf=0;};
  function at(X,Y,fresh){const r=box.getBoundingClientRect(),q=box.clientWidth/r.width||1,x=((X-r.left)*q-ox)/sc,y=((Y-r.top)*q-oy)/sc,n=performance.now();if(fresh||!ptr.on){ptr.px=ptr.x=x;ptr.py=ptr.y=y;ptr.v=0;ptr.t=n;ptr.on=ptr.fresh=true;return;}
   const d=hypot(x-ptr.x,y-ptr.y),dt=max(8,n-ptr.t)/1000;ptr.v=max(ptr.v,min(4000,d/dt));ptr.x=x;ptr.y=y;ptr.t=n;}
  
  const host=box.closest('section')||box,off=()=>{ptr.on=false;ptr.v=0;};
  addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!raf)return;if(true){ptr.finger=false;at(e.clientX,e.clientY);}else off();},{passive:true});document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')off();});
  let lift=0;host.addEventListener('touchstart',e=>{if(!raf)return;clearTimeout(lift);ptr.finger=true;at(e.touches[0].clientX,e.touches[0].clientY,true);},{passive:true});host.addEventListener('touchmove',e=>raf&&at(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
  for(const n of['touchend','touchcancel'])host.addEventListener(n,()=>{clearTimeout(lift);lift=setTimeout(off,420);},{passive:true});
  Kv.listen(what=>{if(what==='size')fit();else{move();aim();}if(!raf||what==='size')draw();});
  let good=false;const load=()=>sheet.decode().then(()=>{good=true;sizes();fit();draw();});let ready=load();ready.catch(()=>{});
  return{el:cv,get ready(){return ready;},again(){if(good)return;sheet.src='/assets/work/stillora/m/so-wing.webp?'+Math.random();ready=load();ready.catch(()=>{});},play(){run=true;start();},pause(){run=false;stop();},turn(side,fore){if(!hand){lean.rx=side;lean.ry=fore;}hand=[side,fore];},get lean(){return lean;},get list(){return F;},at,off};
 };
})();
