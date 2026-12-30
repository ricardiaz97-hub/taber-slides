/* ===== Taber Screens · motor de salida =====
   Lo usan la ventana del proyector (?pantalla), la de OBS (?obs) y la vista previa de la consola.
   No depende del editor: recibe un "estado" y lo dibuja. */
(function(){
'use strict';
var E=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var R=function(s){return E(s).replace(/\*([^*\n]+)\*/g,'<span class="glow">$1</span>').replace(/\n/g,'<br>')};

var LEVELS=['Suave','Medio suave','Medio','Medio intenso','Intenso','Clímax'];
var BGS=[
  {id:'resplandor',name:'Resplandor',desc:'Luz cálida que respira'},
  {id:'estrellas',name:'Estrellas',desc:'Cielo de Vidrio estelar'},
  {id:'rayos',name:'Rayos de luz',desc:'Rayos que bajan de arriba'},
  {id:'brasas',name:'Brasas',desc:'Chispas que suben'},
  {id:'tormenta',name:'Tormenta y cruz',desc:'Nubes, lluvia y relámpagos'},
  {id:'liso',name:'Liso',desc:'Color quieto, casi no gasta'},
  {id:'media',name:'Imagen o video',desc:'Un archivo tuyo'}
];

/* ---------- Fondos animados (canvas pequeño escalado: poco trabajo para computadoras lentas) ---------- */
/* Colores de los fondos según el lenguaje de diseño */
var PAL={
  vidrio:{a:'255,122,26',b:'255,196,107',d:'138,43,14',c:'26,47,90',base:'#070a14',dark:'#05060c',top:'#2a1408',mid:'#0d0807',bot:'#050405',emb:'#1d0a04',cl1:'40,52,80',cl2:'22,28,48',st:'255,235,215'},
  resplandor:{a:'255,190,130',b:'255,226,185',d:'62,107,255',c:'30,52,150',base:'#050a22',dark:'#040818',top:'#16234f',mid:'#080d26',bot:'#03050f',emb:'#0c1636',cl1:'50,66,120',cl2:'24,32,70',st:'220,230,255'},
  permanecemos:{a:'255,214,10',b:'94,220,148',d:'14,154,82',c:'6,60,34',base:'#030B07',dark:'#020805',top:'#0b2a18',mid:'#05140c',bot:'#020604',emb:'#06200f',cl1:'20,60,40',cl2:'8,30,18',st:'230,255,236'},
  firmes:{a:'24,102,176',b:'143,181,221',d:'24,102,176',c:'16,60,104',base:'#1866B0',dark:'#0F4F8C',top:'#1F72C2',mid:'#1866B0',bot:'#0D3B66',emb:'#14497D',cl1:'40,95,150',cl2:'14,52,92',st:'225,236,246'}
};
function BG(canvas,o){
  o=o||{};
  var K=PAL.vidrio,x=canvas.getContext('2d',{alpha:false}),W=960,H=540,raf=0,last=0,t=0,id='resplandor',L=.4,lite=false,run=false,P=[],flash=0,bolt=null,nextBolt=2;
  /* Rendimiento: solo se dibuja cuando se ve (no tapado por Negro, anuncios o un video, ni fuera de la vista),
     «Liso» se dibuja una sola vez, y los fondos que son pura luz difusa (Resplandor, Liso) usan un canvas
     más chico: se ven igual y cuestan la cuarta parte. Si la compu va sobrada, se anima más fluido (hasta 60 cuadros). */
  var covered=false,visible=true,dirty=true,cost=8,coverT=0;
  function rnd(a,b){return a+Math.random()*(b-a)}
  function soft(){return id==='resplandor'||id==='liso'}
  function size(){W=o.preview?(soft()?320:480):lite?(soft()?400:640):(soft()?560:960);H=Math.round(W*9/16);canvas.width=W;canvas.height=H;seed();dirty=true}
  function want(){return run&&!covered&&visible&&id!=='media'&&id!=='none'}
  function sync(){if(want()){if(!raf){last=0;raf=requestAnimationFrame(frame)}}else if(raf){cancelAnimationFrame(raf);raf=0}}
  function seed(){
    P=[];var i,n;
    if(id==='estrellas'){for(i=0;i<520;i++)P.push({x:Math.random()*W,y:Math.random()*H,z:rnd(.2,1),p:Math.random()*6.28})}
    else if(id==='brasas'){for(i=0;i<320;i++)P.push({x:Math.random()*W,y:Math.random()*H,s:rnd(.6,2.6),v:rnd(.4,1),w:Math.random()*6.28,c:Math.random()<.35})}
    else if(id==='tormenta'){for(i=0;i<460;i++)P.push({x:Math.random()*W,y:Math.random()*H,v:rnd(.7,1.3)})}
    else if(id==='rayos'){for(i=0;i<90;i++)P.push({x:Math.random()*W,y:Math.random()*H,s:rnd(.5,1.8),v:rnd(.2,1)})}
    n=0;return n;
  }
  function blob(cx,cy,r,col,a){var g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2)}
  var DRAW={
    liso:function(){var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,K.top);g.addColorStop(1,K.bot);x.fillStyle=g;x.fillRect(0,0,W,H);blob(W*.5,H*1.05,W*.7,K.a,.12+.22*L)},
    resplandor:function(){
      var s=.12+.55*L,k=t*s;
      x.fillStyle=K.base;x.fillRect(0,0,W,H);
      x.globalCompositeOperation='lighter';
      blob(W*(.5+.32*Math.sin(k*.7)),H*(.55+.25*Math.cos(k*.5)),W*(.55+.08*Math.sin(k)),K.a,.18+.32*L);
      blob(W*(.3+.25*Math.cos(k*.43)),H*(.35+.2*Math.sin(k*.61)),W*.45,K.b,.10+.25*L);
      blob(W*(.75+.2*Math.sin(k*.37+1)),H*(.7+.2*Math.cos(k*.29)),W*.5,K.d,.25+.2*L);
      blob(W*(.15+.1*Math.sin(k*.21)),H*(.85),W*.5,K.c,.5);
      if(L>.75){var pu=.5+.5*Math.sin(t*(2+2*L));blob(W*.5,H*.5,W*.6,K.b,.05+.12*pu*(L-.7)/.3)}
      x.globalCompositeOperation='source-over';
    },
    estrellas:function(){
      x.fillStyle=K.dark;x.fillRect(0,0,W,H);
      blob(W*.86,0,W*.5,K.a,.16+.2*L);blob(0,H*.75,W*.45,K.a,.06+.1*L);
      var n=Math.round(140+380*L),sp=4+40*L,i,p,a;x.fillStyle='rgb('+K.st+')';
      for(i=0;i<n&&i<P.length;i++){p=P[i];p.x-=sp*p.z*dt;p.y-=sp*.25*p.z*dt;if(p.x<0)p.x+=W;if(p.y<0)p.y+=H;
        a=(.35+.65*p.z)*(.6+.4*Math.sin(t*2+p.p));x.globalAlpha=a;x.fillRect(p.x,p.y,p.z*1.8,p.z*1.8)}
      x.globalAlpha=1;
      x.save();x.translate(W*.5,H*.5);x.rotate(t*(.03+.15*L));x.strokeStyle='rgba('+K.a+','+(.12+.3*L)+')';x.lineWidth=1.5;
      x.beginPath();x.arc(0,0,H*.42,0,Math.PI*1.4);x.stroke();x.setLineDash([3,9]);x.beginPath();x.arc(0,0,H*.47,0,Math.PI*2);x.stroke();x.setLineDash([]);x.restore();
    },
    rayos:function(){
      var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,K.top);g.addColorStop(.5,K.mid);g.addColorStop(1,K.bot);x.fillStyle=g;x.fillRect(0,0,W,H);
      x.globalCompositeOperation='lighter';
      var n=Math.round(6+8*L),i,a,sw,ox=W*.5+W*.08*Math.sin(t*.1),oy=-H*.25;
      for(i=0;i<n;i++){a=Math.PI/2+(i-(n-1)/2)*(.11)+.06*Math.sin(t*(.15+.3*L)+i*1.7);sw=.025+.02*Math.sin(t*.5+i);
        var gr=x.createLinearGradient(ox,oy,ox+Math.cos(a)*H*1.6,oy+Math.sin(a)*H*1.6);var al=(.05+.11*L)*(.6+.4*Math.sin(t*(.4+L)+i*2.1));
        gr.addColorStop(0,'rgba('+K.b+','+al.toFixed(3)+')');gr.addColorStop(1,'rgba(255,140,60,0)');x.fillStyle=gr;
        x.beginPath();x.moveTo(ox,oy);x.lineTo(ox+Math.cos(a-sw)*H*1.7,oy+Math.sin(a-sw)*H*1.7);x.lineTo(ox+Math.cos(a+sw)*H*1.7,oy+Math.sin(a+sw)*H*1.7);x.closePath();x.fill()}
      blob(ox,0,W*.35,K.b,.2+.25*L);
      var m=Math.round(20+70*L),p;x.fillStyle='rgb('+K.b+')';for(i=0;i<m&&i<P.length;i++){p=P[i];p.y+=(6+20*L)*p.v*dt;p.x+=Math.sin(t+i)*.1;if(p.y>H)p.y=0;x.globalAlpha=.15+.25*p.v;x.fillRect(p.x,p.y,p.s,p.s)}x.globalAlpha=1;
      x.globalCompositeOperation='source-over';
    },
    brasas:function(){
      var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,K.dark);g.addColorStop(1,K.emb);x.fillStyle=g;x.fillRect(0,0,W,H);
      blob(W*.5,H*1.1,W*.75,K.a,.25+.3*L+(L>.8?.08*Math.sin(t*4):0));
      x.globalCompositeOperation='lighter';
      var n=Math.round(50+270*L),sp=18+110*L,i,p,f,pass;
      for(i=0;i<n&&i<P.length;i++){p=P[i];p.y-=sp*p.v*dt;p.x+=Math.sin(t*1.3+p.w)*(.3+.6*L);if(p.y<-5){p.y=H+5;p.x=Math.random()*W}}
      for(pass=0;pass<2;pass++){x.fillStyle='rgb('+(pass?K.b:K.a)+')';
        for(i=0;i<n&&i<P.length;i++){p=P[i];if(!!p.c!==!!pass)continue;
          f=(.4+.6*Math.abs(Math.sin(t*3+p.w)))*(p.y/H);if(f<=0)continue;x.globalAlpha=Math.min(1,f);x.beginPath();x.arc(p.x,p.y,p.s,0,6.283);x.fill()}}
      x.globalAlpha=1;x.globalCompositeOperation='source-over';
    },
    tormenta:function(){
      var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,K.top);g.addColorStop(1,K.bot);x.fillStyle=g;x.fillRect(0,0,W,H);
      var i,c;for(i=0;i<7;i++){c=((t*(4+14*L)*(.5+i*.12)+i*180)%(W+400))-200;blob(c,H*(.08+.05*(i%3)),W*.32,i%2?K.cl1:K.cl2,.7)}
      nextBolt-=dt;if(nextBolt<=0&&L>.15){flash=1;bolt=mkBolt();nextBolt=rnd(1.2,3)+(1-L)*9}
      if(flash>0){x.fillStyle='rgba(200,215,255,'+(.35*flash).toFixed(3)+')';x.fillRect(0,0,W,H);
        if(bolt&&flash>.55){x.strokeStyle='rgba(235,240,255,'+flash.toFixed(2)+')';x.lineWidth=2;x.beginPath();bolt.forEach(function(q,j){if(j)x.lineTo(q[0],q[1]);else x.moveTo(q[0],q[1])});x.stroke()}
        flash-=dt*2.4}
      var n=Math.round(40+420*L);x.strokeStyle='rgba(170,190,230,.28)';x.lineWidth=1;x.beginPath();
      for(i=0;i<n&&i<P.length;i++){c=P[i];c.y+=(260+520*L)*c.v*dt;c.x-=60*dt;if(c.y>H){c.y=-10;c.x=Math.random()*(W+100)}if(c.x<0)c.x+=W;x.moveTo(c.x,c.y);x.lineTo(c.x-4,c.y+12)}
      x.stroke();
      /* Cruz con luz de borde cuando hay relámpago */
      var cw=W*.028,ch=H*.62,cx=W*.5,top=H*.36,arm=W*.13;
      blob(cx,top+ch*.25,W*.3,K.a,.10+.18*L);
      x.fillStyle='#020306';x.fillRect(cx-cw/2,top,cw,ch);x.fillRect(cx-arm/2,top+ch*.2,arm,cw);
      if(flash>0){x.strokeStyle='rgba(220,230,255,'+(.8*flash).toFixed(2)+')';x.lineWidth=1.5;x.strokeRect(cx-cw/2,top,cw,ch);x.strokeRect(cx-arm/2,top+ch*.2,arm,cw)}
      x.fillStyle='#020306';x.beginPath();x.moveTo(0,H);x.lineTo(0,H*.9);x.quadraticCurveTo(W*.5,H*.82,W,H*.9);x.lineTo(W,H);x.fill();
    }
  };
  function mkBolt(){var b=[],px=rnd(W*.1,W*.9),py=0;while(py<H*.55){b.push([px,py]);px+=rnd(-30,30);py+=rnd(15,40)}return b}
  var dt=0;
  function frame(now){
    raf=requestAnimationFrame(frame);
    /* Liso no se mueve: solo se vuelve a dibujar si cambia algo */
    if(id==='liso'&&!dirty)return;
    var fps=o.preview||lite?20:cost<5?60:36,min=1000/fps;if(now-last<min-1)return;
    dt=Math.min(.1,(now-last)/1000||.03);last=now;t+=dt;
    var t0=performance.now();
    (DRAW[id]||DRAW.liso)();dirty=false;
    cost=cost*.9+(performance.now()-t0)*.1;
  }
  size();
  /* Fuera de la vista (p. ej. la vista previa mientras se editan anuncios o redes): no se anima */
  if(window.IntersectionObserver)try{new IntersectionObserver(function(en){visible=en[en.length-1].isIntersecting;sync()}).observe(canvas)}catch(e){}
  return {
    pal:function(t){var k=PAL[t]||PAL.vidrio;if(k!==K){K=k;dirty=true}},
    set:function(newId,level,isLite){
      level=Math.max(1,Math.min(6,level||3));var nl=(level-1)/5,ch=newId!==id||!!isLite!==lite;
      if(nl!==L)dirty=true;
      L=nl;if(ch){id=newId;lite=!!isLite;size()}
      if(id==='media'||id==='none'){this.stop()}else this.start();
    },
    /* Tapado (Negro, anuncios, imagen o video a pantalla completa): se para cuando terminó el fundido */
    cover:function(on){
      clearTimeout(coverT);
      if(!on){covered=false;sync();return}
      if(covered)return;
      coverT=setTimeout(function(){covered=true;sync()},900);
    },
    start:function(){run=true;sync()},
    stop:function(){run=false;sync()}
  };
}

/* ---------- Salida ---------- */
/* Busca el tamaño de letra más grande que cabe. Da el mismo resultado que bajar de 7 % en 7 %,
   pero con búsqueda binaria: unas 4 mediciones en vez de hasta 12, así la letra entra sin trabarse. */
function fitText(el,box,start,min){
  var sz=[start],s=start,guard=0;
  while(guard++<40&&s>min){s=Math.floor(s*.93);sz.push(s)}
  box.classList.add('fitting');
  var over=function(i){el.style.fontSize=sz[i]+'px';return box.scrollHeight>box.clientHeight+2||box.scrollWidth>box.clientWidth+2};
  var lo=0,hi=sz.length-1;
  if(over(0)){
    if(!over(hi)){lo=1;while(lo<hi){var m=(lo+hi)>>1;if(over(m))lo=m+1;else hi=m}}
    el.style.fontSize=sz[hi]+'px';
  }
  box.classList.remove('fitting');
}
function cardHTML(tx,obs){
  var k=tx.kind,h='';
  if(k==='letra'){
    h='<div class="ts-lines">'+(tx.lines||[]).map(function(l,i){return '<span class="ln" style="--i:'+i+'">'+R(l)+'</span>'}).join('')+'</div>';
  }else if(k==='verso'){
    h='<div class="ts-vbox"><div class="ts-ref">'+E(tx.ref)+(tx.ver?'<i>'+E(tx.ver)+'</i>':'')+'</div><div class="ts-vt">'+R(tx.text)+'</div></div>';
  }else if(k==='titulo'){
    h='<div class="ts-tbox">'+(tx.eyebrow?'<div class="ts-eye">'+E(tx.eyebrow)+'</div>':'')+'<div class="ts-tt">'+R(tx.title)+'</div>'+(tx.sub?'<div class="ts-ts">'+R(tx.sub)+'</div>':'')+'</div>';
  }else if(k==='punto'){
    h='<div class="ts-pbox">'+(tx.n?'<div class="ts-pn">'+E(tx.n)+'</div>':'')+'<div class="ts-pt">'+R(tx.text)+'</div></div>';
  }else if(k==='texto'){
    h='<div class="ts-xbox"><div class="ts-xt">'+R(tx.text)+'</div></div>';
  }else if(k==='imagen'){
    h=obs?'':'<div class="ts-ibox"><img src="'+E(tx.src)+'" alt=""></div>';
  }
  return h;
}
var START={letra:[110,62],verso:[66,40],titulo:[128,64],punto:[84,50],texto:[78,46]};
var STARTOBS={letra:[64,38],verso:[44,28],titulo:[64,40],punto:[50,32],texto:[48,30]};
var SEL={letra:'.ts-lines',verso:'.ts-vt',titulo:'.ts-tt',punto:'.ts-pt',texto:'.ts-xt'};

/* ===== Reloj común y video sincronizado (puente con Arpa) =====
   El servidor manda {id, playing, pos, at}: pos es el segundo del video en el instante "at" (hora del servidor).
   Cada pantalla (y Arpa, para el audio) calcula dónde debe ir y se corrige sola. */
var CLOCK={off:0,ok:false,busy:false,
  now:function(){return Date.now()+this.off},
  measure:function(){
    var self=this;if(self.busy||!/^https?:$/.test(location.protocol))return;self.busy=true;
    var best=null,n=0;
    var one=function(){var t0=Date.now();return fetch('/api/time',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){var t1=Date.now(),rtt=t1-t0;if(!best||rtt<best.rtt)best={rtt:rtt,off:j.t-(t0+rtt/2)}})};
    var loop=function(){if(n++>=5){self.busy=false;if(best){self.off=best.off;self.ok=true}return}one().then(loop,function(){self.busy=false})};loop();
  }};
function syncTarget(sy,dur){
  if(!sy)return 0;var t=+sy.pos||0;if(sy.playing)t+=(CLOCK.now()-(+sy.at||CLOCK.now()))/1000;
  if(dur&&isFinite(dur)&&t>dur)t=sy.loop?t%dur:dur;return Math.max(0,t);
}
function follow(v,sy){
  if(!v||!sy||v.readyState<1||v.seeking)return;
  var tg=syncTarget(sy,v.duration),diff=v.currentTime-tg,end=v.duration&&tg>=v.duration-0.05&&!sy.loop;
  if(!sy.playing||end){if(!v.paused)v.pause();if(Math.abs(diff)>0.05)try{v.currentTime=tg}catch(e){}v.playbackRate=1;return}
  /* Con Wi-Fi lento no se brinca cada 250 ms: cada brinco vuelve a pedir el video y nunca termina de cargar. Uno cada 2 s */
  if(Math.abs(diff)>0.4){var nw=Date.now();if(nw-(v._tsSk||0)<2000)return;v._tsSk=nw;try{v.currentTime=tg}catch(e){}v.playbackRate=1}
  else v.playbackRate=Math.max(.95,Math.min(1.05,1-diff*.5));
  if(v.paused){var pl=v.play();if(pl&&pl.catch)pl.catch(function(){})}
}

function Out(root,opt){
  opt=opt||{};
  root.classList.add('ts-out');if(opt.obs)root.classList.add('obs');if(opt.preview)root.classList.add('pv');
  root.innerHTML='<div class="ts-bgl"><canvas class="ts-cv"></canvas><div class="ts-media"></div></div><div class="ts-dk"></div>'
    +'<div class="ts-mv"></div><div class="ts-view"><div class="ts-stg"><div class="ts-txt"></div><div class="ts-rest"></div></div></div><div class="ts-blk"></div>';
  var q=function(s){return root.querySelector(s)};
  var stg=q('.ts-stg'),view=q('.ts-view'),txt=q('.ts-txt'),rest=q('.ts-rest'),dk=q('.ts-dk'),media=q('.ts-media'),mv=q('.ts-mv');
  var mvKey=null,mvEl=null,mvSync=null,mvT=0;
  var bg=opt.obs?null:BG(q('.ts-cv'),{preview:!!opt.preview});
  var last={},deckVer=-1,deckRt=null,deckWait=null,clockT=0;
  function fit(){var w=root.clientWidth,h=root.clientHeight,k=Math.min(w/1920,h/1080)||1;stg.style.transform='scale('+k+')';stg.style.left=((w-1920*k)/2)+'px';stg.style.top=((h-1080*k)/2)+'px'}
  if(window.ResizeObserver)new ResizeObserver(fit).observe(root);else window.addEventListener('resize',fit);
  fit();

  /* Fondo de imagen o video. Los videos de fondo se cargan antes (preload) y entran con un fundido,
     para que el cambio de canción no trabe la letra. En la vista previa de la consola el video queda quieto
     (un cuadro), así la compu no reproduce dos videos a la vez. */
  function bgVideo(src){
    var v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');
    v.preload='auto';v.src=opt.preview?src+'#t=1':src;v.setAttribute('data-src',src);return v;
  }
  function mediaEl(src){var a=media.children;for(var i=0;i<a.length;i++)if(a[i].getAttribute('data-src')===src)return a[i];return null}
  function preload(src){
    if(!src||mediaEl(src))return;
    var v=bgVideo(src);v.className='pre';media.appendChild(v);prune();
  }
  /* Solo se guardan los 2 últimos videos cargados que no están en pantalla */
  function prune(){var pre=[].slice.call(media.querySelectorAll('.pre:not(.on)'));while(pre.length>2){var o=pre.shift();o.removeAttribute('src');o.load();o.remove()}}
  function setMedia(src,kind){
    var olds=[].slice.call(media.querySelectorAll('.on'));
    var el=src?mediaEl(src):null;
    olds.forEach(function(o){if(o===el)return;o.classList.remove('on');setTimeout(function(){if(o.classList.contains('on'))return;if(o.tagName==='VIDEO'&&o.classList.contains('pre')){o.pause();return}o.remove()},700)});
    media.classList.toggle('lit',!!src);
    if(!src)return;
    if(!el){
      if(kind==='video'){el=bgVideo(src);el.className='pre'}
      else{el=document.createElement('img');el.src=src;el.alt='';el.setAttribute('data-src',src)}
      media.appendChild(el);prune();
    }
    var show=function(){if(last.msrc===src)el.classList.add('on')};
    if(el.tagName==='VIDEO'){
      if(!opt.preview){var pl=el.play();if(pl&&pl.catch)pl.catch(function(){})}
      if(el.readyState>=2)requestAnimationFrame(show);else{el.addEventListener('loadeddata',show,{once:true});setTimeout(show,1500)}
    }else requestAnimationFrame(show);
  }
  var tzK=1,nxWas=null,nxIm=null;
  function renderText(tx,level){
    var old=[].slice.call(txt.children);
    old.forEach(function(c){c.classList.add('out');setTimeout(function(){c.remove()},650)});
    if(!tx||!tx.kind)return;
    var c=document.createElement('div');c.className='ts-card k-'+tx.kind+' lv'+(level||3);
    c.innerHTML=cardHTML(tx,opt.obs);txt.appendChild(c);
    var sel=SEL[tx.kind];if(sel){var el=c.querySelector(sel),st=(opt.obs?STARTOBS:START)[tx.kind];if(el)fitText(el,c,Math.round(st[0]*tzK),st[1]*.6*Math.min(1,tzK))}
    void c.offsetWidth;c.classList.add('in');
  }
  function renderRest(r){
    r=r||{};var logo=r.logo||(window.TS_DEFAULT_LOGO||'');
    rest.style.setProperty('--lk',String(+r.logoK||1));
    /* Logo de Permanecemos: el símbolo dibujado (no es imagen) y animado con CSS: entra pieza por pieza y luego respira */
    var pm=r.mark==='permanecemos'?'<div class="ts-pm"><div class="ts-pmhalo"></div><svg class="ts-pmsym" viewBox="0 0 100 100" aria-hidden="true">'
      +'<path class="p1" d="M10 10H32V90H10Z"/><path class="p2" fill-rule="evenodd" d="M38 10H76L90 24V48L76 62H38Z M52 24V48H70L76 42V30L70 24Z"/>'
      +'<path class="p3" d="M38 68H54V90H38Z"/><path class="p4" d="M60 68H76L66 90H60Z"/></svg>'
      +'<div class="ts-pmword">Permanecemos</div></div>':'';
    rest.innerHTML='<div class="ts-restc'+(pm?' pm':'')+'">'+(pm||(logo?'<img class="ts-rlogo" src="'+E(logo)+'" alt="">':''))+'<div class="ts-rt">'+R(r.title||'')+'</div>'+(r.sub?'<div class="ts-rs">'+R(r.sub)+'</div>':'')+(r.clock!==false?'<div class="ts-clock"></div>':'')+'</div>';
    tick();
  }
  function tick(){var c=rest.querySelector('.ts-clock');if(!c)return;var d=new Date(),hh=d.getHours(),mm=d.getMinutes(),ap=hh<12?'a. m.':'p. m.';c.textContent=((hh%12)||12)+':'+(mm<10?'0':'')+mm+' '+ap}
  clockT=setInterval(tick,10000);

  /* Imagen o video a pantalla completa (show:'media'). El video va sin sonido: el audio sale de Arpa. */
  var mvOn=false;
  function setMV(m,on){
    var key=m&&m.src?m.src:null,was=mvOn;mvOn=on;if(key===mvKey)return;mvKey=key;
    var olds=[].slice.call(mv.children),drop=function(){olds.forEach(function(o){o.remove()})};
    olds.forEach(function(o){if(o.tagName==='VIDEO')o.pause()});
    mvEl=null;clearInterval(mvT);
    /* De una imagen a otra: la nueva entra encima con un fundido, ya cargada, sin pasar por negro.
       Si no había nada a la vista, lo viejo se quita en el acto para que no se asome */
    var soft=!!(key&&was&&on&&olds.length);if(!soft)drop();if(!key)return;
    var put=function(n,ev){
      if(soft){
        n.className='ent';var done=false,go=function(){if(done)return;done=true;requestAnimationFrame(function(){n.classList.add('ok')});setTimeout(drop,520)};
        n.addEventListener(ev,go,{once:true});n.addEventListener('error',go,{once:true});setTimeout(go,1500);
      }
      mv.appendChild(n);
    };
    if(m.kind==='video'){
      var v=document.createElement('video');v.muted=!m.sound||!!opt.preview;v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.src=m.src;
      v.addEventListener('loadedmetadata',function(){follow(v,mvSync)});
      mvEl=v;put(v,'loadeddata');mvT=setInterval(function(){follow(mvEl,mvSync)},250);
    }else{var im=document.createElement('img');im.alt='';put(im,'load');im.src=m.src}
  }
  function showDeck(i,auto,secs){
    if(!deckRt){deckWait=i;return}
    deckRt.show(i||0);
  }
  var api={
    apply:function(st){
      if(!st)return;
      root.classList.remove('wait');
      var lvl=Math.max(1,Math.min(6,st.level||3));
      var show=st.show||'fondo';
      root.setAttribute('data-show',show);
      var th=PAL[st.theme]?st.theme:'vidrio';root.setAttribute('data-theme',th);if(bg)bg.pal(th);
      if(th!==last.th){last.th=th;last.text=null;last.rest=null}
      root.style.setProperty('--lvl',lvl);
      root.classList.toggle('legible',st.legible!==false);
      /* Fondo */
      if(bg){
        var b=st.bg||{id:'resplandor'};
        var bgLevel=show==='descanso'?Math.min(lvl,2):lvl;
        if(st.pre)preload(st.pre);
        if(b.id==='media'){if(last.msrc!==b.src){setMedia(b.src,b.kind);last.msrc=b.src}bg.set('media',bgLevel,st.lite)}
        else{if(last.msrc){setMedia(null);last.msrc=null}bg.set(b.id||'resplandor',bgLevel,st.lite)}
        root.style.setProperty('--mb',(.5+.1*lvl).toFixed(2));
        root.classList.toggle('lite',!!st.lite);
        bg.cover(show==='negro'||show==='anuncios'&&!!st.deck||show==='media');
      }
      /* Texto */
      tzK=+st.tz||1;
      var key=JSON.stringify(st.text||null)+'|'+(st.textRev||0)+'|'+tzK;
      /* Si llega la misma letra otra vez muy seguido (p. ej. Arpa repitiendo la orden), no se reinicia la animación:
         si no, la letra se queda borrosa o invisible porque nunca termina de entrar */
      var same=JSON.stringify(st.text||null)+'|'+tzK;
      if(key!==last.text&&same===last.same&&st.text&&Date.now()-last.at<2500&&txt.querySelector('.ts-card:not(.out)'))last.text=key;
      if(key!==last.text||lvl!==last.lvl&&st.text&&st.text.kind==='letra'){
        if(key!==last.text){renderText(st.text,lvl);last.at=Date.now();last.same=same}else{var cc=txt.querySelector('.ts-card:not(.out)');if(cc)cc.className=cc.className.replace(/lv\d/,'lv'+lvl)}
        last.text=key;
      }
      last.lvl=lvl;
      var rk=JSON.stringify(st.rest||{});if(rk!==last.rest){renderRest(st.rest);last.rest=rk}
      /* Imagen o video a pantalla completa */
      if(!opt.obs){setMV(st.media,show==='media');if(st.nx&&st.nx!==nxWas&&!opt.preview){nxWas=st.nx;nxIm=new Image();nxIm.src=st.nx}}
      if(st.media&&st.media.sync&&(!mvSync||mvSync.id!==st.media.id))mvSync=st.media.sync;
      /* Anuncios */
      if(st.deck&&show==='anuncios')showDeck(st.deck.i||0);
      else if(st.deck)deckWait=st.deck.i||0;
    },
    sync:function(sy){if(!sy)return;mvSync=sy;follow(mvEl,sy)},
    video:function(){return mvEl},
    deckVersion:function(){return deckVer},
    setDeck:function(ver,html,o){
      if(opt.obs)return;
      if(ver===deckVer)return;
      deckVer=ver;
      if(deckRt){deckRt.destroy();deckRt=null}
      dk.innerHTML=html||'';
      var d=dk.querySelector('.deck');
      if(d&&window.TS_API&&window.TS_API.createRuntime){
        d.classList.add('static-hud');
        deckRt=window.TS_API.createRuntime(d,{lite:!!(o&&o.lite),start:deckWait||0,autoplay:!!(o&&o.auto),autoSeconds:o&&o.secs||12});
        deckRt.fit();
      }
    },
    destroy:function(){clearInterval(clockT);clearInterval(mvT);if(bg)bg.stop();if(deckRt)deckRt.destroy()}
  };
  root.classList.add('wait');
  return api;
}

window.TS_OUT={Out:Out,BG:BG,LEVELS:LEVELS,BGS:BGS,E:E,R:R,CLOCK:CLOCK,follow:follow,syncTarget:syncTarget};
})();
