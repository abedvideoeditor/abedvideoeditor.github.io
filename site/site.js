/* Moving background, glass cursor and hover-to-play videos. You normally don't need to change this file. */
function startReel(tries){
  var v=document.querySelector('video[aria-label="Showreel"]');
  if(!v){if((tries||0)<40)setTimeout(function(){startReel((tries||0)+1);},100);return;}
  if(v.__reel||!('IntersectionObserver' in window))return; v.__reel=true;
  var hover=window.matchMedia('(hover: hover) and (pointer: fine)').matches,seen=false,onScreen=false,stopped=false,mx=-1,my=-1;
  function play(){if(window.__editing)return;var p=v.play();if(p&&p.catch)p.catch(function(){if(!onScreen)return;v.muted=true;v.play().catch(function(){});});}
  function check(){var r=v.getBoundingClientRect(),over=mx>=r.left&&mx<=r.right&&my>=r.top&&my<=r.bottom;
    if(!over)stopped=false;else if(onScreen&&v.paused&&!stopped)play();}
  new IntersectionObserver(function(es){
    onScreen=es[es.length-1].intersectionRatio>=0.2;
    if(!onScreen){v.pause();return;}
    if(!seen||!hover){seen=true;play();}else check();
  },{threshold:[0,0.2]}).observe(v);
  v.addEventListener('pause',function(){if(onScreen)stopped=true;});
  v.addEventListener('play',function(){stopped=false;});
  if(!hover)return;
  window.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;check();},{passive:true});
  window.addEventListener('scroll',check,{passive:true,capture:true});
}
function startHoverPlay(){
  if(window.__hoverPlay)return; window.__hoverPlay=true;
  if(!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
  function isCard(v){return !window.__editing&&v&&v.tagName==='VIDEO'&&v.getAttribute('aria-label')!=='Showreel';}
  document.addEventListener('mouseover',function(e){var v=e.target;if(!isCard(v)||v.contains(e.relatedTarget))return;
    v.__hover=true;var p=v.play();if(p&&p.catch)p.catch(function(){if(!v.__hover)return;v.muted=true;v.play().catch(function(){});});},true);
  document.addEventListener('mouseout',function(e){var v=e.target;if(!isCard(v)||v.contains(e.relatedTarget))return;
    v.__hover=false;v.pause();},true);
}
function startNet(cv){
  if(!cv||cv.__on)return; cv.__on=true;
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  var ctx=cv.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),W=0,H=0,P=[],mx=-9999,my=-9999,raf=0,t0=performance.now();
  var touch=window.matchMedia('(pointer: coarse)').matches;
  /* On phones the address bar hides while you scroll. Use the full screen height once, so the background never jumps. */
  function size(){W=window.innerWidth;if(touch){cv.style.height='100vh';H=Math.max(window.innerHeight,cv.offsetHeight);}else H=window.innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
    var n=Math.max(30,Math.min(90,Math.round(W*H/16000)));P=[];for(var i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35,r:1.2+Math.random()*1.8,ph:Math.random()*6.28});draw(0);}
  function col(x,a){var m=x/W;return 'rgba('+Math.round(194-100*m)+','+Math.round(26-8*m)+','+Math.round(134+67*m)+','+a+')';}
  function draw(dt){ctx.clearRect(0,0,W,H);var L=150,L2=L*L,t=(performance.now()-t0)/1000;
    for(var i=0;i<P.length;i++){var p=P[i];if(dt){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<-20)p.x=W+20;if(p.x>W+20)p.x=-20;if(p.y<-20)p.y=H+20;if(p.y>H+20)p.y=-20;
      var dx=mx-p.x,dy=my-p.y,d2=dx*dx+dy*dy;if(d2<40000){p.x+=dx*0.004*dt;p.y+=dy*0.004*dt;}}}
    ctx.lineWidth=1;
    for(var i=0;i<P.length;i++){var a=P[i];for(var j=i+1;j<P.length;j++){var b=P[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;if(d2<L2){var o=(1-d2/L2)*0.35;ctx.strokeStyle=col((a.x+b.x)/2,o);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        if(((i*7+j*13)%23)===0){var k=((t*0.35+i*0.13)%1);ctx.fillStyle=col(a.x,o*2.4);ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,1.8,0,6.283);ctx.fill();}}}
      var mdx=a.x-mx,mdy=a.y-my,md=mdx*mdx+mdy*mdy;if(md<32400){ctx.strokeStyle=col(a.x,(1-md/32400)*0.55);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(mx,my);ctx.stroke();}}
    for(var i=0;i<P.length;i++){var p=P[i],tw=0.6+0.4*Math.sin(t*1.6+p.ph);ctx.fillStyle=col(p.x,0.18*tw);ctx.beginPath();ctx.arc(p.x,p.y,p.r*4,0,6.283);ctx.fill();ctx.fillStyle=col(p.x,0.75);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();}}
  var last=performance.now();
  function frame(now){var dt=Math.min(3,(now-last)/16.7);last=now;draw(dt);raf=requestAnimationFrame(frame);}
  function run(){cancelAnimationFrame(raf);if(mq.matches){draw(0);}else{last=performance.now();raf=requestAnimationFrame(frame);}}
  window.addEventListener('resize',function(){if(touch&&window.innerWidth===W)return;size();});
  window.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;},{passive:true});
  document.addEventListener('mouseleave',function(){mx=my=-9999;});
  document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else run();});
  mq.addEventListener&&mq.addEventListener('change',run);
  size();run();
}
function startCursor(root){
  if(!root||root.__on)return; root.__on=true;
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)'),coarse=window.matchMedia('(pointer: coarse)');
  var ring=root.querySelector('[data-ring]'),dot=root.querySelector('[data-dot]'),glow=root.querySelector('[data-glow]');
  var mx=-200,my=-200,rx=-200,ry=-200,gx=-200,gy=-200,sc=1,ts=1,raf=0,running=false,shown=false;
  function show(v){shown=v;root.style.opacity=v?'1':'0';}
  function move(e){if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;if(!shown){rx=gx=mx;ry=gy=my;show(true);}
    var t=e.target&&e.target.closest?e.target.closest('a,button,.lift'):null;ts=t?(t.tagName==='A'||t.tagName==='BUTTON'?1.9:1.4):1;
    ring.style.borderColor=t?'rgba(194,26,134,0.7)':'rgba(255,255,255,0.9)';var bf=t?'none':'blur(1.5px) saturate(140%) brightness(1.05)';ring.style.backdropFilter=bf;ring.style.webkitBackdropFilter=bf;ring.style.background=t?'rgba(194,26,134,0.06)':'rgba(255,255,255,0.16)';dot.style.opacity=t?'0':'1';start();}
  function down(){ts*=0.8;start();}
  function frame(){var k=mq.matches?1:0.18;rx+=(mx-rx)*k;ry+=(my-ry)*k;gx+=(mx-gx)*(mq.matches?1:0.07);gy+=(my-gy)*(mq.matches?1:0.07);sc+=(ts-sc)*(mq.matches?1:0.2);
    ring.style.transform='translate('+(rx-22)+'px,'+(ry-22)+'px) scale('+sc+')';dot.style.transform='translate('+(mx-3)+'px,'+(my-3)+'px)';glow.style.transform='translate('+(gx-260)+'px,'+(gy-260)+'px)';
    if(Math.abs(mx-rx)+Math.abs(my-ry)+Math.abs(mx-gx)+Math.abs(my-gy)+Math.abs(ts-sc)>0.3){raf=requestAnimationFrame(frame);}else running=false;}
  function start(){if(!running){running=true;raf=requestAnimationFrame(frame);}}
  if(coarse.matches){root.style.display='none';return;}
  window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerdown',down,{passive:true});
  window.addEventListener('pointerup',function(e){move(e);},{passive:true});
  document.addEventListener('mouseleave',function(){show(false);});
}

/* Phones and tablets: the email button opens the mail app. Computers keep opening Gmail in the browser. */
function startMailApp(){
  if(!window.matchMedia('(hover: none) and (pointer: coarse)').matches)return;
  document.querySelectorAll('a[href^="https://mail.google.com/mail/"]').forEach(function(a){
    var to=new URL(a.href).searchParams.get('to');if(!to)return;
    a.href='mailto:'+to;a.removeAttribute('target');
  });
}

startNet(document.getElementById('net'));
startCursor(document.getElementById('cursor'));
startHoverPlay();
startReel();
startMailApp();
