/* Moving background, glass cursor, hover-to-play videos and the video buttons. You normally don't need to change this file. */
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
  function card(t){
    var c=t&&t.closest?t.closest('video,.vbox'):null;if(c&&c.tagName==='VIDEO')c=c.parentNode;
    var v=c&&c.querySelector('video');return v&&v.getAttribute('aria-label')!=='Showreel'&&!v.closest('.player')?c:null;
  }
  function other(e){var c=card(e.target);return c&&c!==card(e.relatedTarget)&&!window.__editing&&!document.documentElement.classList.contains('phone')?c.querySelector('video'):null;}
  document.addEventListener('mouseover',function(e){var v=other(e);if(!v)return;
    v.__hover=true;var p=v.play();if(p&&p.catch)p.catch(function(){if(!v.__hover)return;v.muted=true;v.play().catch(function(){});});},true);
  document.addEventListener('mouseout',function(e){var v=other(e);if(!v||v.parentNode.classList.contains('vbig'))return;
    v.__hover=false;v.pause();},true);
}
/* Computers: our own buttons on every video: play, time, sound and full screen.
   The browser's own full screen button does nothing inside some apps, because the app blocks it.
   This one always fills the whole window, and the whole screen where that is allowed. */
function startVideoBars(){
  if(window.videoBars){window.videoBars(true);return;}
  if(!document.body.showPopover||!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
  var root=document.documentElement,big=null,whole=false,esc=false;
  var ICONS={
    play:'M8 5v14l11-7z',
    pause:'M6 19h4V5H6zm8-14v14h4V5z',
    sound:'M3 9v6h4l5 5V4L7 9zm13.500 3c0-1.770-1.020-3.290-2.500-4.030v8.050c1.480-.730 2.500-2.250 2.500-4.020zM14 3.230v2.060c2.890.860 5 3.540 5 6.710s-2.110 5.850-5 6.710v2.060c4.010-.910 7-4.490 7-8.770s-2.990-7.860-7-8.770z',
    quiet:'M3 9v6h4l5 5V4L7 9zM21.500 9.900 20.100 8.500 17.500 11.100 14.900 8.500 13.500 9.900 16.100 12.500 13.500 15.100 14.900 16.500 17.500 13.900 20.100 16.500 21.500 15.100 18.900 12.500z',
    full:'M7 14H5v5h5v-2H7zm-2-4h2V7h3V5H5zm12 7h-3v2h5v-5h-2zM14 5v2h3v3h2V5z',
    small:'M5 16h3v3h2v-5H5zm3-8H5v2h5V5H8zm6 11h2v-3h3v-2h-5zm2-11V5h-2v5h5V8z',
    close:'M19 6.410 17.590 5 12 10.590 6.410 5 5 6.410 10.590 12 5 17.590 6.410 19 12 13.410 17.590 19 19 17.590 13.410 12z'
  };
  function make(tag,cls){var e=document.createElement(tag);e.className=cls;return e;}
  function face(b,icon,label){
    if(b.__icon===icon)return;b.__icon=icon;
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ICONS[icon]+'"></path></svg>';
    b.title=label;b.setAttribute('aria-label',label);
  }
  function button(cls,icon,label){var b=make('button',cls);b.type='button';face(b,icon,label);return b;}
  function clock(s){s=Math.floor(s||0);return Math.floor(s/60)+':'+('0'+s%60).slice(-2);}

  function add(v){
    var box=v.parentNode,off=new AbortController(),on={signal:off.signal},idle=0;
    var bar=make('div','vbar'),row=make('div','vrow'),time=make('span','vtime'),line=make('input','vline');
    var play=button('vplay','play','Play'),sound=button('vsound','sound','Sound off'),full=button('vfull','full','Full screen'),x=button('vclose','close','Close full screen');
    line.type='range';line.min=0;line.max=1000;line.step=1;line.value=0;line.setAttribute('aria-label','Position in the video');
    [play,time,sound,full].forEach(function(e){row.appendChild(e);});bar.appendChild(row);bar.appendChild(line);
    v.controls=false;box.classList.add('vbox');box.appendChild(bar);box.appendChild(x);
    function skip(){return window.__editing||root.classList.contains('phone');}
    function draw(){
      var part=v.duration?v.currentTime/v.duration:0;
      line.value=part*1000;line.style.setProperty('--done',part*100+'%');
      time.textContent=clock(v.currentTime)+' / '+clock(v.duration);
    }
    function run(){draw();if(!v.paused&&!off.signal.aborted)requestAnimationFrame(run);}
    function state(){
      box.classList.toggle('vplaying',!v.paused);wake();
      if(v.paused)face(play,'play','Play');else{face(play,'pause','Pause');run();}
      if(v.muted)face(sound,'quiet','Sound on');else face(sound,'sound','Sound off');
    }
    /* the buttons hide when the mouse rests on a playing video */
    function wake(){box.classList.remove('vidle');clearTimeout(idle);if(!v.paused)idle=setTimeout(function(){box.classList.add('vidle');},2600);}
    function toggle(){if(skip())return;if(v.paused)v.play().catch(function(){});else v.pause();}
    function fit(){
      var s=getComputedStyle(v),p=box===big?'0px':getComputedStyle(box).paddingBottom;
      bar.style.setProperty('--in',p);bar.style.setProperty('--round',s.borderBottomLeftRadius);
    }
    ['play','pause','volumechange'].forEach(function(n){v.addEventListener(n,state,on);});
    ['loadedmetadata','seeked','emptied'].forEach(function(n){v.addEventListener(n,draw,on);});
    v.addEventListener('click',toggle,on);
    v.addEventListener('dblclick',function(){if(!skip())swap(box);},on);
    play.addEventListener('click',toggle);
    sound.addEventListener('click',function(){v.muted=!v.muted;});
    full.addEventListener('click',function(){swap(box);});
    x.addEventListener('click',close);
    line.addEventListener('input',function(){if(v.duration){v.currentTime=line.value/1000*v.duration;draw();}});
    box.addEventListener('pointermove',wake,on);
    window.addEventListener('resize',fit,on);
    v.__bar={off:function(){off.abort();clearTimeout(idle);bar.remove();x.remove();box.classList.remove('vbox','vplaying','vidle');v.controls=true;v.__bar=null;},fit:fit,full:full};
    fit();draw();state();
  }

  function swap(box){if(big===box)close();else open(box);}
  function open(box){
    if(big)close();
    var card=box.parentNode,v=box.querySelector('video');
    card.style.minHeight=getComputedStyle(card).height;   /* keeps the page still behind the video */
    big=box;box.classList.add('vbig');box.setAttribute('popover','manual');box.showPopover();
    root.style.overflow='hidden';v.__bar.fit();face(v.__bar.full,'small','Exit full screen');
    if(document.fullscreenEnabled&&!document.fullscreenElement){var p=root.requestFullscreen();if(p&&p.catch)p.catch(function(){});}
  }
  function close(){
    if(!big)return;
    var box=big,v=box.querySelector('video');big=null;
    box.hidePopover();box.removeAttribute('popover');box.classList.remove('vbig');box.parentNode.style.minHeight='';root.style.overflow='';
    v.__bar.fit();face(v.__bar.full,'full','Full screen');
    if(document.fullscreenElement===root)document.exitFullscreen().catch(function(){});
    whole=false;
  }
  document.addEventListener('fullscreenchange',function(){
    if(document.fullscreenElement===root){
      if(!big){document.exitFullscreen().catch(function(){});return;}
      whole=true;big.hidePopover();big.showPopover();     /* back on top of the page */
    }else if(whole)close();
  });
  /* Esc closes only the video, not the window or the view around the page */
  ['keydown','keyup'].forEach(function(n){window.addEventListener(n,function(e){
    if(e.key!=='Escape'||(!big&&!esc))return;
    e.preventDefault();e.stopImmediatePropagation();esc=n==='keydown';if(esc)close();
  },true);});

  document.addEventListener('mouseover',function(e){if(e.target.tagName==='VIDEO'&&!e.target.__bar&&!window.__editing)window.videoBars(true);});

  window.videoBars=function(show){
    if(!show)close();
    document.querySelectorAll('video').forEach(function(v){if(v.closest('.player'))return;if(show&&!v.__bar)add(v);if(!show&&v.__bar)v.__bar.off();});
  };
  (function again(left){window.videoBars(!window.__editing);if(left)setTimeout(function(){if(!window.__editing)again(left-1);},250);})(12);
}
/* Moving 3D boxes in the background. They float up slowly, turn, follow the scroll and lean away from the mouse.
   To change them: COLORS holds the colours, build() holds how many boxes there are, how big they are and where they float. */
function startBoxes(cv){
  if(!cv||cv.__on)return; cv.__on=true;
  var gl=cv.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl){cv.style.display='none';return;}
  var still=window.matchMedia('(prefers-reduced-motion: reduce)'),touch=window.matchMedia('(pointer: coarse)').matches;
  var W=0,H=0,boxes=[],raf=0,last=0,time=0,count=0,at={};
  var mx=-9999,my=-9999,leanX=0,leanY=0,scroll=0,room=0;
  /* [lit side, shaded side, edge glow] of each box colour, red green blue from 0 to 1 */
  var COLORS=[
    [[1,1,1],[.62,.53,.90],[1,.86,.96]],
    [[1,.80,.92],[.76,.10,.52],[1,.90,.95]],
    [[.80,.72,1],[.40,.17,.82],[.95,.80,1]]
  ];
  var VERTEX='attribute vec3 p,n;uniform mat3 turn;uniform vec4 box;uniform vec2 page;uniform float far;varying vec3 N,P;'+
    'void main(){vec3 q=turn*p*box.z;float k=box.w/(box.w-q.z);vec2 s=(box.xy+q.xy*k)/page*2.-1.;N=turn*n;P=p;gl_Position=vec4(s.x,-s.y,far-q.z/9000.,1.);}';
  var PIXEL='precision mediump float;varying vec3 N,P;uniform vec3 lit,shade,glow;uniform float see;'+
    'void main(){vec3 n=normalize(N),l=vec3(-.42,-.74,.52);float d=dot(n,l)*.5+.5;'+
    'vec3 c=mix(shade,lit,smoothstep(.12,.98,d+P.x*.05-P.y*.07));'+
    'c=mix(c,glow,pow(1.-abs(n.z),3.)*.45);c+=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),26.)*.4;'+
    'gl_FragColor=vec4(min(c,1.)*see,see);}';
  function part(x){return x-Math.floor(x);}
  /* one box with rounded edges, made of small triangles */
  function shape(){
    var R=.2,line=[],out=[],i,j;
    for(i=0;i<=5;i++)line.push(-1+R*(1-Math.cos(i/5*Math.PI/2)));
    for(i=5;i>=0;i--)line.push(-line[i]);
    [[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]].forEach(function(n){
      var a=n[0]?[0,1,0]:[1,0,0],b=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];
      function dot(u,v){
        var p=[0,1,2].map(function(k){return n[k]+a[k]*u+b[k]*v;}),c=p.map(function(x){return Math.max(R-1,Math.min(1-R,x));});
        var d=p.map(function(x,k){return x-c[k];}),m=Math.hypot(d[0],d[1],d[2]);d=d.map(function(x){return x/m;});
        out.push(c[0]+d[0]*R,c[1]+d[1]*R,c[2]+d[2]*R,d[0],d[1],d[2]);
      }
      for(i=0;i<11;i++)for(j=0;j<11;j++){var u=line[i],U=line[i+1],v=line[j],V=line[j+1];dot(u,v);dot(U,v);dot(U,V);dot(u,v);dot(U,V);dot(u,V);}
    });
    return new Float32Array(out);
  }
  function setup(){
    var g=gl.createProgram();
    [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,PIXEL]].forEach(function(s){var o=gl.createShader(s[0]);gl.shaderSource(o,s[1]);gl.compileShader(o);gl.attachShader(g,o);});
    gl.linkProgram(g);gl.useProgram(g);
    var dots=shape();count=dots.length/6;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,dots,gl.STATIC_DRAW);
    ['p','n'].forEach(function(name,i){var k=gl.getAttribLocation(g,name);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,24,i*12);});
    ['turn','box','page','far','lit','shade','glow','see'].forEach(function(name){at[name]=gl.getUniformLocation(g,name);});
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  }
  function build(){
    var wide=W>1100,big=wide?1:W>640?.8:.58,edge=wide?Math.max(60,(W-1160)/2):W>640?40:20;
    room=180*big;boxes=[];
    var rows=Math.max(2,Math.min(16,Math.round((H+room*2)/(wide?300:W>640?380:480))));
    function add(x,y,far,size,color){var i=boxes.length;
      boxes.push({x:x,y:y,far:far,size:size,color:COLORS[color%3],rx:.5+i*1.3,ry:.6+i*2.1,sx:(.14+.12*part(i*.77))*(i%2?1:-1),sy:.18+.16*part(i*.33),up:8+12*(1-far),boost:0});}
    /* how far a big box is from the side of the screen: next to the text, not under it */
    function side(size,k){return edge-size*.45-Math.max(0,edge-size*1.1)*.7*part(k);}
    for(var i=0;i<rows;i++){
      var a=big*(104+44*part(i*.47)),b=big*(104+44*part(i*.29+.5));
      add(side(a,i*.62),(i+.12)/rows,.16,a,i);
      add(W-side(b,i*.38+.5),(i+.58)/rows,.26,b,i+2);
      /* small far boxes can be anywhere */
      add(W*(.16+.68*part(i*.618+.55)),(i+.34)/rows,.78+.14*part(i*.37),big*(34+18*part(i*.53)),i+1);
    }
    boxes.sort(function(a,b){return b.far-a.far;});
  }
  function size(){
    W=window.innerWidth;
    /* On phones the address bar hides while you scroll. Use the full screen height once, so the background never jumps. */
    if(touch){cv.style.height='100vh';H=Math.max(window.innerHeight,cv.offsetHeight);}else H=window.innerHeight;
    var sharp=Math.min(window.devicePixelRatio||1,2,4096/Math.max(W,H));
    cv.width=W*sharp;cv.height=H*sharp;cv.style.width=W+'px';cv.style.height=H+'px';gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    build();draw(0);
  }
  function draw(dt){
    var top=-cv.parentNode.getBoundingClientRect().top,inside=mx>-999;time+=dt;
    scroll=dt?scroll+(top-scroll)*Math.min(1,dt*7):top;
    leanX+=((inside?mx/W-.5:0)-leanX)*Math.min(1,dt*4);leanY+=((inside?my/H-.5:0)-leanY)*Math.min(1,dt*4);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(at.page,W,H);
    boxes.forEach(function(b){
      var near=1-b.far,span=H+room*2;
      var x=b.x+Math.sin(time*.22+b.rx)*14*near-leanX*56*near;
      var y=part(b.y-(time*b.up+scroll*(.05+.2*near))/span)*span-room-leanY*40*near;
      b.boost+=((Math.hypot(mx-x,my-y)<b.size*1.2?1:0)-b.boost)*Math.min(1,dt*3);
      b.rx+=b.sx*dt*(1+5*b.boost);b.ry+=b.sy*dt*(1+5*b.boost);
      if(y<-room||y>H+room)return;
      var cx=Math.cos(b.rx),sx=Math.sin(b.rx),cy=Math.cos(b.ry),sy=Math.sin(b.ry);
      gl.uniformMatrix3fv(at.turn,false,[cy,sy*sx,-sy*cx,0,cx,sx,sy,-cy*sx,cy*cx]);
      gl.uniform4f(at.box,x,y,b.size/2,b.size*3.4);gl.uniform1f(at.far,b.far*.8);
      gl.uniform3fv(at.lit,b.color[0]);gl.uniform3fv(at.shade,b.color[1]);gl.uniform3fv(at.glow,b.color[2]);
      gl.uniform1f(at.see,(1-b.far*.72)*(W>640?.94:.72));gl.drawArrays(gl.TRIANGLES,0,count);
    });
  }
  function frame(now){draw(Math.min(.05,(now-last)/1000));last=now;raf=requestAnimationFrame(frame);}
  function run(){cancelAnimationFrame(raf);if(still.matches)draw(0);else{last=performance.now();raf=requestAnimationFrame(frame);}}
  window.addEventListener('resize',function(){if(touch&&window.innerWidth===W)return;size();});
  if(still.matches)window.addEventListener('scroll',function(){if(still.matches)draw(0);},{passive:true});
  window.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;},{passive:true});
  document.addEventListener('mouseleave',function(){mx=my=-9999;});
  document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else run();});
  still.addEventListener&&still.addEventListener('change',run);
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();cancelAnimationFrame(raf);});
  cv.addEventListener('webglcontextrestored',function(){setup();size();run();});
  setup();size();run();
}
function startCursor(root){
  if(!root||root.__on)return; root.__on=true;
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)'),coarse=window.matchMedia('(pointer: coarse)');
  var ring=root.querySelector('[data-ring]'),glow=root.querySelector('[data-glow]');
  var mx=-200,my=-200,rx=-200,ry=-200,gx=-200,gy=-200,sc=1,ts=1,raf=0,running=false,shown=false;
  function show(v){shown=v;root.style.opacity=v?'1':'0';}
  function move(e){if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;if(!shown){rx=gx=mx;ry=gy=my;show(true);}
    var t=e.target&&e.target.closest?e.target.closest('a,button,.lift'):null;ts=t?(t.tagName==='A'||t.tagName==='BUTTON'?1.6:1.25):1;
    ring.style.borderColor=t?'rgba(194,26,134,0.7)':'rgba(255,255,255,0.9)';var bf=t?'none':'blur(1.5px) saturate(140%) brightness(1.05)';ring.style.backdropFilter=bf;ring.style.webkitBackdropFilter=bf;ring.style.background=t?'rgba(194,26,134,0.06)':'rgba(255,255,255,0.16)';start();}
  function down(){ts*=0.8;start();}
  function frame(){var k=mq.matches?1:0.18;rx+=(mx-rx)*k;ry+=(my-ry)*k;gx+=(mx-gx)*(mq.matches?1:0.07);gy+=(my-gy)*(mq.matches?1:0.07);sc+=(ts-sc)*(mq.matches?1:0.2);
    ring.style.transform='translate('+(rx-15)+'px,'+(ry-15)+'px) scale('+sc+')';glow.style.transform='translate('+(gx-260)+'px,'+(gy-260)+'px)';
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
      else{if(!window.videoBars)v.setAttribute('controls','');v.preload='metadata';c.removeAttribute('role');c.removeAttribute('tabindex');c.removeAttribute('aria-label');}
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

startBoxes(document.getElementById('boxes'));
startCursor(document.getElementById('cursor'));
startHoverPlay();
startVideoBars();
startReel();
startMailApp();
startContact();
startPhonePlayer();
startTabs();
