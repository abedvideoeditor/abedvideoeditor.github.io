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
  function isCard(v){return !window.__editing&&!document.documentElement.classList.contains('phone')&&v&&v.tagName==='VIDEO'&&v.getAttribute('aria-label')!=='Showreel';}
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
    var t=e.target&&e.target.closest?e.target.closest('a,button,.lift'):null;ts=t?(t.classList.contains('clip')?0:t.tagName==='A'||t.tagName==='BUTTON'?1.9:1.4):1;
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

/* Phone: video covers open a full-screen player. Swipe up for the next video, like Reels. */
function startPhonePlayer(){
  if(location.protocol==='file:'||location.hash==='#edit'||!('IntersectionObserver' in window))return;
  var mq=window.matchMedia('(max-width: 640px)'),root=document.documentElement,box=null,back=null;
  var covers=[].slice.call(document.querySelectorAll('#site [data-item="video"] video'));
  function mode(){
    root.classList.toggle('phone',mq.matches);
    covers.forEach(function(v){
      var c=v.parentNode;
      if(mq.matches){v.pause();v.removeAttribute('controls');v.preload='none';c.setAttribute('role','button');c.tabIndex=0;c.setAttribute('aria-label','Play '+(v.getAttribute('aria-label')||'video'));}
      else{v.setAttribute('controls','');v.preload='metadata';c.removeAttribute('role');c.removeAttribute('tabindex');c.removeAttribute('aria-label');}
    });
    if(!mq.matches&&box)close();
  }
  function make(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function open(v){
    if(box)return;
    var row=v.closest('[data-item="video"]').parentNode,set=covers.filter(function(x){return row.contains(x);}),head=row.previousElementSibling;
    var name=head&&head.querySelector('h3,h4');name=name?name.textContent:'Videos';
    back=v.parentNode;
    document.querySelectorAll('#site video').forEach(function(x){x.pause();});
    box=make('div','player');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',name);
    var list=make('div','player-list'),top=make('div','player-top'),info=make('div'),title=make('div','player-name',name),count=make('div','player-count');
    var x=make('button','player-close'),sound=make('button','player-sound','Tap for sound');
    x.type=sound.type='button';x.setAttribute('aria-label','Close video');sound.hidden=true;
    x.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    var clips=set.map(function(s){
      var slide=make('div'),c=make('video');
      c.src=s.currentSrc||s.src;c.poster=s.poster;c.controls=true;c.loop=true;c.preload='none';c.playsInline=true;c.setAttribute('playsinline','');c.setAttribute('aria-label',s.getAttribute('aria-label')||'');
      slide.appendChild(c);list.appendChild(slide);return c;
    });
    var now=-1;
    function show(i){
      if(i===now)return;now=i;
      clips.forEach(function(c,k){if(k!==i)c.pause();});
      var h=set[i].closest('[data-item="video"]').querySelector('h4');
      title.textContent=h?h.textContent:name;
      count.textContent=(i+1)+' of '+set.length+(i<set.length-1?' · Swipe up for the next one':'');
      if(clips[i+1])clips[i+1].preload='metadata';
      var c=clips[i],p=c.play();
      if(p&&p.catch)p.catch(function(){if(now!==i||!box)return;c.muted=true;c.play().then(function(){sound.hidden=false;}).catch(function(){});});
    }
    sound.addEventListener('click',function(){sound.hidden=true;clips.forEach(function(c){c.muted=false;});if(clips[now].paused)clips[now].play();});
    x.addEventListener('click',function(){history.back();});
    info.appendChild(title);info.appendChild(count);top.appendChild(info);top.appendChild(x);
    box.appendChild(list);box.appendChild(top);box.appendChild(sound);document.body.appendChild(box);
    root.style.overflow='hidden';
    var start=set.indexOf(v);list.scrollTop=clips[start].parentNode.offsetTop;show(start);x.focus({preventScroll:true});
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&box)show(clips.indexOf(e.target.firstChild));});},{root:list,threshold:0.6});
    clips.forEach(function(c){io.observe(c.parentNode);});
    box.stop=function(){io.disconnect();clips.forEach(function(c){c.pause();c.removeAttribute('src');c.load();});};
    history.pushState({player:1},'');
  }
  function close(){
    if(!box)return;box.stop();box.remove();box=null;root.style.overflow='';
    if(back)back.focus({preventScroll:true});
  }
  window.addEventListener('popstate',close);
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&box){history.back();return;}
    if((e.key==='Enter'||e.key===' ')&&mq.matches&&!box&&e.target.matches&&e.target.matches('[data-item="video"]>div[role="button"]')){e.preventDefault();open(e.target.querySelector('video'));}
  });
  document.getElementById('site').addEventListener('click',function(e){
    if(!mq.matches)return;var c=e.target.closest('[data-item="video"]>div[role="button"]');if(c)open(c.querySelector('video'));
  });
  mq.addEventListener&&mq.addEventListener('change',mode);
  mode();
}
/* Phone: the bottom menu bar shows which part of the page you are in. */
function startTabs(){
  var tabs=[].slice.call(document.querySelectorAll('.tabbar a'));
  if(!tabs.length||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    var t=tabs.filter(function(a){return a.getAttribute('href')==='#'+e.target.id;})[0];if(!t)return;
    t.classList.toggle('on',e.isIntersecting);if(e.isIntersecting)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');
  });},{rootMargin:'-45% 0px -54% 0px'});
  tabs.forEach(function(a){var s=document.querySelector(a.getAttribute('href'));if(s)io.observe(s);});
}

/* "Contact me", "Hire me" and similar buttons open the WhatsApp and email choices. */
function startContact(){
  var pop=document.getElementById('contact-me');
  if(!pop||!pop.showModal)return;
  document.addEventListener('click',function(e){
    if(window.__editing||!e.target.closest)return;
    if(e.target.closest('a[data-contact]')){e.preventDefault();if(!pop.open)pop.showModal();return;}
    if(!pop.open)return;
    var r=pop.getBoundingClientRect(),outside=e.target===pop&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);
    if(outside||e.target.closest('#contact-me [data-close], #contact-me a'))pop.close();
  });
}

/* "Contact me" button: the playhead follows the mouse, then carries on from where the mouse left it */
function startClip(){
  document.querySelectorAll('.clip').forEach(function(b){
    var wave=b.querySelector('.clip-wave'),at=0;
    if(!wave)return;
    b.addEventListener('pointermove',function(e){
      if(e.pointerType==='touch')return;
      var r=wave.getBoundingClientRect();at=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
      b.style.setProperty('--at',at);b.classList.add('scrub');
    },{passive:true});
    b.addEventListener('pointerleave',function(){
      b.style.setProperty('--from',(-4.5*at)+'s');b.classList.remove('scrub');
    });
  });
}

startNet(document.getElementById('net'));
startCursor(document.getElementById('cursor'));
startHoverPlay();
startReel();
startMailApp();
startContact();
startClip();
startPhonePlayer();
startTabs();
