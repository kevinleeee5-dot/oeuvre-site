'use strict';
/* A handpan modelled from the way one behaves: each note rings on its fundamental, octave and twelfth (1:2:3), each of them a slightly
   split pair, so the tone moves; the shell answers the finger with a short steel tick; notes that share a partial wake each other; the
   centre note also moves the air inside. Decay times are set by ear and judgement, not measured. Nothing here is a recording. */
const PanSound=(()=>{
 const SR=44100,rnd=s=>()=>((s=Math.imul(s^s>>>15,s|1))^(s+=Math.imul(s^s>>>7,s|61)),((s^s>>>14)>>>0)/4294967296*2-1);
 // one decaying partial, added to b. rise: seconds until it is fully there. A struck note starts a hair sharp and settles.
 function mode(b,f,amp,t60,rise,ph){if(f>16000)return;const k=6.908/t60/SR,g=Math.exp(-k),r=1/(rise*SR);let a=amp,p=ph;const w=2*Math.PI*f/SR;for(let i=0;i<b.length;i++){const u=i*r<1?i*r:1;b[i]+=a*u*(2-u)*Math.sin(p);p+=w*(1+.0016*Math.exp(-i/2600));a*=g;if(a<1e-6)break;}}
 function render(f,i){const lo=Math.pow(f/146.83,-.28),T=10*lo,body=new Float32Array(SR*8),air=new Float32Array(SR*6),tick=new Float32Array(SR*.6|0),n=rnd(977+i*131);
  mode(body,f,.5,T,.005,.2);mode(body,f+.34+.05*i,.085,T*.9,.03,1.3);
  mode(air,f*2,.27,T*.66,.012,.7);mode(air,f*2+.8+.1*i,.1,T*.6,.05,2.1);
  mode(air,f*3.002,.12,T*.42,.009,1.1);mode(air,f*3.002-1.15,.045,T*.38,.05,.4);
  mode(air,f*4.03,.02,T*.2,.005,0);
  for(const[m,a,t]of[[5.12,.02,.42],[5.94,.016,.34],[6.83,.012,.26],[8.3,.008,.18],[9.9,.005,.13]])mode(tick,f*m*(1+n()*.012),a,t,.002,n()*3);
  for(const[s,a,t]of[[392,.02,.16],[611,.022,.13],[873,.018,.11],[1290,.014,.08],[1870,.01,.06],[2640,.006,.045]])mode(tick,s*(1+n()*.03),a,t,.0015,n()*3);
  // the soft pad of the finger: a few milliseconds of dull noise and a low push
  let y=0,z=0;for(let j=0;j<SR*.05;j++){y+=.2*(n()-y);z+=.2*(y-z);tick[j]+=z*.3*Math.exp(-j/330)*Math.min(1,j/50);}
  mode(tick,96,.075,.13,.004,0);if(!i)mode(body,73.4,.13,.75,.02,0);
  for(const b of[body,air])for(let j=0,e=SR*.4|0;j<e;j++)b[b.length-1-j]*=j/e;
  return{body,air,tick};}
 let ac,out,wet,notes=[],raw=[],bufs=[],live=[],zz=0;
 // the notes are worked out beside the page, so that nothing on the screen waits for them; here, one by one, only where that is not possible
 const SELF=typeof document!=='undefined'&&document.currentScript&&document.currentScript.src;
 function prepare(list){notes=list;const here=()=>{let i=0;(function next(){if(i<list.length){if(!raw[i])raw[i]=render(list[i],i);i++;setTimeout(next,90);}})();};
  try{const w=new Worker(SELF);w.onmessage=e=>{raw[e.data.i]=raw[e.data.i]||e.data.r;if(e.data.i===list.length-1)w.terminate();};w.onerror=()=>{w.terminate();here();};w.postMessage(list);}catch{here();}}
 // on an iPhone: music that starts by itself keeps to the silent switch and lets other sound go on; whoever plays, or asks for the music, wants to hear it
 let asked=false;function aloud(v){asked=asked||v;try{if(navigator.audioSession)navigator.audioSession.type=asked?'playback':'ambient';}catch{}}
 function open(){if(ac)return true;aloud(false);try{ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});}catch{return false;}
  const c=ac.createDynamicsCompressor();c.threshold.value=-20;c.ratio.value=6;c.attack.value=.004;c.release.value=.25;out=ac.createGain();out.gain.value=.5;out.connect(c).connect(ac.destination);
  // a small wooden room
  const L=ac.sampleRate*1.9|0,ir=ac.createBuffer(2,L,ac.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch),n=rnd(31+ch*77);let y=0;for(let i=0;i<L;i++){const t=i/ac.sampleRate,c=.5*Math.exp(-t*2.4)+.05;y+=c*(n()-y);d[i]=y*Math.exp(-t*3.6)*Math.min(1,t/.012);}}
  const v=ac.createConvolver();v.buffer=ir;wet=ac.createGain();wet.gain.value=.34;wet.connect(v).connect(out);return true;}
 const buf=i=>{if(bufs[i])return bufs[i];const r=raw[i]||(raw[i]=render(notes[i],i)),o={};for(const k in r){o[k]=ac.createBuffer(1,r[k].length,SR);o[k].copyToChannel(r[k],0);}return bufs[i]=o;};
 function layer(b,g,to,t){const s=ac.createBufferSource(),a=ac.createGain();s.buffer=b;a.gain.setValueAtTime(g,t);s.connect(a).connect(to);s.start(t);return[s,a.gain];}
 // press: sounds at once. The returned function is the finger leaving.
 function press(i,pan=0){if(!open())return()=>{};aloud(true);clearTimeout(zz);ac.resume();const t=ac.currentTime+.004,b=buf(i),v=.92+Math.random()*.16,bus=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=pan;bus.connect(p);p.connect(out);p.connect(wet);
  // the same note struck again: the finger stops what was still ringing
  live=live.filter(x=>x.end>t);for(const x of live)if(x.i===i)x.stop(.05);if(live.length>9)live[0].stop(.2);
  const loud=v*Math.pow(notes[i]/146.83,-.18);bus.gain.setValueAtTime(loud,t);
  const[s1]=layer(b.body,1,bus,t),[s2,ag]=layer(b.air,.78*(.85+Math.random()*.3),bus,t),[s3]=layer(b.tick,.8+Math.random()*.4,bus,t);
  // held: the octave and the twelfth open up over the first second
  ag.setTargetAtTime(1.45,t+.16,.5);
  // notes that share a partial with this one begin to sound by themselves, very softly
  const kin=[];notes.forEach((f,j)=>{if(j===i)return;let best=0,air=false;for(let m=1;m<4;m++)for(let n=1;n<4;n++)if(Math.abs(m*notes[i]/(n*f)-1)<.008&&1/(m*n)>best){best=1/(m*n);air=n>1;}if(best){const[s,g]=layer(buf(j)[air?'air':'body'],0,bus,t);g.setTargetAtTime(.13*best,t+.03,.22);kin.push(s);}});
  const all=[s1,s2,s3,...kin],me={i,end:t+8,stop(tc){const n=ac.currentTime;bus.gain.cancelScheduledValues(n);bus.gain.setTargetAtTime(0,n,tc);const e=n+tc*8;all.forEach(s=>{try{s.stop(e);}catch{}});me.end=Math.min(me.end,e);}};live.push(me);
  let done=false;return()=>{if(done)return;done=true;const n=ac.currentTime,held=n-t;if(me.end<=n)return;
   if(held<.22){ag.cancelScheduledValues(n);ag.setTargetAtTime(.45,n,.5);me.stop(1.15);} // a tap: light and brief
   else me.stop(Math.min(4.5,1.8+held*1.5));};}                                          // held: it goes on ringing after the finger leaves
 // the page is closed: what still rings fades, then the sound engine sleeps
 function hush(){if(!ac)return;for(const x of live)x.stop(.08);live=[];clearTimeout(zz);zz=setTimeout(()=>{if(typeof MUSIC==='undefined'||!MUSIC.on)ac.suspend();},900);}
 return{aloud,know(l){notes=l;},prepare,hush,press,render,SR,context:()=>open()?ac:null,wake(){clearTimeout(zz);if(ac&&ac.state!=='running'&&!document.hidden)ac.resume();}};
})();
if(typeof module!=='undefined')module.exports=PanSound;
if(typeof document==='undefined'&&typeof importScripts==='function')onmessage=m=>m.data.forEach((f,i)=>{const r=PanSound.render(f,i);postMessage({i,r},[r.body.buffer,r.air.buffer,r.tick.buffer]);});
