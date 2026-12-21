/* ===== Taber Screens · consola, conexión con las pantallas y guía =====
   Es la parte de Multimedia y Prédica de Arpa, pero sin la computadora de alabanza:
   letras por secciones con intensidad, fondos animados, Biblia, prédica, anuncios, descanso y negro. */
(function(){
'use strict';
var API=window.TS_API,OUTM=window.TS_OUT;if(!API||!OUTM)return;
window.TS_DEFAULT_LOGO=API.defaultLogo;
var h=API.h,E=OUTM.E,LEVELS=OUTM.LEVELS,BGS=OUTM.BGS;
var $=function(s,r){return (r||document).querySelector(s)};
var uid=function(){return Math.random().toString(36).slice(2,9)};
var noAcc=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
var PORT=7777;
var MY=uid();

/* ---------- ¿Hay servidor de Taber Screens? (cuando la página se abrió desde el programa) ---------- */
function probeServer(){
  if(!/^https?:$/.test(location.protocol))return Promise.resolve(null);
  return new Promise(function(res){
    var done=false,t=setTimeout(function(){if(!done){done=true;res(null)}},1500);
    fetch('/api/info',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){if(!done){done=true;clearTimeout(t);res(j&&j.app==='taber-screens'?j:null)}}).catch(function(){if(!done){done=true;clearTimeout(t);res(null)}});
  });
}
function baseURL(){return location.href.split('#')[0].split('?')[0].replace(/(pantalla|obs)\/?$/i,'')}

/* =====================================================================
   VENTANA DE PANTALLA (proyector / OBS)
   ===================================================================== */
function startOutput(){
  var obs=/obs/i.test(location.pathname+location.search+location.hash);
  document.title=obs?'Taber Screens · OBS':'Taber Screens · Pantalla';
  document.body.className='ts-outbody'+(obs?' obs':'');if(obs)document.documentElement.style.cssText='background:transparent!important;color-scheme:normal';
  document.body.innerHTML='<div id="tsOut"></div><div class="ts-waitmsg" id="tsWait"><b>Taber Screens</b><span>Esperando a la computadora de control…</span><small>Doble clic aquí para pantalla completa</small></div><div class="ts-conn" id="tsConn" hidden></div>';
  var out=OUTM.Out($('#tsOut'),{obs:obs});
  var got=false,deckOpt={};
  function onState(st){if(!st)return;if(!got){got=true;$('#tsWait').remove()}if(st.deck)deckOpt={auto:st.deck.auto,secs:st.deck.secs,lite:st.lite};out.apply(st)}
  function conn(ok){var c=$('#tsConn');if(!c)return;c.hidden=ok;c.textContent=ok?'':'Sin conexión con la computadora de control. Se queda lo último que llegó.'}
  /* Cursor y pantalla completa */
  var cT=0;document.addEventListener('mousemove',function(){document.body.classList.remove('nocur');clearTimeout(cT);cT=setTimeout(function(){document.body.classList.add('nocur')},2200)});
  document.addEventListener('dblclick',function(){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){})});
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').catch(function(){})}catch(e){}

  probeServer().then(function(srv){
    if(srv){
      var role=obs?'obs':'pantalla',es=null,pollT=0;
      /* Los anuncios se bajan una sola vez por versión (antes, cada cambio de letra que llegaba mientras bajaban los volvía a pedir) */
      var deckGet=-1,lastSt=null;
      var wantDeck=function(st){if(st&&st.deck&&st.deck.ver!==out.deckVersion()&&st.deck.ver!==deckGet&&!obs){var v=deckGet=st.deck.ver;fetch('/api/deck',{cache:'no-store'}).then(function(r){return r.text()}).then(function(html){out.setDeck(v,html,deckOpt);out.apply(lastSt||st)}).catch(function(){}).then(function(){if(deckGet===v)deckGet=-1})}};
      var handle=function(st){lastSt=st;onState(st);wantDeck(st)};
      if(window.EventSource){
        var open=function(){
          es=new EventSource('/api/events?role='+role);
          es.addEventListener('state',function(e){try{handle(JSON.parse(e.data))}catch(x){}});
          es.addEventListener('sync',function(e){try{out.sync(JSON.parse(e.data))}catch(x){}});
          es.onopen=function(){conn(true);OUTM.CLOCK.measure()};
          es.onerror=function(){conn(false)};
        };open();
      }else{
        /* Navegadores viejos de televisores: se pregunta cada segundo */
        OUTM.CLOCK.measure();
        var poll=function(){fetch('/api/state',{cache:'no-store'}).then(function(r){return r.json()}).then(function(st){conn(true);handle(st);return fetch('/api/sync',{cache:'no-store'}).then(function(r){return r.json()}).then(function(sy){if(sy&&sy.id)out.sync(sy)})}).catch(function(){conn(false)}).then(function(){pollT=setTimeout(poll,1000)})};poll();
      }
      setInterval(function(){OUTM.CLOCK.measure()},60000);
      return;
    }
    /* Por cable: esta ventana la abrió la consola en la misma computadora */
    var bc=null;try{bc=new BroadcastChannel('taber-screens')}catch(e){}
    var onMsg=function(m){
      if(!m||!m.ts)return;
      if(m.ts==='deck'&&!obs)out.setDeck(m.ver,m.html,m.opt||deckOpt);
      else if(m.ts==='state')onState(m.st);
      else if(m.ts==='sync')out.sync(m.sy);
    };
    window.addEventListener('message',function(e){if(e.origin===location.origin||e.origin==='null'||location.protocol==='file:')onMsg(e.data)});
    if(bc)bc.onmessage=function(e){onMsg(e.data)};
    var hello=function(){var m={ts:'hello',role:obs?'obs':'pantalla'};try{if(window.opener)window.opener.postMessage(m,'*')}catch(e){}if(bc)bc.postMessage(m)};
    hello();setTimeout(hello,800);
    if(!window.opener&&!bc){$('#tsWait span').textContent='Abre esta pantalla desde Taber (botón Abrir pantalla), o desde el programa Taber Screens para usarla por IP.'}
  });
}

/* =====================================================================
   CONEXIÓN DESDE LA CONSOLA
   ===================================================================== */
var Link={
  srv:null,wins:[],bc:null,screens:0,arpa:0,media:[],onArpa:null,onMedia:null,onSync:null,lastState:null,lastDeck:null,listeners:[],sending:false,pending:null,
  init:function(){
    var self=this;
    try{this.bc=new BroadcastChannel('taber-screens');this.bc.onmessage=function(e){self.onHello(e.data)}}catch(e){}
    window.addEventListener('message',function(e){self.onHello(e.data)});
    return probeServer().then(function(srv){
      self.srv=srv;
      if(srv&&window.EventSource){
        var es=new EventSource('/api/events?role=operador');
        es.addEventListener('clients',function(e){try{var j=JSON.parse(e.data);self.screens=j.screens||0;self.arpa=j.arpa||0;self.emit()}catch(x){}});
        /* Puente con Arpa: órdenes, archivos y reloj del video */
        es.addEventListener('arpa',function(e){try{var l=JSON.parse(e.data);if(self.srv&&!libFromServer){arpaQ.push.apply(arpaQ,l);return}if(self.onArpa)l.forEach(function(c){self.onArpa(c)})}catch(x){if(window.console)console.error('Arpa',x)}});
        es.addEventListener('media',function(e){try{self.media=JSON.parse(e.data)||[];self.mediaOk=true;if(self.onMedia)self.onMedia(self.media)}catch(x){}});
        es.addEventListener('sync',function(e){try{var sy=JSON.parse(e.data);if(self.onSync)self.onSync(sy)}catch(x){}});
        es.onopen=function(){OUTM.CLOCK.measure();logoUp={}};
        es.addEventListener('state',function(e){try{var st=JSON.parse(e.data);if(st&&st.src&&st.src!==MY&&self.onRemote)self.onRemote(st)}catch(x){}});
      }
      self.emit();return srv;
    });
  },
  onHello:function(m){
    if(!m||m.ts!=='hello')return;
    if(this.lastDeck)this.local({ts:'deck',ver:this.lastDeck.ver,html:this.lastDeck.html,opt:this.lastDeck.opt});
    if(this.lastState)this.local({ts:'state',st:this.lastState});
    this.emit();
  },
  local:function(m){
    this.wins=this.wins.filter(function(w){return w&&!w.closed});
    this.wins.forEach(function(w){try{w.postMessage(m,'*')}catch(e){}});
    if(this.bc)try{this.bc.postMessage(m)}catch(e){}
  },
  send:function(st){
    st.src=MY;this.lastState=st;
    this.local({ts:'state',st:st});
    if(this.srv){
      var self=this,body=JSON.stringify(st);
      if(this.sending){this.pending=body;return}
      var go=function(b){self.sending=true;fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body:b}).catch(function(){}).then(function(){self.sending=false;if(self.pending){var p=self.pending;self.pending=null;go(p)}})};
      go(body);
    }
  },
  sendDeck:function(ver,html,opt){
    this.lastDeck={ver:ver,html:html,opt:opt};
    this.local({ts:'deck',ver:ver,html:html,opt:opt});
    if(this.srv)return fetch('/api/deck',{method:'POST',headers:{'Content-Type':'text/html; charset=utf-8'},body:html}).catch(function(){});
    return Promise.resolve();
  },
  /* Reloj del video: se manda al servidor (que lo reparte a pantallas y Arpa) y por cable a las ventanas */
  sendSync:function(sy){
    this.local({ts:'sync',sy:sy});
    if(this.srv)fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sy)}).catch(function(){});
    if(this.onSync)this.onSync(sy);
  },
  upload:function(file,onP){
    if(!this.srv)return Promise.resolve(URL.createObjectURL(file));
    return new Promise(function(res,rej){
      var x=new XMLHttpRequest();x.open('POST','/api/media?from=taber&name='+encodeURIComponent(file.name));
      x.setRequestHeader('Content-Type',file.type||'application/octet-stream');
      if(onP)x.upload.onprogress=function(e){if(e.lengthComputable)onP(e.loaded/e.total)};
      x.onload=function(){try{var j=JSON.parse(x.responseText);if(x.status===200&&j.url)res(j.url);else rej(new Error('subida'))}catch(e){rej(e)}};
      x.onerror=x.onabort=function(){rej(new Error('red'))};x.send(file);
    });
  },
  openWindow:function(kind){
    var self=this,url=baseURL()+'?'+(kind||'pantalla'),name='ts-'+(kind||'pantalla')+'-'+(this.wins.length+1);
    var openAt=function(f){var w=window.open(url,name,f||'popup,width=960,height=540');if(!w){API.toast('El navegador bloqueó la ventana. Permite las ventanas emergentes para esta página.');return}self.wins.push(w);self.emit()};
    /* Si el navegador deja saber cuáles pantallas hay, la ventana se abre ya en el proyector */
    if(window.getScreenDetails){
      window.getScreenDetails().then(function(d){
        var s=(d.screens||[]).filter(function(x){return !x.isPrimary})[0];
        if(s)openAt('popup,left='+s.availLeft+',top='+s.availTop+',width='+s.availWidth+',height='+s.availHeight);else openAt();
      }).catch(function(){openAt()});
    }else openAt();
  },
  count:function(){this.wins=this.wins.filter(function(w){return w&&!w.closed});return this.srv?this.screens:this.wins.length},
  on:function(f){this.listeners.push(f)},
  emit:function(){var self=this;this.listeners.forEach(function(f){f(self)})}
};

/* =====================================================================
   DATOS: canciones, prédica y ajustes (en este navegador). Biblias en IndexedDB.
   ===================================================================== */
var LSK='taber-screens:v1';
var D=(function(){try{var j=JSON.parse(localStorage.getItem(LSK)||'null');if(j&&j.songs)return j}catch(e){}return null})()||{
  songs:[{id:uid(),title:'Ejemplo: cómo escribir una canción',lyrics:'[Verso 1]\nEscribe aquí la primera línea\ny aquí la segunda\n\nDeja una línea vacía\npara pasar a otra pantalla\n\n[Coro]\nEl nombre de la sección va\n*entre corchetes*\n\n[Puente]\nCada sección tiene su intensidad\ny el fondo la sigue sola',levels:{}}],
  sermon:{title:'',items:[]},
  set:{lines:2,auto:true,bg:'resplandor',level:3,lite:false,restTitle:'*Bienvenidos*',restSub:'Taber Olocuilta',bible:''}
};
D.set=Object.assign({lines:2,auto:true,bg:'resplandor',level:3,lite:false,restTitle:'*Bienvenidos*',restSub:'Taber Olocuilta',bible:''},D.set||{});
var saveT=0,libFromServer=false,libWarned=false;
/* Órdenes de Arpa que llegan mientras la consola todavía carga biblioteca.json: se guardan y se hacen al terminar
   (si no, la biblioteca del servidor las pisaba y el setlist no quedaba guardado) */
var arpaQ=[];
function arpaFlush(){var l=arpaQ.splice(0);if(Link.onArpa)l.forEach(function(c){try{Link.onArpa(c)}catch(e){if(window.console)console.error('Arpa',e)}})}
function save(){clearTimeout(saveT);saveT=setTimeout(function(){
  var txt=JSON.stringify(D);
  try{localStorage.setItem(LSK,txt)}catch(e){if(!Link.srv)API.toast('No cabe todo en el guardado de este navegador (quizá por las imágenes de la prédica).')}
  /* Con el programa Taber Screens, todo se guarda también en biblioteca.json junto al programa */
  if(Link.srv&&libFromServer)fetch('/api/biblioteca',{method:'POST',headers:{'Content-Type':'application/json'},body:txt}).then(function(r){if(!r.ok)throw 0}).catch(function(){if(!libWarned){libWarned=true;API.toast('No pude guardar en la carpeta del programa. Revisa que no esté dentro del ZIP.')}});
},300)}
function loadServerLib(){
  return fetch('/api/biblioteca',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){
    libFromServer=true;
    if(j&&j.songs){D=j;D.set=Object.assign({lines:2,auto:true,bg:'resplandor',level:3,lite:false,restTitle:'*Bienvenidos*',restSub:'Taber Olocuilta',bible:''},D.set||{});D.sermon=D.sermon||{title:'',items:[]}}
    else save();
  }).catch(function(){libFromServer=true});
}

var IDB=(function(){
  var dbp=null;
  function db(){if(dbp)return dbp;dbp=new Promise(function(res,rej){var r=indexedDB.open('taber-screens',1);r.onupgradeneeded=function(){r.result.createObjectStore('bibles')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}});return dbp}
  function tx(mode,fn){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('bibles',mode),s=t.objectStore('bibles'),q=fn(s);t.oncomplete=function(){res(q&&q.result)};t.onerror=function(){rej(t.error)}})})}
  return {
    put:function(k,v){return tx('readwrite',function(s){return s.put(v,k)})},
    get:function(k){return tx('readonly',function(s){return s.get(k)})},
    del:function(k){return tx('readwrite',function(s){return s.delete(k)})},
    keys:function(){return tx('readonly',function(s){return s.getAllKeys()})}
  };
})();

/* ---------- Canciones: secciones y pantallas ---------- */
/* Un renglón es nombre de sección solo si es la palabra y, cuando mucho, un número o un calificativo corto
   («Coro 2», «Verso 1b», «Puente x2», «Coro final», «Intro full»). Así «Solo Tú eres fiel» sigue siendo letra. */
var SEC_RE=/^\s*(intro|introducci[oó]n|verso|estrofa|pre[\s-]?coro|precoro|coro|puente|interludio|instrumental|final|outro|tag|vamp|refr[aá]n|coda|solo)(\s*(\d+[a-d]?|[ivx]+|x\s*\d+|\d+\s*x|\(\s*x?\s*\d+\s*x?\s*\)|final|full|instrumental|[a-d]|#\d+|-\s*\d+))*\s*:?\s*$/i;
function secLevel(name){
  var n=noAcc(name);
  if(/intro|instrumental|interludio|solo/.test(n))return 2;
  if(/pre/.test(n))return 3;
  if(/coro|refran/.test(n))return /final|ultimo|fuerte/.test(n)?6:5;
  if(/puente|vamp/.test(n))return 4;
  if(/final|outro|coda|tag/.test(n))return 2;
  if(/verso|estrofa/.test(n))return /2|3|segund|tercer/.test(n)?3:2;
  return 3;
}
function parseSong(song){
  var per=Math.max(1,Math.min(6,D.set.lines||2));
  var secs=[],cur=null,block=[],nb=[],ln=0,LT=Array.isArray(song.lt)?song.lt:null;
  function flushBlock(){if(!block.length)return;if(!cur){cur={name:'Letra',blocks:[],ns:[]};secs.push(cur)}cur.blocks.push(block);cur.ns.push(nb);block=[];nb=[]}
  String(song.lyrics||'').replace(/\r/g,'').split('\n').forEach(function(raw){
    var l=raw.trim(),m=/^\[(.+)\]$/.exec(l);
    if(m||SEC_RE.test(l)&&l.length<30){flushBlock();cur={name:(m?m[1]:l.replace(/:$/,'')).trim(),blocks:[],ns:[]};secs.push(cur);return}
    if(!l){flushBlock();return}
    block.push(l);nb.push(ln++);
  });
  flushBlock();
  var cards=[];
  secs.forEach(function(s,si){
    var lv=song.levels&&song.levels[si]?song.levels[si]:secLevel(s.name);
    var pages=[],pt=[];s.blocks.forEach(function(b,bi){for(var i=0;i<b.length;i+=per){pages.push(b.slice(i,i+per));var t=LT?LT[s.ns[bi][i]]:null;pt.push(t!=null&&isFinite(t)?t:null)}});
    pages.forEach(function(p,pi){cards.push({kind:'letra',label:s.name+(pages.length>1?' · '+(pi+1)+'/'+pages.length:''),sec:si,secName:s.name,first:pi===0,lines:p,level:lv,t:pt[pi]})});
  });
  return cards;
}

/* ---------- Canciones de Arpa (setlist.json o canciones-arpa.json) ----------
   Arpa guarda la letra en líneas con tiempo y las secciones como marcadores con tiempo e intensidad.
   Aquí cada línea va a la sección que le toca y la intensidad de Arpa pasa a la de la sección. */
var ARPA_LV={suave:1,msuave:2,medio:3,mintenso:4,fuerte:5,climax:6};
function arpaDefault(name){
  var n=noAcc(name);
  if(/(^|[^a-z])pre[\s_-]*(coro|chorus)/.test(n))return 3;
  if(/(^|[^a-z])(coro|chorus)/.test(n))return 5;
  if(/(^|[^a-z])(puente|bridge)/.test(n))return 3;
  if(/(^|[^a-z])(intro|verso|verse|estrofa|final|outro|ending|cierre|tag)/.test(n))return 1;
  if(/(^|[^a-z])(interludio|instrumental|inter|solo|break)/.test(n))return 3;
  if(/(^|[^a-z])(climax|explosi)/.test(n))return 6;
  return 3;
}
function niceSec(n){n=String(n||'').trim();if(n&&n===n.toUpperCase())n=n.toLowerCase().replace(/(^|\s)\S/g,function(c){return c.toUpperCase()});return n||'Letra'}
function arpaSongs(json){
  var src=json&&json.songs||{},out=[];
  Object.keys(src).forEach(function(rel){
    var a=src[rel];if(!a)return;
    var lines=(a.lyrics||[]).filter(function(l){return l&&String(l.text||'').trim()});
    /* Una canción con video secuencia se guarda aunque Arpa no traiga su letra */
    if(!lines.length&&!(a.videoSecuencia&&(a.videoId!=null||a.video)))return;
    var ms=(a.markers||[]).slice().sort(function(x,y){return x.t-y.t});
    var blocks=[],cur=null;
    lines.forEach(function(l){
      var m=null;if(l.t!=null)for(var i=0;i<ms.length;i++){if(ms[i].t<=l.t+0.05)m=ms[i];else break}
      var key=m?'m:'+m.id:(l.sec?'s:'+l.sec+':'+blocks.length:'x');
      var name=m?m.name:(l.sec||'Letra');
      if(l.sec&&!m){key='s:'+l.sec}
      if(!cur||cur.key!==key||(l.sec&&cur.sec!==l.sec)){cur={key:key,sec:l.sec||'',name:niceSec(name),lv:m&&ARPA_LV[m.int]||arpaDefault(name),lines:[],ts:[]};blocks.push(cur)}
      cur.lines.push(String(l.text).trim());cur.ts.push(l.t!=null&&isFinite(+l.t)?+l.t:null);
    });
    var levels={},txt=blocks.map(function(b,i){levels[i]=b.lv;return '['+b.name+']\n'+b.lines.join('\n')}).join('\n\n');
    /* lt: el segundo de cada línea en Arpa, en el mismo orden que la letra. Sirve para pasar las pantallas a tiempo */
    var lt=[];blocks.forEach(function(b){lt=lt.concat(b.ts)});
    var o={id:uid(),arpa:a.id||rel,title:a.name||rel.replace(/\/$/,''),artist:a.artist||'',lyrics:txt,levels:levels,lt:lt.some(function(x){return x!=null})?lt:null};
    /* Video secuencia: Arpa la manda con la canción, igual que la letra. Si no trae el campo (archivos viejos), no se toca lo guardado */
    if(a.videoSecuencia){o.videoSecuencia=true;o.video=String(a.video||'');o.videoId=a.videoId!=null?String(a.videoId):''}
    else if(Object.prototype.hasOwnProperty.call(a,'videoSecuencia'))o.videoSecuencia=false;
    if(!lines.length)o.noLyr=true;
    out.push(o);
  });
  /* El orden del setlist, antes de ordenar por nombre: una lista de Arpa si la trae, si no el orden del archivo */
  var keys=Object.keys(src),ord=null;
  ['order','orden','setlist','list','items'].some(function(k){var a=json&&json[k];if(!Array.isArray(a)||!a.length)return false;
    ord=a.map(function(x){if(typeof x==='string')return x;x=x||{};var r=x.rel||x.path||x.key||x.id;if(src[r])return r;for(var i=0;i<keys.length;i++){var s=src[keys[i]];if(s&&(s.id===r||x.name&&s.name===x.name))return keys[i]}return null});return true});
  var pos={};out.forEach(function(s){pos[s.arpa]=s});
  var seq=(ord||keys).map(function(rel){var a=rel&&src[rel];return a?(a.id||rel):null}).filter(function(id){return id&&pos[id]});
  out.sort(function(x,y){return x.title.localeCompare(y.title,'es')});
  out.order=seq;
  return out;
}
/* ---------- Setlist de hoy ----------
   Las canciones que se van a cantar, en orden. Llega de Arpa (orden «setlist» o «songs») o se elige a mano.
   Se guarda en la biblioteca (D.hoy) y el equipo las ve y descarga en http://IP:7777/letras (página aparte, ver startLetras). */
function hoySongs(){
  if(!D.hoy||!Array.isArray(D.hoy.ids))return [];
  return D.hoy.ids.map(function(id){return D.songs.filter(function(s){return s.id===id})[0]}).filter(Boolean);
}
function setHoyFromArpa(list,src){
  var ids=(list.order||[]).map(function(a){var s=D.songs.filter(function(x){return x.arpa===a})[0];return s&&s.id}).filter(Boolean);
  if(!ids.length)return 0;
  D.hoy={at:Date.now(),src:src||'arpa',ids:ids};save();return ids.length;
}
/* Un setlist de verdad trae pocas canciones; canciones-arpa.json (todo el repertorio) no cuenta como «hoy» */
var HOY_MAX=40;
function arpaImport(json,fname){
  var list=arpaSongs(json),r=mergeArpa(list),n=0;
  if(/setlist/i.test(fname||'setlist')&&list.length<=HOY_MAX)n=setHoyFromArpa(list,'arpa');
  return {add:r.add,upd:r.upd,hoy:n};
}
function arpaMsg(r){return 'De Arpa: '+r.add+' nuevas, '+r.upd+' actualizadas'+(r.hoy?' · setlist de hoy: '+r.hoy:'')}
/* Copia la video secuencia de Arpa a la canción guardada. Devuelve true si cambió */
function seqCopy(old,s){
  if(!Object.prototype.hasOwnProperty.call(s,'videoSecuencia'))return false;
  var a=[!!old.videoSecuencia,old.video||'',old.videoId||''].join('|'),b=[!!s.videoSecuencia,s.video||'',s.videoId||''].join('|');
  if(a===b)return false;
  if(s.videoSecuencia){old.videoSecuencia=true;old.video=s.video;old.videoId=s.videoId}
  else{delete old.videoSecuencia;delete old.video;delete old.videoId}
  return true;
}
function mergeArpa(list){
  var add=0,upd=0;
  list.forEach(function(s){
    var old=D.songs.filter(function(x){return x.arpa&&x.arpa===s.arpa})[0];
    var noLyr=s.noLyr;delete s.noLyr;
    if(old&&seqCopy(old,s)&&(noLyr||old.lyrics===s.lyrics&&JSON.stringify(old.levels)===JSON.stringify(s.levels)&&old.title===s.title&&(old.artist||'')===(s.artist||'')))upd++;
    if(old&&noLyr){/* Sin letra de Arpa: se queda la que ya había */}
    else if(old){if(old.lyrics!==s.lyrics||JSON.stringify(old.levels)!==JSON.stringify(s.levels)||old.title!==s.title||(old.artist||'')!==(s.artist||'')){old.title=s.title;old.artist=s.artist;old.lyrics=s.lyrics;old.levels=s.levels;upd++}
      if(s.lt&&JSON.stringify(old.lt)!==JSON.stringify(s.lt)&&old.lyrics===s.lyrics)old.lt=s.lt}
    else{if(s.videoSecuencia===false)delete s.videoSecuencia;D.songs.push(s);add++}
  });
  /* El ejemplo se quita cuando ya hay canciones de verdad */
  if(add)D.songs=D.songs.filter(function(x){return x.title!=='Ejemplo: cómo escribir una canción'});
  D.songs.sort(function(x,y){return String(x.title).localeCompare(String(y.title),'es')});
  save();return {add:add,upd:upd};
}

/* ---------- Biblia ---------- */
var BOOKS=['Génesis','Éxodo','Levítico','Números','Deuteronomio','Josué','Jueces','Rut','1 Samuel','2 Samuel','1 Reyes','2 Reyes','1 Crónicas','2 Crónicas','Esdras','Nehemías','Ester','Job','Salmos','Proverbios','Eclesiastés','Cantares','Isaías','Jeremías','Lamentaciones','Ezequiel','Daniel','Oseas','Joel','Amós','Abdías','Jonás','Miqueas','Nahúm','Habacuc','Sofonías','Hageo','Zacarías','Malaquías','Mateo','Marcos','Lucas','Juan','Hechos','Romanos','1 Corintios','2 Corintios','Gálatas','Efesios','Filipenses','Colosenses','1 Tesalonicenses','2 Tesalonicenses','1 Timoteo','2 Timoteo','Tito','Filemón','Hebreos','Santiago','1 Pedro','2 Pedro','1 Juan','2 Juan','3 Juan','Judas','Apocalipsis'];
var ALIAS={gn:1,gen:1,ex:2,exo:2,lv:3,lev:3,nm:4,num:4,dt:5,deut:5,jos:6,jue:7,jc:7,rt:8,'1s':9,'1sam':9,'2s':10,'2sam':10,'1r':11,'1re':11,'2r':12,'2re':12,'1cr':13,'2cr':14,esd:15,neh:16,est:17,jb:18,sal:19,sl:19,salmo:19,pr:20,prov:20,ec:21,ecl:21,cnt:22,cant:22,cantar:22,is:23,isa:23,jer:24,lm:25,lam:25,ez:26,eze:26,dn:27,dan:27,os:28,jl:29,am:30,abd:31,jon:32,mi:33,miq:33,nah:34,hab:35,sof:36,hag:37,zac:38,mal:39,mt:40,mat:40,mr:41,mc:41,mar:41,lc:42,luc:42,jn:43,juan:43,hch:44,hech:44,ro:45,rom:45,'1co':46,'1cor':46,'2co':47,'2cor':47,ga:48,gal:48,ef:49,efe:49,fil:50,flp:50,col:51,'1ts':52,'1tes':52,'2ts':53,'2tes':53,'1ti':54,'1tim':54,'2ti':55,'2tim':55,tit:56,flm:57,file:57,he:58,heb:58,stg:59,sant:59,'1p':60,'1pe':60,'1ped':60,'2p':61,'2pe':61,'2ped':61,'1jn':62,'1jua':62,'2jn':63,'3jn':64,jud:65,ap:66,apoc:66,apo:66};
/* Números estándar en inglés que traen OSIS y algunos XML */
var OSIS='Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
function bookIndex(str){
  var s=noAcc(str).replace(/\s+/g,'').replace(/\./g,'');
  s=s.replace(/^(primera|primer|1ra|1a|i)(?=[a-z])/,'1').replace(/^(segunda|segundo|2da|2a|ii)(?=[a-z])/,'2').replace(/^(tercera|tercer|3ra|3a|iii)(?=[a-z])/,'3');
  if(!s)return -1;
  if(ALIAS[s])return ALIAS[s]-1;
  for(var i=0;i<BOOKS.length;i++){if(noAcc(BOOKS[i]).replace(/\s+/g,'').indexOf(s)===0)return i}
  for(i=0;i<OSIS.length;i++){if(OSIS[i].toLowerCase()===s)return i}
  return -1;
}
/* Para buscar sin tener que escribir perfecto: compara con errores (jaun → Juan, slamos → Salmos) */
function lev(a,b){if(a===b)return 0;var m=a.length,n=b.length,d=[],i,j;for(i=0;i<=m;i++)d[i]=[i];for(j=0;j<=n;j++)d[0][j]=j;
  for(i=1;i<=m;i++)for(j=1;j<=n;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n]}
function bookKey(i){return noAcc(BOOKS[i]).replace(/\s+/g,'')}
function bookGuesses(str){
  var s=noAcc(str).replace(/\s+/g,'').replace(/\./g,'');
  s=s.replace(/^(primera|primer|1ra|1a|i)(?=[a-z])/,'1').replace(/^(segunda|segundo|2da|2a|ii)(?=[a-z])/,'2').replace(/^(tercera|tercer|3ra|3a|iii)(?=[a-z])/,'3');
  if(!s)return [];
  var sc=[];
  for(var i=0;i<BOOKS.length;i++){
    var k=bookKey(i),score=99;
    if(ALIAS[s]===i+1)score=0;
    else if(k.indexOf(s)===0)score=1+(k.length-s.length)/40;
    else if(OSIS[i].toLowerCase()===s)score=1;
    else if(s.length>=3){var pre=k.slice(0,s.length),dd=pre.length===s.length?lev(s,pre):9,full=lev(s,k);var e=Math.min(dd,full);if(e<=(s.length>=5?2:1))score=2+e+Math.abs(k.length-s.length)/40}
    else if(/^\d/.test(s)===/^\d/.test(k)&&k.indexOf(s.replace(/^\d/,''))>=0&&s.length>=2)score=4;
    if(score<99)sc.push({i:i,s:score});
  }
  sc.sort(function(a,b){return a.s-b.s||a.i-b.i});
  return sc.map(function(x){return x.i});
}
/* Todo lo que pudo querer decir: [{b,c,v1,v2,label}] */
function refGuesses(q){
  var m=/^\s*((?:[123]\s*)?[^\d:]*?)\s*(\d+)?(?:\s*[:.,\s]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/.exec(q||'');
  if(!m||!m[1].trim())return [];
  return bookGuesses(m[1]).slice(0,5).map(function(b){
    var c=m[2]?+m[2]:1,v1=m[3]?+m[3]:0,v2=m[4]?+m[4]:v1;
    return {b:b,c:c,v1:v1,v2:v2,label:BOOKS[b]+' '+c+(v1?':'+v1+(v2>v1?'-'+v2:''):'')};
  });
}
function parseRef(q){
  var m=/^\s*((?:[123]\s*)?[^\d:]+?)\s*(\d+)(?:\s*[:.,\s]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/.exec(q||'');
  if(!m){var g=refGuesses(q)[0];return g||null}
  var b=bookIndex(m[1]);if(b<0){b=(bookGuesses(m[1])[0]);if(b==null)return null}
  return {b:b,c:+m[2],v1:m[3]?+m[3]:0,v2:m[4]?+m[4]:(m[3]?+m[3]:0)};
}
/* Lee Biblias en varios formatos: Zefania XML, OSIS, JSON, texto ("Juan 3:16 Porque…"), y .bib si viene como texto, gzip o zip */
function readBible(file){
  return file.arrayBuffer().then(function(buf){return unpack(new Uint8Array(buf))}).then(function(txt){
    var b=parseBibleText(txt);if(!b)throw new Error('formato');return b;
  });
}
function unpack(u){
  if(u[0]===0x1f&&u[1]===0x8b&&window.DecompressionStream)return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  if(u[0]===0x50&&u[1]===0x4b)return unzipFirst(u);
  var t=new TextDecoder('utf-8').decode(u);
  if(t.indexOf('�')>=0&&t.split('�').length>20)t=new TextDecoder('windows-1252').decode(u);
  return Promise.resolve(t);
}
function unzipFirst(u){
  var dv=new DataView(u.buffer,u.byteOffset,u.byteLength),p=0,best=null;
  while(p+30<u.length&&dv.getUint32(p,true)===0x04034b50){
    var meth=dv.getUint16(p+8,true),csz=dv.getUint32(p+18,true),nl=dv.getUint16(p+26,true),xl=dv.getUint16(p+28,true);
    var name=new TextDecoder().decode(u.subarray(p+30,p+30+nl)),st=p+30+nl+xl;
    if(!best||csz>best.csz)best={meth:meth,csz:csz,st:st,name:name};
    p=st+csz;if(!csz)break;
  }
  if(!best)return Promise.reject(new Error('zip'));
  var data=u.subarray(best.st,best.st+best.csz);
  if(best.meth===0)return Promise.resolve(new TextDecoder().decode(data));
  if(!window.DecompressionStream)return Promise.reject(new Error('zip'));
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
function parseBibleText(t){
  t=String(t||'').replace(/^﻿/,'');var s=t.trim(),books=[],j=null;
  function put(bi,c,v,text){if(bi<0||!c||!v)return;var b=books[bi]||(books[bi]={n:BOOKS[bi],ch:[]});var ch=b.ch[c-1]||(b.ch[c-1]=[]);ch[v-1]=String(text).replace(/\s+/g,' ').trim()}
  if(s[0]==='<'){
    var doc=new DOMParser().parseFromString(s,'text/xml');
    var zb=doc.getElementsByTagName('BIBLEBOOK');
    if(zb.length){[].forEach.call(zb,function(B,i){var bn=+B.getAttribute('bnumber')||i+1;[].forEach.call(B.getElementsByTagName('CHAPTER'),function(C,ci){var cn=+C.getAttribute('cnumber')||ci+1;[].forEach.call(C.getElementsByTagName('VERS'),function(V,vi){put(bn-1,cn,+V.getAttribute('vnumber')||vi+1,V.textContent)})})})}
    else{
      var vs=doc.getElementsByTagName('verse');
      [].forEach.call(vs,function(V){var id=V.getAttribute('osisID')||'',m=/^([\w]+)\.(\d+)\.(\d+)/.exec(id);if(m){put(OSIS.indexOf(m[1]),+m[2],+m[3],V.textContent)}});
      if(!vs.length){/* <book number><chapter number><verse number> */
        [].forEach.call(doc.getElementsByTagName('book'),function(B,i){var bn=+B.getAttribute('number')||i+1;[].forEach.call(B.getElementsByTagName('chapter'),function(C,ci){var cn=+C.getAttribute('number')||ci+1;[].forEach.call(C.children,function(V,vi){put(bn-1,cn,+V.getAttribute('number')||vi+1,V.textContent)})})});
      }
    }
  }else if(s[0]==='{'||s[0]==='['){
    j=JSON.parse(s);var arr=Array.isArray(j)?j:(j.books||j.libros||j.bible||[]);
    if(Array.isArray(arr))arr.forEach(function(B,i){var bi=i;var bn=B.name||B.nombre||B.n;if(bn&&arr.length!==66){var k=bookIndex(bn);if(k>=0)bi=k}(B.chapters||B.capitulos||B.c||[]).forEach(function(C,ci){(Array.isArray(C)?C:(C.verses||[])).forEach(function(V,vi){put(bi,ci+1,vi+1,typeof V==='string'?V:(V.text||V.texto||''))})})});
  }else{
    s.split(/\r?\n/).forEach(function(l){var m=/^\s*((?:[123]\s*)?[^\d\t|]+?)\s*[\t|]?\s*(\d+)\s*[:.\t|]\s*(\d+)\s*[\t|.\-]?\s+(.+)$/.exec(l);if(m)put(bookIndex(m[1]),+m[2],+m[3],m[4])});
  }
  var n=0;books.forEach(function(b){if(b)n++});
  return n?{books:books,full:j&&!Array.isArray(j)?(j.name||''):'',short:j&&!Array.isArray(j)?(j.short||''):''}:null;
}
var bibleCache={};
function loadBible(name){if(!name)return Promise.resolve(null);if(bibleCache[name])return Promise.resolve(bibleCache[name]);return IDB.get(name).then(function(b){if(b)bibleCache[name]=b;return b})}

/* =====================================================================
   CONSOLA
   ===================================================================== */
var S={rev:0,theme:'vidrio',show:'descanso',level:D.set.level,bg:{id:D.set.bg},lite:D.set.lite,text:null,textRev:0,rest:{},deck:null};
var C={tab:'canciones',item:null,cards:[],live:-1,songId:null,passage:null};
var preview=null,deckVer=0,deckDirty=false,deckNames=[];
var el={};

function restState(){return {title:D.set.restTitle,sub:D.set.restSub,logo:logoRef(API.logo()),logoK:D.set.logoK||1,mark:D.set.restMark==='permanecemos'?'permanecemos':''}}
/* Rendimiento: el logo (una imagen pesada) ya no viaja completo por el Wi-Fi en cada cambio de letra.
   Con el programa v10 o más nuevo se sube una sola vez y las pantallas lo bajan por su dirección.
   Mientras se sube, o con un programa más viejo, se manda como antes. */
var logoUp={},logoLast=null,logoKey='';
function strHash(t){var a=5381,b=52711,i,c;for(i=0;i<t.length;i++){c=t.charCodeAt(i);a=(a*33)^c;b=(b*31)^c}return (a>>>0).toString(36)+(b>>>0).toString(36)+t.length.toString(36)}
function logoRef(l){
  if(!l||!Link.srv||!Link.srv.server||!(Link.srv.server.v>=10)||!/^data:image\/[A-Za-z0-9.+-]+;base64,/.test(l.slice(0,80)))return l;
  if(l!==logoLast){logoLast=l;logoKey=strHash(l)}
  var k=logoKey,u=logoUp[k];
  if(u&&u!=='busy'&&u!=='no')return u;
  if(!u){logoUp[k]='busy';
    fetch('/api/logo',{method:'POST',headers:{'Content-Type':'text/plain'},body:l}).then(function(r){if(!r.ok)throw 0;logoUp[k]='/api/logo?h='+k;push()}).catch(function(){logoUp[k]='no'})}
  return l;
}
function push(){
  S.rev++;S.rest=restState();S.lite=D.set.lite;TFX.lite(D.set.lite);S.tz=D.set.tz||1;S.legible=D.set.legible!==false;
  var o=JSON.parse(JSON.stringify(S)),sb=songBg(liveSong);
  if(sb)o.bg=sb;
  var pre=songBg(C.item&&C.item.kind==='song'?C.item.song.id:null);if(pre&&pre.kind==='video')o.pre=pre.src;
  else{var sq=C.item&&C.item.kind==='song'?seqMedia(C.item.song):null;if(sq&&mKind(sq)==='video')o.pre=sq.url}
  /* En un grupo de Medios, las pantallas cargan antes la imagen que sigue */
  var nx=C.item&&C.item.kind==='media'&&C.mgroup&&C.live>=0?C.cards[C.live+1]:null;if(nx&&mKind(nx.m)==='image')o.nx=nx.m.url;
  Link.send(o);
  if(preview)preview.apply(o);
  drawLiveBar();drawCards(true);followAudio();drawTransport();
}

/* ===== Fondo de video por canción (etapa 3 de Taber Screens) =====
   Cada canción puede tener un video ya hecho (s.bg={url,name}) de la sección Medios. Sale mientras su letra
   está en pantalla (o en «Solo fondo»); en descanso y con la Biblia o la prédica vuelve el fondo general.
   Al elegir la canción, las pantallas cargan su video antes (o.pre) para que el cambio no trabe la letra. */
var liveSong=null;
function songById(id){return id?D.songs.filter(function(x){return x.id===id})[0]:null}
function songVideoOk(s){
  if(!s||!s.bg||!s.bg.url)return false;
  if(Link.srv)return Link.media.some(function(m){return m.url===s.bg.url});
  return localMedia.some(function(m){return m.url===s.bg.url});
}
/* ===== Video secuencia de Arpa =====
   Algunas canciones de Arpa traen su video secuencia (videoSecuencia, video, videoId). Arpa sube el archivo a /api/media
   antes de mandar el setlist y, al tocar la canción, manda {cmd:'media', id:videoId, play, pos, at} en vez de la letra:
   las pantallas pasan ese video a pantalla completa, sin sonido y sin letra. Esos videos no se dejan borrar (ver el servidor). */
function seqOf(s){return s&&s.videoSecuencia?s:null}
function seqMedia(s){if(!seqOf(s))return null;var all=mediaAll();
  var m=s.videoId?all.filter(function(m){return String(m.id)===String(s.videoId)})[0]:null;
  /* Si el id no está (Arpa mandó uno viejo), sirve el archivo con el mismo nombre que ya está en Medios */
  if(!m&&s.video)m=all.filter(function(x){return x.name===s.video})[0];
  return m||null}
/* Solo se sabe si falta con el programa y ya con la lista de archivos del servidor */
function seqMissing(s){return !!(seqOf(s)&&Link.srv&&Link.mediaOk&&!seqMedia(s))}
function seqMsg(s){return 'Falta el video de '+(s.title||'esta canción')+': dale "Traer de Arpa" para que Arpa lo vuelva a mandar'}
function seqBySong(id){return id!=null&&id!==''?D.songs.filter(function(s){return seqOf(s)&&String(s.videoId)===String(id)})[0]||null:null}
function seqTag(s){if(!seqOf(s))return null;return h('i',{class:'ts-seq',title:'Cuando Arpa toque esta canción, las pantallas pasan este video en vez de la letra'},h('b',{},'🎬 Lleva video secuencia'),s.video?h('small',{},s.video):null)}
function seqWarn(s){return seqMissing(s)?h('i',{class:'ts-seqwarn',role:'alert'},seqMsg(s)):null}
function seqWarnAll(list){var f=(list||D.songs).filter(seqMissing);if(f.length)API.toast(seqMsg(f[0])+(f.length>1?' (y '+(f.length-1)+' más)':''));return f.length}
function songBg(id){
  if(D.set.songBg===false)return null;
  var s=songById(id);if(!songVideoOk(s))return null;
  if(id===liveSong&&S.show!=='texto'&&S.show!=='fondo')return null;
  return {id:'media',src:s.bg.url,kind:/\.(jpe?g|png|webp|gif)$/i.test(s.bg.url)?'image':'video',name:s.bg.name,song:true};
}
function goCard(i){
  var c=C.cards[i];if(!c)return;C.live=i;
  if(c.kind==='media'){showMedia(c.m,false);seeLive();return}
  if(c.kind==='anuncio'){
    ensureDeck().then(function(){S.show='anuncios';prevContent='anuncios';S.deck.i=c.i;push();seeLive()});return;
  }
  S.show='texto';S.textRev++;prevContent='texto';
  liveSong=c.kind==='letra'&&C.item&&C.item.kind==='song'?C.item.song.id:null;
  if(c.kind==='letra'){S.text={kind:'letra',lines:c.lines};if(D.set.auto&&c.level)S.level=c.level}
  else S.text=c.text;
  push();seeLive();
}
function step(d){
  /* Al pasar con flechas, el borde de «elegida con clic» no se queda en la tarjeta anterior */
  var a=document.activeElement;if(a&&a.classList&&a.classList.contains('ts-cardbtn'))a.blur();
  var n=C.live+d;if(C.live<0)n=d>0?0:-1;if(n>=0&&n<C.cards.length)goCard(n)}
/* Descanso, Negro y Solo fondo: al tocarlos otra vez se vuelve a lo que estaba (la letra o los anuncios) */
var prevContent=null;
function isContent(v){return v==='texto'||v==='anuncios'||v==='media'}
function setShow(v){
  if(S.show===v){
    if(prevContent&&(prevContent==='anuncios'?S.deck:prevContent==='media'?S.media:S.text)){S.show=prevContent;if(prevContent==='texto')S.textRev++}
    else S.show='fondo';
  }else{
    if(isContent(S.show))prevContent=S.show;
    S.show=v;
  }
  push();
}
function setLevel(l){S.level=l;D.set.level=l;save();push()}

var deckThumbs=[],deckSkipped=0,deckT=0,deckBusy=null;
function ensureDeck(){
  if(S.deck&&!deckDirty)return Promise.resolve();
  if(deckBusy)return deckBusy;
  deckBusy=API.deck().then(function(d){
    deckVer++;deckDirty=false;deckNames=d.names;deckThumbs=d.thumbs||[];deckSkipped=d.skipped||0;
    var i=S.deck?Math.min(S.deck.i||0,Math.max(0,d.count-1)):0;
    S.deck={ver:deckVer,i:i,auto:d.auto,secs:d.secs};
    if(preview)preview.setDeck(deckVer,d.html,{lite:true});
    return Link.sendDeck(deckVer,d.html,{auto:d.auto,secs:d.secs,lite:D.set.lite});
  }).then(function(){deckBusy=null},function(e){deckBusy=null;throw e});
  return deckBusy;
}
/* Los anuncios se mandan solos a las pantallas: al abrir y cada vez que alguien los cambia */
function refreshDeck(){
  deckDirty=true;
  ensureDeck().then(function(){
    push();
    if(C.item&&C.item.kind==='deck')openDeck();
    if(C.tab==='anuncios'&&el.lib&&document.body.classList.contains('ts-mode'))drawLib();
  }).catch(function(){});
}
function scheduleDeck(ms){clearTimeout(deckT);deckT=setTimeout(refreshDeck,ms==null?1500:ms)}

/* ---------- Armado de la consola ---------- */
function build(){
  var wrap=h('section',{class:'ts-console',id:'tsConsole',hidden:true,'aria-label':'Pantallas'});
  el.lib=h('aside',{class:'u-box ts-lib'});
  el.mid=h('main',{class:'u-box ts-mid'});
  el.side=h('aside',{class:'u-box ts-side'});
  wrap.appendChild(el.lib);wrap.appendChild(el.mid);wrap.appendChild(el.side);
  $('.u-app').appendChild(wrap);
  /* Interruptor Anuncios / Pantallas en la barra de arriba */
  var seg=h('div',{class:'ts-seg',role:'tablist','aria-label':'Modo'},
    h('button',{type:'button',role:'tab','data-m':'anuncios','aria-selected':'true',onclick:function(){setMode('anuncios')}},'Anuncios'),
    h('button',{type:'button',role:'tab','data-m':'redes','aria-selected':'false',onclick:function(){setMode('redes')}},'Redes'),
    h('button',{type:'button',role:'tab','data-m':'pantallas','aria-selected':'false',onclick:function(){setMode('pantallas')}},'Pantallas'));
  var brand=$('.u-brand');brand.parentNode.insertBefore(seg,brand.nextSibling);
  /* Lenguaje de diseño: siempre visible, vale para Anuncios, Redes y Pantallas */
  el.theme=h('select',{class:'u-sel ts-themesel',id:'tsTheme','aria-label':'Lenguaje de diseño',onchange:function(e){TS_syncTheme(e.target.value,'barra')}},
    h('option',{value:'vidrio'},'Vidrio estelar'),h('option',{value:'resplandor'},'Resplandor'),h('option',{value:'permanecemos'},'Permanecemos'),h('option',{value:'firmes'},'Firmes en Jesús'));
  el.theme.value=API.theme();
  seg.parentNode.insertBefore(h('label',{class:'ts-themebox',for:'tsTheme'},h('span',{},'Diseño'),el.theme),seg.nextSibling);
  var homeBtn=h('button',{class:'u-btn sm th-homebtn',type:'button','aria-label':'Volver al menú de inicio',onclick:function(){openHome()}},'Inicio');
  brand.parentNode.insertBefore(homeBtn,brand);
  el.guideBtn=h('button',{class:'u-btn',type:'button',onclick:function(){openGuide(document.body.classList.contains('ts-mode')?2:0)}},'Guía');
  $('.u-actions').insertBefore(el.guideBtn,$('.u-actions').firstChild);
  /* Arpa siempre a la vista en Pantallas: dice si está conectada y lleva a su panel */
  el.arpaBtn=h('button',{class:'u-btn ts-arpachip',type:'button',onclick:function(){goArpa()}});
  $('.u-actions').insertBefore(el.arpaBtn,el.guideBtn);
  ['bExport','bPresent'].forEach(function(id){var b=document.getElementById(id);if(b)b.hidden=true});
  document.body.classList.add('cv','u50');
  /* modo claro u oscuro de la interfaz (se guarda en este navegador) */
  var dkOn=false;try{dkOn=localStorage.getItem('taber-ui-oscuro')==='1'}catch(e){}
  function drawDk(){document.body.classList.toggle('u50d',dkOn);el.dkBtn.setAttribute('aria-pressed',dkOn?'true':'false');el.dkBtn.title=dkOn?'Cambiar a modo claro':'Cambiar a modo oscuro';
    el.dkBtn.innerHTML=(dkOn?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>Claro':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>Oscuro')}
  el.dkBtn=h('button',{class:'u-btn u-modebtn',type:'button',onclick:function(){dkOn=!dkOn;try{localStorage.setItem('taber-ui-oscuro',dkOn?'1':'0')}catch(e){}drawDk()}});
  $('.u-actions').insertBefore(el.dkBtn,$('.u-actions').firstChild);drawDk();
  buildSide();drawLib();drawCards();
  document.addEventListener('keydown',keys);
}
/* Anuncios usa esto para abrir Redes con un anuncio («Historia o post») */
window.TS_setMode=function(m){setMode(m)};
var modeWas=null;
function setMode(m){
  var on=m==='pantallas',rd=m==='redes';
  [].forEach.call(document.querySelectorAll('.ts-seg button'),function(b){b.setAttribute('aria-selected',b.getAttribute('data-m')===m?'true':'false')});
  $('.u-cols').hidden=on||rd;$('#tsConsole').hidden=!on;$('#pname').hidden=on||rd;
  [].forEach.call(document.querySelectorAll('.u-actions .u-btn'),function(b){b.hidden=(b.id==='bExport'||b.id==='bPresent')?true:b===el.dkBtn?false:b===el.arpaBtn?!on:b===el.guideBtn?rd:(on||rd)});
  if(window.RD)RD.show(rd);
  TFX.glide('modo',$('.ts-seg button[data-m="'+m+'"]'));
  if(modeWas!==m){if(modeWas)TFX.enter($(on?'#tsConsole':rd?'#rdStudio':'.u-cols').children,{y:10,step:30,dur:260});modeWas=m}
  $('.u-brand small').textContent=on?'Pantallas y prédica':rd?'Historias, posts y portadas':'Creador de diapositivas';
  document.body.classList.toggle('ts-mode',on);document.body.classList.toggle('rd-mode',rd);
  document.body.classList.toggle('cv',!on);if(!on&&!rd)setTimeout(function(){window.dispatchEvent(new Event('resize'))},0);
  if(on&&!preview){var pvIn=document.createElement('div');el.pv.appendChild(pvIn);preview=OUTM.Out(pvIn,{preview:true});preview.apply(Object.assign({},S,{rest:restState()}))}
  if(on){drawLib();drawCards();if(deckDirty||!S.deck)scheduleDeck(0);setTimeout(leadIntro,400)}
}

function keys(e){
  if(!document.body.classList.contains('ts-mode')||e.defaultPrevented)return;
  var t=e.target,tag=t&&t.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||t&&t.isContentEditable)return;
  if(document.querySelector('.u-modal:not(.bye),.ts-menu'))return;
  var k=e.key;
  if(['ArrowRight','ArrowDown','PageDown',' '].indexOf(k)>=0){e.preventDefault();manualTake();step(1)}
  else if(['ArrowLeft','ArrowUp','PageUp'].indexOf(k)>=0){e.preventDefault();manualTake();step(-1)}
  else if(k==='b'||k==='B'){setShow('negro')}
  else if(k==='d'||k==='D'){setShow('descanso')}
  else if(k==='c'||k==='C'||k==='Escape'){setShow('fondo')}
  else if(/^[1-6]$/.test(k)){setLevel(+k)}
}

/* ---------- Columna derecha: en vivo, controles y conexión ---------- */
function buildSide(){
  el.pv=h('div',{class:'ts-pv'});
  el.liveBar=h('div',{class:'ts-livebar'});
  var stepB=function(d,lab,p){var b=h('button',{type:'button',class:'ts-step','aria-label':lab,title:lab,onclick:function(){manualTake();step(d);b.blur()}});b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>';return b};
  el.prevB=stepB(-1,'Pantalla anterior (←)','m14 6-6 6 6 6');el.nextB=stepB(1,'Pantalla siguiente (→)','m10 6 6 6-6 6');
  el.conn=h('div',{class:'ts-connbox'});
  el.arpa=h('div',{class:'ts-arpabox'});
  el.lead=h('div',{class:'ts-lead',hidden:true,role:'status','aria-live':'polite'});
  var big=function(v,lab,key){return h('button',{class:'ts-big','data-v':v,'data-lab':lab,type:'button',onclick:function(e){setShow(v);if(e.currentTarget.blur)e.currentTarget.blur()}},h('b',{},lab),h('small',{},key))};
  el.bigs=h('div',{class:'ts-bigs'},big('descanso','Descanso','D'),big('negro','Negro','B'),big('fondo','Solo fondo','C'));
  el.levels=h('div',{class:'ts-levels',role:'group','aria-label':'Intensidad'},LEVELS.map(function(n,i){return h('button',{type:'button','data-l':i+1,title:n+' (tecla '+(i+1)+')',onclick:function(e){setLevel(i+1);if(e.currentTarget.blur)e.currentTarget.blur()}},h('b',{},String(i+1)),h('small',{},n))}));
  var auto=h('label',{class:'u-chk'},h('input',{type:'checkbox',checked:D.set.auto,onchange:function(e){D.set.auto=e.target.checked;save()}}),'La intensidad sigue a cada sección de la canción');
  el.bgs=h('div',{class:'ts-bgs'});
  var mediaIn=h('input',{type:'file',accept:'image/*,video/*',hidden:true,onchange:function(e){var f=e.target.files[0];if(!f)return;API.toast('Cargando '+f.name+'…');Link.upload(f).then(function(url){S.bg={id:'media',src:url,kind:/^video/.test(f.type)?'video':'image',name:f.name};D.set.bg='resplandor';drawBgs();push()}).catch(function(){API.toast('No se pudo cargar el archivo.')});e.target.value=''}});
  el.mediaIn=mediaIn;
  var tzOut=h('output',{},Math.round((D.set.tz||1)*100)+'%'),tzT=0;
  var tzIn=h('input',{type:'range',class:'u-rng',id:'ts-tz',min:.6,max:1.6,step:.05,value:D.set.tz||1,oninput:function(e){D.set.tz=+e.target.value;tzOut.textContent=Math.round(e.target.value*100)+'%';save();clearTimeout(tzT);tzT=setTimeout(push,200)}});
  el.tzBox=h('div',{class:'u-field'},h('label',{for:'ts-tz'},'Tamaño de la letra ',tzOut),tzIn,h('p',{class:'ts-hint'},'Canciones, Biblia y prédica. Si una pantalla tiene mucho texto, igual se acomoda sola para que quepa.'),
    h('label',{class:'u-chk'},h('input',{type:'checkbox',checked:D.set.legible!==false,onchange:function(e){D.set.legible=e.target.checked;save();push()}}),'Letra más legible (sombra detrás del texto)'));
  var lite=h('label',{class:'u-chk'},h('input',{type:'checkbox',checked:D.set.lite,onchange:function(e){D.set.lite=e.target.checked;save();push()}}),'Modo ligero (para computadoras lentas)');
  var restT=h('input',{class:'u-in',type:'text',value:D.set.restTitle,oninput:function(e){D.set.restTitle=e.target.value;save();clearTimeout(restT._t);restT._t=setTimeout(push,400)}});
  var restS=h('input',{class:'u-in',type:'text',value:D.set.restSub,oninput:function(e){D.set.restSub=e.target.value;save();clearTimeout(restS._t);restS._t=setTimeout(push,400)}});
  el.transport=transport();
  /* «En vivo» queda fijo arriba; los ajustes van en pestañas debajo, así nunca se pierde de vista la pantalla */
  var SIDE_TABS=[['letra','Letra'],['fondo','Fondo'],['descanso','Descanso'],['arpa','Arpa'],['pantallas','Pantallas']];
  el.sideTabs=h('div',{class:'ts-stabs',role:'tablist','aria-label':'Ajustes'},SIDE_TABS.map(function(x){
    return h('button',{type:'button',role:'tab','data-k':x[0],onclick:function(){sideTab(x[0])}},x[1])}));
  el.side.appendChild(h('div',{class:'ts-sec ts-livesec'},h('h2',{class:'u-h'},'En vivo'),el.lead,el.pv,h('div',{class:'ts-liverow'},el.prevB,el.liveBar,el.nextB),el.transport,el.bigs,el.sideTabs));
  el.arpaSec=h('div',{class:'ts-sec ts-arpasec',id:'tsArpa','data-tab':'arpa'},h('h2',{class:'u-h'},'Arpa'),el.arpa);
  el.side.appendChild(el.arpaSec);
  el.side.appendChild(h('div',{class:'ts-sec','data-tab':'letra'},h('h2',{class:'u-h'},'Intensidad'),el.levels,auto));
  el.side.appendChild(h('div',{class:'ts-sec','data-tab':'letra'},h('h2',{class:'u-h'},'Tamaño'),el.tzBox));
  var songBgChk=h('label',{class:'u-chk'},h('input',{type:'checkbox',checked:D.set.songBg!==false,onchange:function(e){D.set.songBg=e.target.checked;save();push()}}),'Usar el video de fondo de cada canción');
  el.side.appendChild(h('div',{class:'ts-sec','data-tab':'fondo'},h('h2',{class:'u-h'},'Fondo'),el.bgs,mediaIn,songBgChk,lite));
  el.side.appendChild(h('div',{class:'ts-sec','data-tab':'descanso'},h('h2',{class:'u-h'},'Pantalla de descanso'),
    h('div',{class:'u-field'},h('span',{class:'u-lab'},'Logo'),h('div',{class:'ts-row wrap'},[['','De la iglesia'],['permanecemos','Permanecemos (con movimiento)']].map(function(o){
      return h('button',{type:'button',class:'u-btn sm'+((D.set.restMark||'')===o[0]?' pri':''),onclick:function(e){D.set.restMark=o[0];save();push();
        [].forEach.call(e.currentTarget.parentNode.children,function(b){b.classList.remove('pri')});e.currentTarget.classList.add('pri')}},o[1])}))),
    h('div',{class:'u-field'},h('span',{class:'u-lab'},'Título'),restT),h('div',{class:'u-field'},h('span',{class:'u-lab'},'Debajo'),restS),
    (function(){var out=h('output',{},Math.round((D.set.logoK||1)*100)+'%'),t=0;
      return h('div',{class:'u-field'},h('label',{for:'ts-lk'},'Tamaño del logo ',out),h('input',{type:'range',class:'u-rng',id:'ts-lk',min:.5,max:1.4,step:.05,value:D.set.logoK||1,
        oninput:function(e){D.set.logoK=+e.target.value;out.textContent=Math.round(e.target.value*100)+'%';save();clearTimeout(t);t=setTimeout(push,200)}}))})(),
    h('p',{class:'ts-hint'},'Sale en vez del negro entre canciones. El logo es lo principal; el título y el texto de abajo pueden quedar vacíos. Usa el logo de Ajustes en Anuncios.')));
  el.side.appendChild(h('div',{class:'ts-sec','data-tab':'pantallas'},h('h2',{class:'u-h'},'Pantallas'),el.conn));
  sideTab(sideTabK());
  drawBgs();drawLiveBar();drawTransport();
  Link.on(drawConn);drawConn();
  Link.on(drawArpa);drawArpa();
}
function drawBgs(){
  el.bgs.innerHTML='';
  BGS.forEach(function(b){
    var on=S.bg&&S.bg.id===b.id;
    el.bgs.appendChild(h('button',{type:'button',class:'ts-bg','data-bg':b.id,'aria-pressed':on?'true':'false',title:b.desc,onclick:function(){
      if(b.id==='media'){el.mediaIn.click();return}
      S.bg={id:b.id};D.set.bg=b.id;save();drawBgs();push()}},h('i',{class:'sw bg-'+b.id}),h('span',{},b.id==='media'&&S.bg&&S.bg.id==='media'?(S.bg.name||b.name):b.name)));
  });
}
function drawLiveBar(){
  if(!el.liveBar)return;
  var txt={texto:'Texto en pantalla',media:'Imagen o video',anuncios:'Anuncios',descanso:'Descanso',negro:'Negro',fondo:'Solo el fondo'}[S.show]||'';
  var lc=C.cards[C.live],what=S.show==='texto'&&lc&&lc.kind==='verso'?' · '+lc.label:S.show==='texto'&&lc&&lc.kind==='letra'?' · '+lc.label:'';
  el.liveBar.textContent=txt+what+' · '+LEVELS[(S.level||3)-1]+(isContent(S.show)||!prevContent?'':' · Toca el botón otra vez para volver');
  el.prevB.disabled=!(C.live>0);el.nextB.disabled=!C.cards.length||C.live>=C.cards.length-1;
  [].forEach.call(el.bigs.children,function(b){
    var on=b.getAttribute('data-v')===S.show,back=on&&prevContent&&(prevContent==='anuncios'?S.deck:prevContent==='media'?S.media:S.text);
    b.setAttribute('aria-pressed',on?'true':'false');
    b.querySelector('b').textContent=back?(prevContent==='anuncios'?'← Volver a anuncios':prevContent==='media'?'← Volver al video':'← Volver a la letra'):b.getAttribute('data-lab');
  });
  [].forEach.call(el.levels.children,function(b){b.setAttribute('aria-pressed',+b.getAttribute('data-l')===S.level?'true':'false')});
}
function drawConn(){
  if(!el.conn)return;
  el.conn.innerHTML='';
  var n=Link.count();
  if(Link.srv){
    var ip=(Link.srv.ips||[])[0];
    el.conn.appendChild(h('p',{class:'ts-state '+(n?'ok':'')},n?('✓ '+n+(n===1?' pantalla conectada':' pantallas conectadas')):'Esperando pantallas…'));
    if(ip)el.conn.appendChild(h('div',{class:'ts-url'},h('small',{},'Dirección para las pantallas'),h('b',{},'http://'+ip+':'+Link.srv.port)));
    el.conn.appendChild(h('div',{class:'ts-url'},h('small',{},'OBS en esta computadora (letras con fondo transparente)'),h('b',{},'http://localhost:'+Link.srv.port+'/obs')));
  }else{
    el.conn.appendChild(h('p',{class:'ts-state '+(n?'ok':'')},n?('✓ '+n+(n===1?' ventana de pantalla abierta':' ventanas de pantalla abiertas')):'Ninguna pantalla abierta'));
  }
  el.conn.appendChild(h('div',{class:'ts-row'},
    h('button',{class:'u-btn pri sm',type:'button',onclick:function(){Link.openWindow('pantalla')}},'Abrir pantalla'),
    h('button',{class:'u-btn sm',type:'button',onclick:function(){openGuide(2)}},'Guía de conexión')));
}

/* ---------- Arpa: estado, última orden y ajustes, siempre a la vista ---------- */
var arpaLog=null;/* {t, txt, off} última orden que llegó */
function arpaAgo(t){var s=Math.round((Date.now()-t)/1000);return s<5?'ahora':s<60?'hace '+s+' s':s<3600?'hace '+Math.round(s/60)+' min':'hace más de una hora'}
function drawArpa(){
  var on=!!(Link.srv&&Link.arpa),off=!!D.set.arpaOff;
  drawLead();if(on)setTimeout(leadIntro,400);
  if(el.arpaBtn){
    el.arpaBtn.className='u-btn ts-arpachip'+(on?(off?' warn':' ok'):'');
    el.arpaBtn.title=on?(off?'Arpa está conectada, pero tú pasas la letra: Taber no le hace caso':'Arpa está conectada y pasa la letra sola'):'Arpa no está conectada';
    el.arpaBtn.innerHTML='';
    el.arpaBtn.appendChild(h('i',{'aria-hidden':'true'}));
    el.arpaBtn.appendChild(document.createTextNode(on?(off?'Tú pasas la letra':'Arpa pasa la letra'):'Arpa sin conectar'));
  }
  if(!el.arpa)return;
  var A=el.arpa;A.innerHTML='';
  A.appendChild(h('div',{class:'ts-arpacard'+(on?(off?' warn':' ok'):'')},h('i',{'aria-hidden':'true'}),
    h('div',{},h('b',{},on?(off?'Conectada, pero tú pasas la letra':'Arpa conectada: ella pasa la letra'):'Arpa no está conectada'),
      h('small',{},!Link.srv?'Arpa solo se conecta cuando Taber está abierto desde el programa Taber Screens.':on?(off?'Las órdenes de Arpa llegan pero no se usan. Para que Arpa vuelva a pasar la letra, toca «Volver a seguir a Arpa» arriba, en En vivo.':'Arpa puede cambiar letras, secciones, intensidad, Biblia y videos.'):'Abre Arpa en la compu de alabanza y conéctala a esta dirección.'))));
  if(Link.srv&&!on){var ip=(Link.srv.ips||[])[0];if(ip)A.appendChild(h('div',{class:'ts-url'},h('small',{},'Dirección para Arpa'),h('b',{},'http://'+ip+':'+Link.srv.port)))}
  if(arpaLog)A.appendChild(h('p',{class:'ts-hint ts-arpalast'},(arpaLog.off?'Llegó (sin usar): ':'Última orden: '),h('b',{},arpaLog.txt),' · '+arpaAgo(arpaLog.t)));
  A.appendChild(h('label',{class:'u-chk'},h('input',{type:'checkbox',checked:!off,onchange:function(e){D.set.arpaOff=!e.target.checked;save();drawArpa()}}),'Hacer caso a lo que mande Arpa'));
  var snd=h('select',{class:'u-sel','aria-label':'Sonido de los videos',onchange:function(e){D.set.maudio=e.target.value;save();if(C.tab==='media')drawLib();if(typeof drawTransport==='function')drawTransport()}},
    [['arpa','Sonido de videos: desde Arpa'],['aqui','Sonido de videos: desde esta compu'],['no','Videos sin sonido']].map(function(o){return h('option',{value:o[0],selected:(D.set.maudio||'arpa')===o[0]?'':null},o[1])}));
  A.appendChild(snd);
  var fin=h('input',{type:'file',accept:'.json',hidden:true,onchange:function(e){var f=e.target.files[0];if(!f)return;f.text().then(function(t){var r=arpaImport(JSON.parse(t),f.name);if(C.tab==='canciones')drawLib();drawCards();API.toast(arpaMsg(r))}).catch(function(){API.toast('Ese archivo no es de Arpa (setlist.json o canciones-arpa.json).')});e.target.value=''}});
  A.appendChild(h('div',{class:'ts-row wrap'},
    h('button',{class:'u-btn sm',type:'button',title:'setlist.json de la carpeta Stageline, o canciones-arpa.json',onclick:function(){fin.click()}},'Traer canciones de Arpa'),
    h('button',{class:'u-btn sm',type:'button',onclick:arpaHelp},'¿Cómo conectar Arpa?'),fin));
}
/* ---------- ¿Quién pasa la letra? Arpa o el equipo ----------
   Con Arpa conectada, arriba de la vista en vivo sale un recuadro que lo dice siempre:
   verde «Arpa está pasando la letra» o amarillo «Tú estás pasando la letra», con un botón grande para cambiar.
   Si alguien pasa una pantalla de la canción a mano (clic o flechas) mientras Arpa la pasa, Taber toma el control solo,
   porque si no Arpa le cambiaría la letra a la siguiente orden. Es lo mismo que la casilla «Hacer caso a lo que mande Arpa» (D.set.arpaOff). */
function arpaLive(){return !!(Link.srv&&Link.arpa)}
function arpaLeads(){return arpaLive()&&!D.set.arpaOff}
function setArpaLead(on,auto){
  D.set.arpaOff=!on;if(!on)arpaStop();save();drawArpa();
  API.toast(on?'Listo: Arpa vuelve a pasar la letra. Se acomoda cuando Arpa mande la siguiente sección.':
    auto?'Tomaste el control: ahora tú pasas la letra. Para que Arpa la vuelva a pasar, toca «Volver a seguir a Arpa».':'Listo: ahora tú pasas la letra. Arpa ya no la cambia.');
}
/* Pasar a mano una pantalla de la canción mientras Arpa la pasa = tomar el control */
function manualTake(c){
  if(!arpaLeads()||!C.item||C.item.kind!=='song')return;
  if(c&&c.kind!=='letra')return;
  setArpaLead(false,true);
}
function drawLead(){
  var L=el.lead;if(!L)return;
  L.innerHTML='';L.hidden=!arpaLive();if(L.hidden)return;
  var lead=!D.set.arpaOff;
  L.className='ts-lead '+(lead?'ok':'warn');
  L.appendChild(h('div',{class:'ts-leadtx'},
    h('b',{},lead?'Arpa está pasando la letra':'Tú estás pasando la letra'),
    h('small',{},lead?'Si la letra va con lo que se canta, no toques nada. Si no cuadra, toma el control y pásala tú.':'Arpa ya no cambia nada en las pantallas. Pasa la letra con clic en cada pantalla o con las flechas.')));
  L.appendChild(h('div',{class:'ts-leadacts'},
    h('button',{class:'u-btn ts-leadbtn'+(lead?' pri':''),type:'button',onclick:function(e){setArpaLead(!lead);if(e.currentTarget.blur)e.currentTarget.blur()}},lead?'Tomar el control: la paso yo':'Volver a seguir a Arpa'),
    h('button',{class:'u-btn sm ts-leadhelp',type:'button',title:'Cómo funciona',onclick:leadHelp},'¿Cómo?')));
}
function leadHelp(){
  var close=API.dlg('Las letras y Arpa',h('div',{},
    h('p',{},'Cuando Arpa está conectada, ella pasa la letra sola, al ritmo de la canción. Tú solo miras que vaya bien.'),
    h('ol',{class:'ts-steps'},
      h('li',{},'Mira la vista ',h('b',{},'En vivo'),'. Si la letra va con lo que se está cantando, ',h('b',{},'no toques nada'),'.'),
      h('li',{},'Si no cuadra (va adelantada, atrasada o en otra parte de la canción), toca ',h('b',{},'Tomar el control: la paso yo'),'. Está arriba de la vista En vivo.'),
      h('li',{},'Desde ahí tú pasas la letra: haz clic en la pantalla que toca, en el centro, o usa las flechas del teclado.'),
      h('li',{},'Si pasas una pantalla de la canción a mano mientras Arpa la pasa, Taber toma el control solo y te avisa.'),
      h('li',{},'Para que Arpa vuelva a pasarla, toca ',h('b',{},'Volver a seguir a Arpa'),'. La letra se acomoda cuando Arpa mande la siguiente sección.')),
    h('p',{class:'ts-hint'},'Arriba siempre ves quién pasa la letra: verde «Arpa pasa la letra» o amarillo «Tú pasas la letra». Mientras tú tienes el control, Taber no hace caso a nada de lo que mande Arpa (tampoco videos, Biblia ni descanso).')),
    [h('button',{class:'u-btn pri',type:'button',onclick:function(){close()}},'Entendido')],true);
}
/* La primera vez que Arpa se conecta en esta computadora, se explica sola */
var LEAD_SEEN='taber-arpa-letra-guia';
function leadIntro(){
  if(!arpaLive()||!document.body.classList.contains('ts-mode')||document.querySelector('.u-modal:not(.bye)'))return;
  try{if(localStorage.getItem(LEAD_SEEN))return;localStorage.setItem(LEAD_SEEN,'1')}catch(e){return}
  leadHelp();
}
function sideTabK(){try{return localStorage.getItem('taber-side-tab')||'letra'}catch(e){return 'letra'}}
function sideTab(k){
  if(!el.side)return;var was=el.sideWas;el.sideWas=k;try{localStorage.setItem('taber-side-tab',k)}catch(e){}
  [].forEach.call(el.side.querySelectorAll('[data-tab]'),function(s){s.hidden=s.getAttribute('data-tab')!==k});
  [].forEach.call(el.sideTabs.children,function(b){b.setAttribute('aria-selected',b.getAttribute('data-k')===k?'true':'false');if(b.getAttribute('data-k')===k)TFX.glide('lado',b)});
  if(was&&was!==k)TFX.enter(el.side.querySelectorAll('[data-tab="'+k+'"]'),{y:6});
}
function goArpa(){
  if(!document.body.classList.contains('ts-mode'))setMode('pantallas');
  if(!el.arpaSec)return;
  sideTab('arpa');
  var sc=el.arpaSec.parentNode;while(sc&&sc!==document.body&&!(sc.scrollHeight>sc.clientHeight&&/(auto|scroll)/.test(getComputedStyle(sc).overflowY)))sc=sc.parentNode;
  if(sc&&sc!==document.body)sc.scrollTo({top:sc.scrollTop+el.arpaSec.getBoundingClientRect().top-sc.getBoundingClientRect().top,behavior:'smooth'});
  el.arpaSec.classList.remove('flash');void el.arpaSec.offsetWidth;el.arpaSec.classList.add('flash');
}
function arpaHelp(){
  var ip=Link.srv&&(Link.srv.ips||[])[0],dir=ip?'http://'+ip+':'+Link.srv.port:'la dirección que sale en Pantallas';
  var close=API.dlg('Conectar Arpa',h('div',{},
    h('ol',{class:'ts-steps'},
      h('li',{},'En esta computadora, abre Taber con ',h('b',{},'ABRIR TABER SCREENS'),' (el programa, no la página de internet).'),
      h('li',{},'Las dos computadoras tienen que estar en la misma red Wi‑Fi.'),
      h('li',{},'En Arpa, en la parte de Taber Screens, pon esta dirección: ',h('b',{},dir),'.'),
      h('li',{},'Cuando se conecte, arriba sale ',h('b',{},'Arpa pasa la letra'),' en verde.'),
      h('li',{},'Si la letra no cuadra, toca ',h('b',{},'Tomar el control: la paso yo'),' (arriba de la vista En vivo) y pásala tú.')),
    h('p',{class:'ts-hint'},'Arpa puede cambiar la canción y la sección, la intensidad, el descanso, la Biblia y los videos. El sonido de los videos sale de Arpa, por la consola de audio.')),
    [h('button',{class:'u-btn pri',type:'button',onclick:function(){close()}},'Entendido')],true);
}
setInterval(function(){if(arpaLog&&document.body.classList.contains('ts-mode'))drawArpa()},30000);

/* ---------- Columna izquierda: biblioteca ---------- */
/* Botones verticales grandes: cada uno dice qué se proyecta desde ahí */
var LIBTABS=[
  ['canciones','Canciones','Letras por sección','<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
  ['biblia','Biblia','Busca un pasaje','<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2.5Z"/><path d="M12 7v6M9 10h6"/>'],
  ['predica','Diapositivas','Prédica: puntos y versos','<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'],
  ['anuncios','Anuncios','Los que armaste en Anuncios','<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1Z"/><path d="M16 9a3 3 0 0 1 0 6M19 6a7 7 0 0 1 0 12"/>'],
  ['media','Medios','Imágenes y videos','<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/>']
];
var tabWas=null;
/* En teléfono las columnas van una debajo de otra: lo que se acaba de abrir se sube a la vista */
function midTop(){if(window.innerWidth<=980&&el.mid)el.mid.scrollIntoView({block:'start',behavior:TFX.on()?'smooth':'auto'})}
function drawLib(){
  var L=el.lib,same=tabWas===C.tab,sc=L.scrollTop,keep=keepFocus(L);L.innerHTML='';
  L.appendChild(h('p',{class:'ts-navq'},'¿Qué vas a proyectar?'));
  L.appendChild(h('div',{class:'ts-nav',role:'tablist'},LIBTABS.map(function(t){var ic=h('span',{class:'ts-navi','aria-hidden':'true'});ic.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+t[3]+'</svg>';return h('button',{class:'ts-navb',role:'tab',type:'button','aria-selected':C.tab===t[0]?'true':'false',onclick:function(){C.tab=t[0];drawLib();if(t[0]==='anuncios'){if(deckNames.length)openDeck();else refreshDeck()}if(t[0]==='media')openMedia();if(t[0]==='media'||t[0]==='anuncios')midTop()}},ic,h('span',{class:'ts-navt'},h('b',{},t[1]),h('small',{},t[2])))})));
  var body=h('div',{class:'ts-libbody'});L.appendChild(body);
  ({canciones:libSongs,biblia:libBible,predica:libSermon,anuncios:libDeck,media:libMedia})[C.tab](body);
  if(same)L.scrollTop=sc;keep();
  TFX.glide('lib',L.querySelector('.ts-navb[aria-selected="true"]'));
  if(!same){if(tabWas)TFX.enter(body.children,{y:6,step:16,max:8});tabWas=C.tab}
}
function libSongs(b){
  var q=h('input',{class:'u-in',type:'search',placeholder:'Buscar canción','data-keep':'q',value:C.q||'',oninput:function(e){C.q=e.target.value;list()}});
  var ul=h('ol',{class:'ts-list'});
  function list(){
    ul.innerHTML='';var f=noAcc(C.q||'');
    D.songs.filter(function(s){return !f||noAcc(s.title+' '+s.lyrics).indexOf(f)>=0}).forEach(function(s){
      ul.appendChild(h('li',{},h('button',{type:'button',class:'ts-li','aria-current':C.songId===s.id?'true':'false',onclick:function(){selectSong(s.id)}},h('b',{},s.title||'Sin título'),h('small',{},(s.artist?s.artist+' · ':'')+parseSong(s).length+' pantallas'+(songVideoOk(s)?' · con video':'')),seqTag(s),seqWarn(s))));
    });
    if(!ul.children.length)ul.appendChild(h('li',{class:'ts-empty'},'No hay canciones con ese nombre.'));
  }
  list();
  b.appendChild(hoyBox());
  var file=h('input',{type:'file',accept:'.txt,text/plain',multiple:true,hidden:true,onchange:function(e){
    var fs=[].slice.call(e.target.files);Promise.all(fs.map(function(f){return f.text().then(function(t){return {id:uid(),title:f.name.replace(/\.[^.]+$/,''),lyrics:t,levels:{}}})})).then(function(arr){arr.forEach(function(s){D.songs.push(s)});save();drawLib();API.toast(arr.length+(arr.length===1?' canción agregada':' canciones agregadas'))});e.target.value=''}});
  b.appendChild(q);b.appendChild(ul);
  var arpaIn=h('input',{type:'file',accept:'.json',hidden:true,onchange:function(e){var f=e.target.files[0];if(!f)return;f.text().then(function(t){var r=arpaImport(JSON.parse(t),f.name);drawLib();API.toast(arpaMsg(r))}).catch(function(){API.toast('Ese archivo no es de Arpa (setlist.json o canciones-arpa.json).')});e.target.value=''}});
  b.appendChild(h('div',{class:'ts-row wrap'},h('button',{class:'u-btn pri sm',type:'button',onclick:function(){editSong(null)}},'+ Añadir canción'),h('button',{class:'u-btn sm',type:'button',onclick:function(){file.click()}},'Importar .txt'),h('button',{class:'u-btn sm',type:'button',title:'setlist.json de la carpeta Stageline, o canciones-arpa.json',onclick:function(){arpaIn.click()}},'Traer de Arpa'),file,arpaIn));
  b.appendChild(h('p',{class:'ts-hint'},'Líneas por pantalla: ',h('select',{class:'u-sel ts-mini',onchange:function(e){D.set.lines=+e.target.value;save();if(C.songId)selectSong(C.songId);drawLib()}},[1,2,3,4].map(function(n){return h('option',{value:n,selected:D.set.lines===n?'':null},String(n))}))));
}
function hoyWhen(at){
  if(!at)return '';var d=new Date(at),now=new Date();
  var same=d.toDateString()===now.toDateString();
  return same?'hoy, '+d.toLocaleTimeString('es',{hour:'numeric',minute:'2-digit'}):d.toLocaleDateString('es',{weekday:'short',day:'numeric',month:'short'});
}
function hoyBox(){
  var list=hoySongs(),box=h('section',{class:'ts-hoy','aria-label':'Setlist de hoy'});
  box.appendChild(h('div',{class:'ts-hoyh'},h('b',{},'Setlist de hoy'),
    list.length?h('small',{},(D.hoy.src==='arpa'?'De Arpa':'Elegido aquí')+' · '+hoyWhen(D.hoy.at)):null));
  if(list.length){
    box.appendChild(h('ol',{class:'ts-hoyl'},list.map(function(s,i){
      return h('li',{},h('button',{type:'button',class:'ts-hoyb','aria-current':C.songId===s.id?'true':'false',onclick:function(){selectSong(s.id)}},h('span',{},String(i+1)),h('span',{class:'ts-hoyt'},h('b',{},s.title||'Sin título'),seqTag(s),seqWarn(s))))})));
  }else box.appendChild(h('p',{class:'ts-hint'},'Cuando Arpa mande el setlist, las alabanzas salen aquí. También puedes elegirlas tú.'));
  box.appendChild(h('div',{class:'ts-row wrap'},
    list.length?h('button',{class:'u-btn pri sm',type:'button',onclick:hoyTeam},'Letras para el equipo'):null,
    h('button',{class:'u-btn sm',type:'button',title:'Le pide a Arpa el setlist de hoy. Si Arpa no está conectada, deja elegir el setlist.json',onclick:hoyAsk},'Traer de Arpa'),
    h('button',{class:'u-btn sm',type:'button',onclick:hoyPick},list.length?'Cambiar':'Elegir canciones')));
  return box;
}
/* Pills arriba de las pantallas: las canciones de hoy en orden, para saltar de una a otra con un toque */
function hoyPills(){
  var list=hoySongs();if(!list.length)return null;
  var cur=C.item&&C.item.kind==='song'?C.songId:null;
  return h('nav',{class:'ts-pills','aria-label':'Setlist de hoy'},h('small',{},'Hoy'),list.map(function(s,i){
    return h('button',{type:'button',class:'ts-pill','aria-current':cur===s.id?'true':'false',onclick:function(){C.tab='canciones';selectSong(s.id)}},h('span',{},String(i+1)),(seqOf(s)?'🎬 ':'')+(s.title||'Sin título'))}));
}
/* «Traer de Arpa»: le pide el setlist a Arpa (servidor → evento pedir-setlist). Sin Arpa conectada, se elige el archivo */
var hoyAskT=0,hoyFile=null;
function hoyPickFile(){
  if(!hoyFile){hoyFile=h('input',{type:'file',accept:'.json',hidden:true,onchange:function(e){var f=e.target.files[0];e.target.value='';if(!f)return;
    f.text().then(function(t){var r=arpaImport(JSON.parse(t),/setlist/i.test(f.name)?f.name:'setlist');drawLib();drawCards();API.toast(arpaMsg(r))}).catch(function(){API.toast('Ese archivo no es el setlist.json de Arpa.')})}});document.body.appendChild(hoyFile)}
  hoyFile.click();
}
function hoyAsk(){
  if(!Link.srv||!Link.arpa){API.toast(Link.srv?'Arpa no está conectada: elige el setlist.json de la carpeta Stageline.':'Elige el setlist.json de la carpeta Stageline.');hoyPickFile();return}
  fetch('/api/pedir-setlist',{method:'POST'}).then(function(r){return r.json()}).then(function(j){
    if(!j.arpa){API.toast('Arpa no está conectada: elige el setlist.json.');hoyPickFile();return}
    API.toast('Pidiendo el setlist a Arpa…');clearTimeout(hoyAskT);
    hoyAskT=setTimeout(function(){API.toast('Arpa todavía no manda el setlist. Si está mandando un video (como Firme Estaré), tarda unos minutos: espera a que salga en Medios. Si no, elige el setlist.json a mano.')},8000);
  }).catch(function(){hoyPickFile()});
}
/* Elegir a mano las canciones de hoy: se marcan en el orden en que se van a cantar */
function hoyPick(){
  var ids=hoySongs().map(function(s){return s.id}),q='';
  var cnt=h('small',{class:'ts-hint'}),ul=h('ol',{class:'ts-hoypick'});
  function draw(){
    ul.innerHTML='';var f=noAcc(q);
    var all=ids.map(function(id){return D.songs.filter(function(s){return s.id===id})[0]}).filter(Boolean)
      .concat(D.songs.filter(function(s){return ids.indexOf(s.id)<0&&(!f||noAcc(s.title+' '+(s.artist||'')).indexOf(f)>=0)}));
    all.forEach(function(s){var k=ids.indexOf(s.id);
      ul.appendChild(h('li',{},h('label',{class:'u-chk'},h('input',{type:'checkbox',checked:k>=0,onchange:function(e){if(e.target.checked)ids.push(s.id);else ids.splice(ids.indexOf(s.id),1);draw()}}),
        k>=0?h('span',{class:'ts-hoyn'},String(k+1)):null,h('span',{},s.title||'Sin título'))))});
    cnt.textContent=ids.length?ids.length+(ids.length===1?' canción elegida':' canciones elegidas')+', en el orden en que las marcaste.':'Marca las canciones en el orden en que se van a cantar.';
  }
  var close=API.dlg('Setlist de hoy',h('div',{class:'ts-form'},
    h('input',{class:'u-in',type:'search',placeholder:'Buscar canción',oninput:function(e){q=e.target.value;draw()}}),cnt,ul),
    [h('button',{class:'u-btn',type:'button',onclick:function(){ids=[];draw()}},'Vaciar'),
     h('button',{class:'u-btn pri',type:'button',onclick:function(){D.hoy=ids.length?{at:Date.now(),src:'manual',ids:ids.slice()}:null;save();close();drawLib();drawCards()}},'Guardar')]);
  draw();
}
function hoyUrl(){var ip=Link.srv&&(Link.srv.ips||[])[0];return ip?'http://'+ip+':'+Link.srv.port+'/letras':''}
function hoyTeam(){
  var url=hoyUrl();
  var body=url?h('div',{},
      h('p',{},'Que abran esta dirección en el celular, conectados al Wi‑Fi de la iglesia:'),
      h('div',{class:'ts-url'},h('b',{},url)),
      h('p',{class:'ts-hint'},'Ahí ven las letras del setlist de hoy y las pueden descargar (una por una, todas juntas o en PDF). Se actualiza sola cuando cambia el setlist: no hay que mandarles nada.'))
    :h('div',{},h('p',{},'La página para el equipo funciona cuando Taber está abierto desde el programa ',h('b',{},'Taber Screens'),' de la iglesia.'),
      h('p',{class:'ts-hint'},'Ábrelo con ABRIR TABER SCREENS y vuelve a tocar este botón para ver la dirección.'));
  var acts=[];
  if(url){
    acts.push(h('button',{class:'u-btn',type:'button',onclick:function(){var ok=function(){API.toast('Dirección copiada')};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(ok,function(){prompt('Copia la dirección:',url)});else prompt('Copia la dirección:',url)}},'Copiar dirección'));
    acts.push(h('button',{class:'u-btn',type:'button',onclick:function(){window.open('/letras','_blank')}},'Ver la página'));
  }
  var close=API.dlg('Letras para el equipo',body,acts.concat([h('button',{class:'u-btn pri',type:'button',onclick:function(){close()}},'Listo')]),true);
}

/* =====================================================================
   PÁGINA /letras: el setlist de hoy para el equipo (celular)
   La sirve el programa Taber Screens; lee /api/hoy y se actualiza sola.
   ===================================================================== */
function startLetras(){
  document.title='Setlist de hoy · Taber';
  document.body.className='tl-page';document.body.innerHTML='';
  var st=document.createElement('style');st.textContent=LETRAS_CSS;document.head.appendChild(st);
  var main=h('main',{class:'tl-wrap'});document.body.appendChild(main);
  var last='',data=null;
  function clean(l){return String(l).replace(/\*/g,'').trim()}
  function blocks(lyr){
    var out=[],cur=null;
    String(lyr||'').replace(/\r/g,'').split('\n').forEach(function(raw){var l=raw.trim(),m=/^\[(.+)\]$/.exec(l);
      if(m||SEC_RE.test(l)&&l.length<30){cur={name:(m?m[1]:l.replace(/:$/,'')).trim(),lines:[]};out.push(cur);return}
      if(!cur){cur={name:'',lines:[]};out.push(cur)}
      cur.lines.push(clean(l));
    });
    out.forEach(function(b){while(b.lines.length&&!b.lines[b.lines.length-1])b.lines.pop();while(b.lines.length&&!b.lines[0])b.lines.shift()});
    return out.filter(function(b){return b.lines.length});
  }
  function txt(s){return (s.title||'')+(s.artist?' — '+s.artist:'')+'\n\n'+blocks(s.lyrics).map(function(b){return (b.name?'['+b.name+']\n':'')+b.lines.join('\n')}).join('\n\n')+'\n'}
  function fname(n){return String(n||'letra').replace(/[\\\/:*?"<>|]+/g,' ').trim().slice(0,80)||'letra'}
  function dl(name,text){
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+text.replace(/\n/g,'\r\n')],{type:'text/plain;charset=utf-8'}));a.download=fname(name)+'.txt';
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
  }
  function day(at){return at?new Date(at).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'}):''}
  function draw(){
    main.innerHTML='';
    var songs=data&&data.songs||[];
    main.appendChild(h('header',{class:'tl-head'},h('span',{class:'tl-mark'},'Taber'),h('h1',{},'Setlist de hoy'),
      songs.length?h('p',{},day(data.at)+' · '+songs.length+(songs.length===1?' alabanza':' alabanzas')):null));
    if(!data){main.appendChild(h('p',{class:'tl-empty'},'Cargando…'));return}
    if(data.err){main.appendChild(h('p',{class:'tl-empty'},'No me pude conectar con Taber Screens. Revisa que estés en el Wi‑Fi de la iglesia y vuelve a intentar.'));return}
    if(!songs.length){main.appendChild(h('p',{class:'tl-empty'},'Todavía no hay setlist para hoy. Esta página se actualiza sola en cuanto llegue.'));return}
    main.appendChild(h('div',{class:'tl-acts'},
      h('button',{type:'button',class:'tl-btn pri',onclick:function(){dl('Setlist '+new Date(data.at||Date.now()).toLocaleDateString('es',{day:'numeric',month:'short'}),songs.map(txt).join('\n\n— — —\n\n'))}},'Descargar todas'),
      h('button',{type:'button',class:'tl-btn',onclick:function(){[].forEach.call(main.querySelectorAll('details'),function(d){d.open=true});setTimeout(function(){window.print()},60)}},'Guardar en PDF')));
    songs.forEach(function(s,i){
      var bl=blocks(s.lyrics);
      main.appendChild(h('details',{class:'tl-song'},
        h('summary',{},h('span',{class:'tl-n'},String(i+1)),h('span',{class:'tl-t'},h('b',{},s.title||'Sin título'),s.artist?h('small',{},s.artist):null,
          s.videoSecuencia?h('span',{class:'tl-seq'},h('b',{},'🎬 Lleva video secuencia'),s.video?h('small',{},s.video):null):null),h('span',{class:'tl-chev','aria-hidden':'true'})),
        h('div',{class:'tl-body'},
          bl.map(function(b){return h('div',{class:'tl-sec'},b.name?h('h3',{},b.name):null,h('p',{},b.lines.map(function(l,j){return [j?h('br'):null,l]})))}),
          h('button',{type:'button',class:'tl-btn sm',onclick:function(){dl(s.title,txt(s))}},'Descargar esta letra'))));
    });
    main.appendChild(h('p',{class:'tl-foot'},'Se actualiza sola cuando cambia el setlist.'));
  }
  function load(){
    fetch('/api/hoy',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
      if(t===last&&data)return;last=t;var open=[].map.call(main.querySelectorAll('details'),function(d){return d.open});
      data=JSON.parse(t);draw();[].forEach.call(main.querySelectorAll('details'),function(d,i){if(open[i])d.open=true});
    }).catch(function(){if(!data){data={err:true};draw()}});
  }
  draw();load();setInterval(load,30000);
}
var LETRAS_CSS='\
body.tl-page{margin:0!important;padding:0!important;min-height:100vh;overflow:auto!important;background:#EEEEEE;color:#0D3B66;font:16px/1.5 "Montserrat","Segoe UI",system-ui,sans-serif;-webkit-text-size-adjust:100%}\
.tl-wrap{max-width:640px;margin:0 auto;padding:0 14px 40px}\
.tl-head{background:#1866B0;color:#fff;margin:0 -14px 16px;padding:22px 20px 20px;border-radius:0 0 28px 0}\
.tl-mark{display:inline-block;font-weight:800;font-size:13px;letter-spacing:.02em;background:rgba(255,255,255,.18);padding:3px 9px;border-radius:8px}\
.tl-head h1{margin:10px 0 2px;font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.1}\
.tl-head p{margin:0;opacity:.85;font-size:14px}\
.tl-head p::first-letter{text-transform:uppercase}\
.tl-acts{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}\
.tl-btn{font:600 15px/1 "Montserrat","Segoe UI",system-ui,sans-serif;border:1px solid #C4C4C4;background:#fff;color:#0D3B66;border-radius:12px;padding:13px 16px;cursor:pointer}\
.tl-btn.pri{background:#1866B0;border-color:#1866B0;color:#fff}\
.tl-btn.sm{padding:10px 14px;font-size:14px;margin-top:6px}\
.tl-song{background:#fff;border-radius:16px;margin:0 0 10px;box-shadow:0 1px 0 rgba(13,59,102,.06);overflow:hidden}\
.tl-song summary{list-style:none;display:flex;align-items:center;gap:12px;padding:14px 16px;cursor:pointer}\
.tl-song summary::-webkit-details-marker{display:none}\
.tl-n{flex:none;width:30px;height:30px;border-radius:9px;background:#E6EEF7;color:#1866B0;display:grid;place-items:center;font-weight:800;font-size:14px}\
.tl-t{flex:1;min-width:0}.tl-t b{display:block;font-weight:700;font-size:17px;line-height:1.25}.tl-t small{display:block;color:#707580;font-size:13px}\
.tl-chev{flex:none;width:10px;height:10px;border-right:2px solid #1866B0;border-bottom:2px solid #1866B0;transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .2s}\
.tl-song[open] .tl-chev{transform:rotate(-135deg);margin-top:4px}\
.tl-body{padding:0 16px 16px 58px}\
.tl-sec{margin:0 0 14px}.tl-sec h3{margin:0 0 2px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1866B0}.tl-sec p{margin:0;font-size:16px}\
.tl-seq{display:inline-flex;flex-direction:column;margin-top:5px;padding:4px 9px;border-radius:8px;background:#E6EEF7;box-shadow:inset 0 0 0 1px #1866B0;color:#0D3B66;max-width:100%}\
.tl-t .tl-seq b{font-size:13px;font-weight:700;display:block}.tl-t .tl-seq small{font-size:12px;color:#444A55;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\
.tl-empty{background:#fff;border-radius:16px;padding:18px;color:#444A55}\
.tl-foot{text-align:center;color:#707580;font-size:13px;margin-top:18px}\
@media print{body.tl-page{background:#fff}.tl-acts,.tl-foot,.tl-btn,.tl-chev{display:none!important}.tl-head{background:none;color:#0D3B66;padding:0 0 8px;margin:0 0 8px}.tl-mark{background:#1866B0;color:#fff}.tl-song{box-shadow:none;border-top:1px solid #DDDDDD;border-radius:0;break-inside:avoid}.tl-body{padding-left:16px}}';

function selectSong(id){
  var s=D.songs.filter(function(x){return x.id===id})[0];if(!s)return;
  C.songId=id;C.item={kind:'song',song:s};C.cards=parseSong(s);C.live=-1;drawCards();
  if(songVideoOk(s))push();
  [].forEach.call(el.lib.querySelectorAll('.ts-li'),function(b){b.setAttribute('aria-current','false')});
  drawLib();
}
/* Elegir el video de fondo de una canción, de la sección Medios o subiendo uno nuevo */
function pickSongBg(s){
  var vids=mediaAll().filter(function(m){return mKind(m)==='video'});
  var choose=function(m){if(m)s.bg={url:m.url,name:m.name||'Video'};else delete s.bg;save();close();drawLib();drawCards();push();
    API.toast(m?'✓ '+(s.title||'La canción')+' tiene su fondo de video':'Ahora usa el fondo general')};
  var inp=h('input',{type:'file',accept:'video/mp4,video/webm,video/*',hidden:true,onchange:function(e){
    var f=e.target.files[0];e.target.value='';if(!f)return;
    API.toast('Cargando '+f.name+'…');
    Link.upload(f).then(function(url){
      var m={id:'l'+uid(),url:url,name:f.name,type:f.type,from:'taber'};
      if(!Link.srv)localMedia.push(m);
      else if(!Link.media.some(function(x){return x.url===url}))Link.media.push(m);
      checkVideoSize(url);choose(m);
    }).catch(function(){API.toast('No se pudo cargar el video.')});
  }});
  var grid=h('div',{class:'ts-bgpick'},vids.map(function(m){
    return h('button',{type:'button',class:'ts-bgpk'+(s.bg&&s.bg.url===m.url?' on':''),onclick:function(){choose(m)}},mediaThumb(m));
  }));
  var body=h('div',{class:'ts-form'},
    h('p',{},'Elige un video ya hecho para que salga detrás de la letra de «'+(s.title||'esta canción')+'». Se repite mientras dura la canción y vuelve el fondo general en el descanso, la Biblia y la prédica.'),
    vids.length?grid:h('p',{class:'ts-hint'},'Todavía no hay videos en Medios. Sube uno aquí.'),
    h('div',{class:'ts-row wrap'},h('button',{class:'u-btn sm',type:'button',onclick:function(){inp.click()}},'+ Subir un video'),inp),
    h('p',{class:'ts-hint'},'Para que no se trabe la letra: un MP4 de 720p (1280×720), sin sonido y de unos 15 a 60 segundos que se repita bien.'),
    !Link.srv?h('p',{class:'ts-hint warn'},'Sin el programa Taber Screens el video solo dura mientras esté abierta esta página.'):null);
  var acts=[];
  if(s.bg)acts.push(h('button',{class:'u-btn',type:'button',onclick:function(){choose(null)}},'Quitar el video'));
  acts.push(h('button',{class:'u-btn pri',type:'button',onclick:function(){close()}},'Listo'));
  var close=API.dlg('Fondo de video de la canción',body,acts);
}
/* Avisa si el video es más grande de lo que conviene para la compu de la iglesia */
function checkVideoSize(url){
  var v=document.createElement('video');v.preload='metadata';v.muted=true;
  v.addEventListener('loadedmetadata',function(){if(v.videoHeight>720)API.toast('Ese video es de '+v.videoHeight+'p. Uno de 720p pesa menos y va más suave en la compu de la iglesia.');v.removeAttribute('src');v.load()},{once:true});
  v.src=url;
}
function editSong(s){
  var isNew=!s;s=s||{id:uid(),title:'',lyrics:'',levels:{}};
  var ti=h('input',{class:'u-in',type:'text',value:s.title,placeholder:'Nombre de la canción'});
  var ta=h('textarea',{class:'u-ta ts-lyr',rows:16,placeholder:'[Verso 1]\nPrimera línea\nSegunda línea\n\n[Coro]\n…'});ta.value=s.lyrics;
  var acts=[];
  if(!isNew)acts.push(h('button',{class:'u-btn danger',type:'button',onclick:function(){API.ask('¿Borrar "'+(s.title||'esta canción')+'"?','Borrar').then(function(ok){if(!ok)return;D.songs=D.songs.filter(function(x){return x.id!==s.id});if(C.songId===s.id){C.songId=null;C.item=null;C.cards=[]}save();close();drawLib();drawCards()})}},'Borrar'));
  acts.push(h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar'));
  acts.push(h('button',{class:'u-btn pri',type:'button',onclick:function(){s.title=ti.value.trim()||'Sin título';if(s.lyrics!==ta.value)s.levels={};s.lyrics=ta.value;if(isNew)D.songs.push(s);save();close();selectSong(s.id)}},'Guardar'));
  var close=API.dlg(isNew?'Nueva canción':'Editar canción',h('div',{class:'ts-form'},
    h('div',{class:'u-field'},h('span',{class:'u-lab'},'Nombre'),ti),
    h('div',{class:'u-field'},h('span',{class:'u-lab'},'Letra'),ta),
    h('p',{class:'u-note'},'Escribe el nombre de cada sección entre corchetes: ',h('b',{},'[Verso 1]'),', ',h('b',{},'[Coro]'),', ',h('b',{},'[Puente]'),'. Una línea vacía separa pantallas. Pon una palabra entre *asteriscos* para que brille.')),acts);
  ti.focus();
}

function libBible(b){
  var sel=h('select',{class:'u-sel',onchange:function(e){D.set.bible=e.target.value;save();if(C.passage&&C.passage.r)showChapter(C.passage.r)}});
  var q=h('input',{class:'u-in ts-bq',type:'search',placeholder:'Escribe: jn 3 16 · salmo 23 · romanos 8',value:'',autocomplete:'off'});
  var sug=h('div',{class:'ts-bsug'});
  var pick=function(g){q.value='';sug.innerHTML='';findPassage(g.label)};
  var drawSug=function(){
    sug.innerHTML='';var gs=refGuesses(q.value);
    if(!q.value.trim())return;
    if(!gs.length){sug.appendChild(h('p',{class:'ts-hint'},'No reconozco ese libro. Prueba con las primeras letras, por ejemplo «jua» o «sal».'));return}
    gs.forEach(function(g,k){sug.appendChild(h('button',{type:'button',class:'ts-bchip'+(k===0?' top':''),onclick:function(){pick(g)}},k===0?h('small',{},'Enter ↵'):null,g.label))});
  };
  q.addEventListener('input',drawSug);
  q.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var g=refGuesses(q.value)[0];if(g)pick(g);else API.toast('No reconozco ese libro. Prueba con las primeras letras.')}});
  var file=h('input',{type:'file',accept:'.bib,.xml,.json,.txt,.zip,.gz,.osis',hidden:true,onchange:function(e){
    var f=e.target.files[0];if(!f)return;var name=f.name.replace(/\.[^.]+$/,'');
    API.toast('Leyendo '+f.name+'…');
    readBible(f).then(function(bb){if(bb.short)name=bb.short;bb.name=name;return IDB.put(name,bb).then(function(){bibleCache[name]=bb;D.set.bible=name;save();drawLib();var n=0;bb.books.forEach(function(x){if(x)n++});API.toast('Biblia '+name+' lista ('+n+' libros).')})})
      .catch(function(){API.dlg('No pude leer esa Biblia',h('p',{},'El archivo "'+f.name+'" no está en un formato que yo entienda. Sirven: Zefania XML, OSIS XML, JSON, o texto con una línea por versículo ("Juan 3:16 Porque de tal manera…"). Si es un .bib de Holyrics cifrado, exporta la versión desde otro programa o descárgala en XML.'),[h('button',{class:'u-btn pri',type:'button',onclick:function(){var m=document.querySelector('.u-modal:last-child');if(m)m.remove()}},'Entendido')],true)})
    e.target.value=''}});
  IDB.keys().then(function(ks){
    sel.innerHTML='';
    if(!ks.length)sel.appendChild(h('option',{value:''},'Ninguna Biblia cargada'));
    ks.forEach(function(k){sel.appendChild(h('option',{value:k,selected:k===D.set.bible?'':null},k))});
    if(ks.length&&ks.indexOf(D.set.bible)<0){D.set.bible=ks[0];save()}
  }).catch(function(){});
  b.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Buscar pasaje'),q,sug,
    h('p',{class:'ts-hint'},'No hace falta escribir perfecto. Buscar no lo pasa a las pantallas: tú tocas el versículo cuando quieras.')));
  /* Recientes */
  var rec=(D.set.bibRecent||[]);
  if(rec.length)b.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Recientes'),h('div',{class:'ts-brec'},rec.map(function(r){return h('button',{type:'button',class:'ts-bchip',onclick:function(){findPassage(r)}},r)}))));
  /* Elegir con toques: libro → capítulo */
  var box=h('div',{class:'ts-bpick'});
  b.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'O elige con toques'),box));
  var drawBooks=function(){
    box.innerHTML='';var nt=C.bnt!=null?C.bnt:true;
    box.appendChild(h('div',{class:'ts-bseg'},h('button',{type:'button','aria-pressed':!nt?'true':'false',onclick:function(){C.bnt=false;drawBooks()}},'Antiguo T.'),h('button',{type:'button','aria-pressed':nt?'true':'false',onclick:function(){C.bnt=true;drawBooks()}},'Nuevo T.')));
    var g=h('div',{class:'ts-bgrid'});
    BOOKS.forEach(function(n,i){if((i>=39)!==nt)return;g.appendChild(h('button',{type:'button',class:'ts-bbk'+(C.passage&&C.passage.r&&C.passage.r.b===i?' on':''),title:n,onclick:function(){drawChapters(i)}},n))});
    box.appendChild(g);
  };
  var drawChapters=function(bi){
    box.innerHTML='';
    box.appendChild(h('div',{class:'ts-bhd'},h('button',{type:'button',class:'u-btn sm',onclick:drawBooks},'← Libros'),h('b',{},BOOKS[bi])));
    var g=h('div',{class:'ts-bchs'});box.appendChild(g);
    loadBible(D.set.bible).then(function(bb){
      var B=bb&&bb.books[bi],n=B&&B.ch?B.ch.length:0;
      if(!n){g.appendChild(h('p',{class:'ts-hint'},bb?'Esta versión no trae ese libro.':'Primero carga una Biblia (abajo).'));return}
      for(var c=1;c<=n;c++)(function(c){g.appendChild(h('button',{type:'button',class:'ts-bch'+(C.passage&&C.passage.r&&C.passage.r.b===bi&&C.passage.r.c===c?' on':''),onclick:function(){findPassage(BOOKS[bi]+' '+c)}},String(c)))})(c);
    });
  };
  drawBooks();
  if(C.passage)b.appendChild(h('button',{class:'u-btn sm',type:'button',onclick:function(){var vs=C.passage.verses.filter(function(v,k){return k>=C.passage.h0&&k<=C.passage.h1});vs.forEach(function(v){D.sermon.items.push({id:uid(),kind:'verso',ref:v.ref,text:v.text,ver:C.passage.ver})});save();API.toast('Pasaje agregado a Diapositivas')}},'+ Agregar este pasaje a Diapositivas'));
  b.appendChild(h('button',{class:'u-btn sm',type:'button',onclick:function(){editItem({kind:'verso',ref:'',text:''},function(it){C.item={kind:'free'};C.cards=[{kind:'verso',label:it.ref||'Versículo',text:{kind:'verso',ref:it.ref,text:it.text,ver:''}}];drawCards();goCard(0)},'Escribir un versículo a mano')}},'Escribir versículo a mano'));
  b.appendChild(h('div',{class:'u-field ts-bver'},h('span',{class:'u-lab'},'Versión'),sel,h('div',{class:'ts-row'},h('button',{class:'u-btn sm',type:'button',onclick:function(){file.click()}},'Cargar Biblia'),h('button',{class:'u-btn sm',type:'button',onclick:function(){if(!D.set.bible)return;API.ask('¿Quitar la versión '+D.set.bible+' de esta computadora?','Quitar').then(function(ok){if(!ok)return;IDB.del(D.set.bible).then(function(){delete bibleCache[D.set.bible];D.set.bible='';save();drawLib()})})}},'Quitar'),file)));
}
function findPassage(q){
  var r=parseRef(q);if(!r){API.toast('No reconozco ese libro. Prueba con las primeras letras, por ejemplo «jua» o «sal».');return Promise.resolve(false)}
  return showChapter(r);
}
/* Trae el capítulo entero y resalta lo que se buscó: así se puede seguir leyendo sin volver a buscar */
function showChapter(r){
  return loadBible(D.set.bible).then(function(bb){
    if(!bb){API.toast('Primero carga una Biblia (abajo, en Versión).');return false}
    var B=bb.books[r.b],ch=B&&B.ch[r.c-1];
    if(!ch){API.toast('Esa versión no trae '+BOOKS[r.b]+' '+r.c+'.');return false}
    var vl=bb.short||D.set.bible,vs=[];
    for(var v=1;v<=ch.length;v++)if(ch[v-1])vs.push({n:v,ref:BOOKS[r.b]+' '+r.c+':'+v,text:ch[v-1]});
    if(!vs.length){API.toast('No encontré esos versículos.');return false}
    var h0=0,h1=vs.length-1;
    if(r.v1){h0=-1;vs.forEach(function(x,k){if(x.n>=r.v1&&h0<0)h0=k;if(x.n<=(r.v2||r.v1))h1=k});if(h0<0){h0=0;h1=vs.length-1;API.toast(BOOKS[r.b]+' '+r.c+' tiene '+ch.length+' versículos.')}}
    C.passage={ver:vl,verses:vs,r:{b:r.b,c:r.c,v1:r.v1,v2:r.v2},h0:h0,h1:h1,nch:B.ch.length};
    C.item={kind:'bible'};
    C.cards=vs.map(function(x,k){return {kind:'verso',label:x.ref,n:x.n,hit:r.v1&&k>=h0&&k<=h1,text:{kind:'verso',ref:x.ref,text:x.text,ver:vl}}});
    C.live=-1;C.tab='biblia';
    var lab=BOOKS[r.b]+' '+r.c+(r.v1?':'+r.v1+((r.v2||r.v1)>r.v1?'-'+r.v2:''):'');
    var rec=(D.set.bibRecent||[]).filter(function(x){return x!==lab});rec.unshift(lab);D.set.bibRecent=rec.slice(0,8);save();
    drawCards();drawLib();
    setTimeout(function(){var t=el.mid&&el.mid.querySelectorAll('.ts-cardbtn')[h0];if(t&&r.v1)t.scrollIntoView({block:'center',behavior:'smooth'})},60);
    return true;
  });
}
/* Encabezado grande de la Biblia: en qué capítulo estamos, qué versículo está en vivo y cómo moverse */
function bibleHead(){
  var P=C.passage,r=P.r,lc=C.cards[C.live],liveN=lc&&lc.kind==='verso'&&S.show==='texto'?lc.n:0;
  var hitTxt=r.v1?'Buscaste '+BOOKS[r.b]+' '+r.c+':'+r.v1+((r.v2||r.v1)>r.v1?'-'+r.v2:''):'Capítulo completo';
  return h('div',{class:'ts-bhead'},
    h('div',{class:'ts-bhl'},
      h('span',{class:'ts-bver2'},P.ver||''),
      h('h2',{},BOOKS[r.b]+' ',h('span',{},String(r.c))),
      h('p',{},hitTxt+' · '+P.verses.length+' versículos')),
    h('div',{class:'ts-bnow'+(liveN?' on':'')},h('small',{},'En pantalla'),h('b',{},liveN?'Versículo '+liveN:'Nada todavía'),h('small',{},liveN?'← → para moverte':'Toca un versículo')),
    h('div',{class:'ts-bnav'},
      h('button',{class:'u-btn sm',type:'button',onclick:function(){chapterStep(-1)}},'← Capítulo '+(r.c>1?r.c-1:'anterior')),
      h('button',{class:'u-btn sm',type:'button',onclick:function(){chapterStep(1)}},'Capítulo '+(r.c<P.nch?r.c+1:'siguiente')+' →')));
}
function chapterStep(d){
  var P=C.passage;if(!P||!P.r)return;var b=P.r.b,c=P.r.c+d;
  loadBible(D.set.bible).then(function(bb){
    if(c<1){b--;if(b<0)return;c=bb.books[b]?bb.books[b].ch.length:1}
    else if(c>P.nch){b++;c=1;if(b>=BOOKS.length)return}
    showChapter({b:b,c:c,v1:0,v2:0});
  });
}

var ITEM_NAMES={titulo:'Título',punto:'Punto',verso:'Versículo',texto:'Texto',imagen:'Imagen'};
function itemText(it){
  if(it.kind==='titulo')return {kind:'titulo',eyebrow:it.eyebrow||'Prédica',title:it.title,sub:it.sub};
  if(it.kind==='punto')return {kind:'punto',n:it.n,text:it.text};
  if(it.kind==='verso')return {kind:'verso',ref:it.ref,text:it.text,ver:it.ver||''};
  if(it.kind==='imagen')return {kind:'imagen',src:it.src};
  return {kind:'texto',text:it.text};
}
function itemLabel(it){return (it.kind==='titulo'?it.title:it.kind==='verso'?it.ref:it.kind==='imagen'?'Imagen':it.text||'').replace(/\*/g,'').split('\n')[0]||ITEM_NAMES[it.kind]}
function sermonCards(){return D.sermon.items.map(function(it){return {kind:'predica',label:ITEM_NAMES[it.kind]+' · '+itemLabel(it),text:itemText(it),item:it}})}
function libSermon(b){
  var ti=h('input',{class:'u-in',type:'text',placeholder:'Nombre de la prédica',value:D.sermon.title||'',oninput:function(e){D.sermon.title=e.target.value;save()}});
  b.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Prédica'),ti));
  var ul=h('ol',{class:'ts-list'});
  D.sermon.items.forEach(function(it,i){
    ul.appendChild(h('li',{class:'ts-sitem'},
      h('button',{type:'button',class:'ts-li',onclick:function(){openSermon();goCard(i)}},h('b',{},itemLabel(it)),h('small',{},ITEM_NAMES[it.kind])),
      h('div',{class:'ts-mini-acts'},
        h('button',{type:'button',title:'Subir',onclick:function(){if(i>0){var a=D.sermon.items;a.splice(i-1,0,a.splice(i,1)[0]);save();drawLib();openSermon()}}},'▴'),
        h('button',{type:'button',title:'Bajar',onclick:function(){var a=D.sermon.items;if(i<a.length-1){a.splice(i+1,0,a.splice(i,1)[0]);save();drawLib();openSermon()}}},'▾'),
        h('button',{type:'button',title:'Editar',onclick:function(){editItem(it,function(){save();drawLib();openSermon()})}},'✎'),
        h('button',{type:'button',title:'Quitar',onclick:function(){D.sermon.items.splice(i,1);save();drawLib();openSermon()}},'✕'))));
  });
  if(!D.sermon.items.length)ul.appendChild(h('li',{class:'ts-empty'},'Todavía no hay diapositivas. Agrega el título, los puntos y los versículos.'));
  b.appendChild(ul);
  b.appendChild(h('div',{class:'ts-row wrap'},['titulo','punto','verso','texto','imagen'].map(function(k){return h('button',{class:'u-btn sm',type:'button',onclick:function(){var it={id:uid(),kind:k};if(k==='titulo'){it.title=D.sermon.title||'';it.eyebrow='Prédica'}if(k==='punto')it.n=String(D.sermon.items.filter(function(x){return x.kind==='punto'}).length+1);editItem(it,function(){D.sermon.items.push(it);save();drawLib();openSermon()})}},'+ '+ITEM_NAMES[k])})));
  var pdfIn=h('input',{type:'file',accept:'application/pdf,.pdf',hidden:true,onchange:function(e){var f=e.target.files[0];e.target.value='';if(f)importSermonPDF(f)}});
  b.appendChild(h('div',{class:'ts-pdfbox'},
    h('button',{class:'u-btn sm',type:'button',onclick:function(){pdfIn.click()}},'Traer de un PDF'),pdfIn,
    h('p',{class:'ts-hint'},'Elige el PDF del sermón: busco el título, los puntos y los versículos, y te los muestro para revisar antes de crear las diapositivas.')));
  if(D.sermon.items.some(function(it){return it.kind==='punto'}))b.appendChild(h('div',{class:'ts-pdfbox'},
    h('button',{class:'u-btn sm',type:'button',onclick:sermonToRedes},'Hacer carrusel para redes'),
    h('p',{class:'ts-hint'},'Opcional: arma un carrusel con el título, el versículo y los puntos de esta prédica.')));
  b.appendChild(h('div',{class:'ts-row'},h('button',{class:'u-btn pri sm',type:'button',onclick:openSermon},'Ver la prédica'),h('button',{class:'u-btn sm danger',type:'button',onclick:function(){API.ask('¿Empezar una prédica nueva? Se borran las diapositivas de esta.','Empezar de nuevo').then(function(ok){if(ok){D.sermon={title:'',items:[]};save();drawLib();if(C.item&&C.item.kind==='sermon')openSermon()}})}},'Nueva')));
}
/* ---------- Prédica desde un PDF (etapa 2 de Taber Screens). La lectura está en sermon-pdf.js ---------- */
function importSermonPDF(file){
  var SP=window.TS_SERMON_PDF;if(!SP)return;
  if(!/\.pdf$/i.test(file.name||'')&&file.type!=='application/pdf'){API.toast('Ese archivo no es un PDF.');return}
  API.toast('Leyendo el PDF…');
  var lib;
  SP.load().catch(function(){var e=new Error('lector');e.code='lector';throw e})
    .then(function(l){lib=l;return file.arrayBuffer()})
    .then(function(buf){return SP.lines(lib,new Uint8Array(buf))})
    .then(function(lines){
      var r=SP.parse(lines,{books:BOOKS,alias:ALIAS});
      if(r.scanned){
        var close=API.dlg('Este PDF no trae letras',h('div',{class:'ts-form'},
          h('p',{},'Parece que es una foto del papel (un PDF escaneado), así que no tiene texto que se pueda leer.'),
          h('p',{},'Pide el PDF original, el que se exportó de Word o de Google Docs, o arma las diapositivas a mano con los botones de abajo.')),
          [h('button',{class:'u-btn pri',type:'button',onclick:function(){close()}},'Entendido')],true);
        return;
      }
      if(!r.items.length){API.toast('No encontré título, puntos ni versículos en ese PDF.');return}
      return sermonVerses(r).then(reviewSermonPDF);
    })
    .catch(function(e){
      if(e&&e.code==='lector')API.toast('No pude abrir el lector de PDF. Revisa el internet, o abre Taber Screens desde el programa para que lo tenga guardado.');
      else if(e&&/password/i.test(e.name||e.message||''))API.toast('Ese PDF tiene contraseña. Guárdalo sin contraseña y vuelve a intentarlo.');
      else{API.toast('No pude leer ese PDF.');if(window.console)console.warn(e)}
    });
}
/* Carrusel de resumen en Redes con los datos de la prédica (etapa 4). Es una opción: la prédica no cambia. */
function sermonData(){
  var its=D.sermon.items,clean=function(t){return String(t||'').replace(/\s+/g,' ').trim()};
  var ti=its.filter(function(it){return it.kind==='titulo'})[0],ve=its.filter(function(it){return it.kind==='verso'&&it.text})[0];
  var pts=its.filter(function(it){return it.kind==='punto'}).map(function(it){var t=clean(it.text).replace(/^(\d+(\.\d+)*|[IVX]+)[.)]\s*/,'');return t.length>110?t.slice(0,107).replace(/\s+\S*$/,'')+'…':t}).filter(Boolean);
  var fr=its.filter(function(it){return it.kind==='texto'&&clean(it.text).length>12&&clean(it.text).length<=140})[0];
  var o={title:clean(D.sermon.title||ti&&ti.title),puntos:pts};
  if(ti&&ti.sub&&!/\d+\s*:\s*\d+/.test(ti.sub))o.nombre=clean(ti.sub);
  if(ve){o.verse=clean(ve.text);if(o.verse.length>280)o.verse=o.verse.slice(0,277).replace(/\s+\S*$/,'')+'…';o.ref=String(ve.ref||'').toUpperCase()}
  if(fr)o.frase=clean(fr.text);
  return o;
}
function sermonToRedes(){
  if(!window.TS_setMode||!window.RD||!RD.fromSermon){API.toast('Redes no está disponible en esta ventana.');return}
  var o=sermonData();if(!o.puntos.length){API.toast('Esta prédica no tiene puntos todavía.');return}
  var close;
  function go(k){close();o.preset=k;o.fmt='post';
    RD.fromSermon(o);TS_setMode('redes');
    API.toast('Listo: el carrusel de «'+(o.title||'la prédica')+'» está en Redes. Agrega fotos y descárgalo.')}
  function opt(k,t,sub){return h('button',{class:'u-btn so-opt',type:'button',onclick:function(){go(k)}},h('b',{},t),h('small',{},sub))}
  close=API.dlg('Carrusel para redes',h('div',{class:'so'},
    h('p',{},'Se abre Redes con un carrusel ya lleno con '+o.puntos.length+(o.puntos.length===1?' punto':' puntos')+(o.verse?' y el versículo':'')+' de esta prédica. Las diapositivas de Pantallas no cambian.'),
    h('div',{class:'so-opts'},opt('claves','Mensaje en puntos','Portada, versículo, los puntos en una lista y cierre'),opt('lecciones','Lo que aprendimos','Un slide por cada punto, con pregunta al final'))),
    [h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar')],true);
}
/* Los versículos que el PDF no trae escritos se toman de la Biblia que esté cargada */
function sermonVerses(r){
  var need=r.items.filter(function(it){return it.kind==='verso'&&!it.text&&it.want});
  r.missing=0;
  if(!need.length)return Promise.resolve(r);
  return loadBible(D.set.bible).then(function(bb){
    need.forEach(function(it){
      var w=it.want,B=bb&&bb.books[w.b],ch=B&&B.ch[w.c-1],parts=[];
      if(ch)w.vs.forEach(function(v){for(var n=v[0];n<=v[1]&&n<=ch.length;n++)if(ch[n-1])parts.push(ch[n-1])});
      if(parts.length){it.text=parts.join(' ');it.ver=bb.short||D.set.bible||it.ver}else r.missing++;
    });
    return r;
  }).catch(function(){r.missing=need.length;return r});
}
function reviewSermonPDF(r){
  var KIND={titulo:'Título',verso:'Versículo'};
  function kindOf(it){return it.kind==='punto'?'Punto '+(it.n||''):it.kind==='texto'?(it.frase?'Frase':'Texto'):KIND[it.kind]||it.kind}
  function prev(it){
    if(it.kind==='titulo')return (it.title||'')+(it.sub?' · '+it.sub:'');
    if(it.kind==='verso')return it.ref+' · '+(it.text?it.text.slice(0,110)+(it.text.length>110?'…':''):'(sin texto)');
    return String(it.text||'').replace(/\*/g,'');
  }
  var list=h('ol',{class:'ts-pdfrev'}),sum=h('p',{class:'ts-pdfsum'});
  function count(){
    var on=r.items.filter(function(it){return it.on}),np=on.filter(function(it){return it.kind==='punto'}).length,nv=on.filter(function(it){return it.kind==='verso'}).length;
    sum.textContent=on.length+(on.length===1?' diapositiva marcada':' diapositivas marcadas')+' · '+np+(np===1?' punto':' puntos')+' · '+nv+(nv===1?' versículo':' versículos');
  }
  function draw(){
    list.innerHTML='';
    r.items.forEach(function(it){
      list.appendChild(h('li',{class:'ts-pdfrow'+(it.on?'':' off')},
        h('label',{},h('input',{type:'checkbox',checked:it.on,onchange:function(e){it.on=e.target.checked;e.target.closest('li').classList.toggle('off',!it.on);count()}}),
          h('span',{class:'ts-pdfk k-'+it.kind},kindOf(it)),h('span',{class:'ts-pdft'+(it.kind==='verso'&&!it.text?' miss':'')},prev(it))),
        h('button',{type:'button',class:'u-btn sm',title:'Editar',onclick:function(){editItem(it,function(){it.on=true;draw()})}},'✎')));
    });
    count();
  }
  draw();
  var how=r.mode==='guion'?'Lo leí como guion de púlpito: cada DIAPOSITIVA es una diapositiva y cada LEE trae su versículo.':
    r.mode==='marcado'?'Lo leí como guion marcado con LÁMINAS: cada lámina con su título o punto, y las citas que aparecen debajo.':
    'Tomé el título, los puntos numerados y las citas bíblicas.';
  var notes=[h('p',{},how+' Desmarca lo que no quieras proyectar y usa ✎ para corregir.')];
  if(r.items.some(function(it){return it.frase}))notes.push(h('p',{class:'ts-hint'},'Las frases destacadas del PDF vienen sin marcar: márcalas si quieres que salgan en la pantalla.'));
  if(r.missing)notes.push(h('p',{class:'ts-hint warn'},(r.missing===1?'1 versículo no trae':r.missing+' versículos no traen')+' el texto en el PDF'+(D.set.bible?' ni en la Biblia '+D.set.bible:'')+'. '+(D.set.bible?'Escríbelo con ✎.':'Carga una Biblia en la sección Biblia y vuelve a traer el PDF, o escríbelo con ✎.')));
  var has=D.sermon.items.length;
  function apply(replace){
    var chosen=r.items.filter(function(it){return it.on}).map(function(it){
      var o={id:uid(),kind:it.kind};
      ['eyebrow','title','sub','n','text','ref','ver'].forEach(function(k){if(it[k]!=null&&it[k]!=='')o[k]=it[k]});
      return o;
    });
    if(!chosen.length){API.toast('Marca al menos una diapositiva.');return}
    if(replace||!has)D.sermon={title:r.title||D.sermon.title||'',items:chosen};
    else D.sermon.items=D.sermon.items.concat(chosen);
    save();close();C.tab='predica';drawLib();C.live=-1;openSermon();
    API.toast('✓ '+chosen.length+(chosen.length===1?' diapositiva lista':' diapositivas listas'));
  }
  var acts=[h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar')];
  if(has)acts.push(h('button',{class:'u-btn',type:'button',onclick:function(){apply(false)}},'Agregar al final'),h('button',{class:'u-btn pri',type:'button',onclick:function(){apply(true)}},'Reemplazar la prédica'));
  else acts.push(h('button',{class:'u-btn pri',type:'button',onclick:function(){apply(true)}},'Crear las diapositivas'));
  var close=API.dlg('Revisa la prédica'+(r.title?': '+r.title:''),h('div',{class:'ts-form'},notes,sum,list),acts);
}
function openSermon(){C.item={kind:'sermon'};var keep=C.live;C.cards=sermonCards();C.live=keep<C.cards.length?keep:-1;drawCards()}
function editItem(it,done,title){
  var f={},form=h('div',{class:'ts-form'});
  function field(k,lab,multi,ph){var e=multi?h('textarea',{class:'u-ta',rows:multi,placeholder:ph||''}):h('input',{class:'u-in',type:'text',placeholder:ph||''});e.value=it[k]||'';f[k]=e;form.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},lab),e))}
  if(it.kind==='titulo'){field('eyebrow','Arriba (pequeño)',0,'Prédica');field('title','Título',2);field('sub','Debajo',0,'Predicador o serie')}
  else if(it.kind==='punto'){field('n','Número o letra',0,'1');field('text','Texto',4)}
  else if(it.kind==='verso'){field('ref','Cita',0,'Juan 3:16');field('text','Texto',5);field('ver','Versión',0,'RVR1960')}
  else if(it.kind==='texto'){field('text','Texto',5)}
  else if(it.kind==='imagen'){
    var img=h('img',{class:'ts-imgpv',src:it.src||null,alt:''});
    var inp=h('input',{type:'file',accept:'image/*',onchange:function(e){var file=e.target.files[0];if(!file)return;shrink(file,1600).then(function(u){it.src=u;img.src=u})}});
    form.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Imagen'),inp,img));
  }
  form.appendChild(h('p',{class:'ts-hint'},'Pon una palabra entre *asteriscos* para que brille.'));
  var close=API.dlg(title||(ITEM_NAMES[it.kind]||'Diapositiva'),form,[
    h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar'),
    h('button',{class:'u-btn pri',type:'button',onclick:function(){Object.keys(f).forEach(function(k){it[k]=f[k].value});close();done(it)}},'Listo')]);
}
function shrink(file,max){
  return new Promise(function(res){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82))};im.src=u});
}

function libDeck(b){
  var n=deckNames.length;
  b.appendChild(h('p',{class:'ts-state '+(n?'ok':'')},n?('✓ '+n+(n===1?' anuncio listo en las pantallas':' anuncios listos en las pantallas')):'Preparando los anuncios…'));
  b.appendChild(h('p',{class:'ts-hint'},'Se toman solos de la sección Anuncios y se actualizan cada vez que alguien los cambia. Haz clic en uno, en el centro, para pasarlo.'));
  if(deckSkipped)b.appendChild(h('p',{class:'ts-hint'},deckSkipped+(deckSkipped===1?' anuncio no sale porque ya pasó su fecha.':' anuncios no salen porque ya pasó su fecha.')+' Para que salgan, cambia la fecha en Anuncios.'));
}
function openDeck(){C.item={kind:'deck'};C.cards=deckNames.map(function(n,i){return {kind:'anuncio',label:(i<9?'0':'')+(i+1)+' · '+n,i:i,thumb:deckThumbs[i]}});C.live=S.show==='anuncios'&&S.deck?S.deck.i:-1;drawCards()}

/* =====================================================================
   IMÁGENES Y VIDEOS + PUENTE CON ARPA
   Los archivos viven en el servidor (carpeta "multimedia"). El video sale sin sonido en las pantallas;
   el sonido sale de Arpa (la compu conectada a la consola de audio), o de esta compu si se elige.
   Todos siguen el mismo reloj: MS = {id, playing, pos, at}. Ver servidor/PUENTE-ARPA.md
   ===================================================================== */
var MS=null,localMedia=[],audioEl=null;
function mediaAll(){return Link.srv?Link.media:localMedia}
function mKind(m){return /^video\//.test(m.type||'')||/\.(mp4|webm|mov|m4v)$/i.test(m.name||'')?'video':'image'}
/* ---------- Miniaturas de Medios ----------
   Antes cada tarjeta cargaba el archivo completo (fotos de varios MB y un <video> por tarjeta) cada vez que se dibujaba.
   Ahora se saca una vez una imagen chica (y lo que dura el video), se guarda en este navegador y se reutiliza.
   Solo se preparan las que se ven, de una en una, para no quitarle fuerza a lo que está en vivo. */
var TH=(function(){
  var mem={},wait={},queue=[],busy=false,dbp=null,io=null;
  function key(m){return m.url+'|'+(m.size||0)+'|'+(m.name||'')}
  function db(){if(!dbp)dbp=new Promise(function(res,rej){var r=indexedDB.open('taber-miniaturas',1);r.onupgradeneeded=function(){r.result.createObjectStore('t')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}});return dbp}
  function store(mode,fn){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('t',mode),q=fn(t.objectStore('t'));t.oncomplete=function(){res(q&&q.result)};t.onerror=t.onabort=function(){rej(t.error)}})})}
  function shot(src,w,hh,dur){
    return new Promise(function(res,rej){
      if(!w||!hh){rej(new Error('vacío'));return}
      var k=Math.min(1,440/Math.max(w,hh)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(hh*k));
      c.getContext('2d').drawImage(src,0,0,c.width,c.height);
      c.toBlob(function(b){if(b)res({blob:b,dur:dur||0,w:w,h:hh});else rej(new Error('blob'))},'image/jpeg',.8);
    });
  }
  function fromImage(url){return new Promise(function(res,rej){var im=new Image(),t=setTimeout(function(){im.src='';rej(new Error('tiempo'))},20000);
    im.onload=function(){clearTimeout(t);shot(im,im.naturalWidth,im.naturalHeight).then(res,rej)};im.onerror=function(){clearTimeout(t);rej(new Error('imagen'))};im.src=url})}
  function fromVideo(url){return new Promise(function(res,rej){
    var v=document.createElement('video'),fin=false;v.muted=true;v.playsInline=true;v.preload='metadata';
    var end=function(ok,x){if(fin)return;fin=true;clearTimeout(t);v.removeAttribute('src');v.load();if(ok)res(x);else rej(x)};
    var t=setTimeout(function(){end(false,new Error('tiempo'))},15000);
    v.onerror=function(){end(false,new Error('video'))};
    v.onloadedmetadata=function(){var d=isFinite(v.duration)?v.duration:0;v.currentTime=Math.min(1.5,d*.2)||.1};
    v.onseeked=function(){shot(v,v.videoWidth,v.videoHeight,isFinite(v.duration)?v.duration:0).then(function(x){end(true,x)},function(e){end(false,e)})};
    v.src=url;
  })}
  function next(){
    if(busy||!queue.length)return;busy=true;var m=queue.shift(),k=key(m);
    var local=/^blob:/.test(m.url),got=function(r){mem[k]={src:URL.createObjectURL(r.blob),dur:r.dur,w:r.w,h:r.h}};
    (local?Promise.resolve(null):store('readonly',function(s){return s.get(k)}).catch(function(){return null})).then(function(r){
      if(r&&r.blob){got(r);return}
      return (mKind(m)==='video'?fromVideo(m.url):fromImage(m.url)).then(function(x){got(x);if(!local)store('readwrite',function(s){return s.put(x,k)}).catch(function(){})});
    }).catch(function(){mem[k]={bad:true}}).then(function(){busy=false;var w=wait[k]||[];delete wait[k];w.forEach(function(f){f(mem[k])});next()});
  }
  function ask(m,f){var k=key(m);if(mem[k]){f(mem[k]);return}if(wait[k]){wait[k].push(f);return}wait[k]=[f];queue.push(m);next()}
  /* Se borran las de archivos que ya no existen */
  function clean(list){var keep={};list.forEach(function(m){keep[key(m)]=1});store('readonly',function(s){return s.getAllKeys()}).then(function(ks){var old=(ks||[]).filter(function(k){return !keep[k]});if(old.length)return store('readwrite',function(s){old.forEach(function(k){s.delete(k)})})}).catch(function(){})}
  function put(box,m){
    var fill=function(r){
      box.classList.remove('load');
      if(r.bad){box.classList.add('bad');box.appendChild(h('span',{class:'ts-mbad'},icon(mKind(m)),'Sin vista previa'));return}
      box.insertBefore(h('img',{src:r.src,alt:'',draggable:'false'}),box.firstChild);
      var d=box.querySelector('.ts-mdur');if(d&&r.dur)d.textContent=fmtT(r.dur);
    };
    if(mem[key(m)]){fill(mem[key(m)]);return}
    box.classList.add('load');
    if(!window.IntersectionObserver){ask(m,fill);return}
    if(!io)io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);var f=e.target._go;e.target._go=null;if(f)f()})},{rootMargin:'200px'});
    box._go=function(){ask(m,fill)};io.observe(box);
  }
  return {put:put,clean:clean};
})();
var ICONS={
  video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
  image:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  all:'<rect x="3" y="4" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="7" rx="1.5"/><rect x="3" y="14" width="7.5" height="6" rx="1.5"/><rect x="13.5" y="14" width="7.5" height="6" rx="1.5"/>',
  up:'<path d="M12 16V5M7 9.5 12 4.5l5 5"/><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16"/>',
  more:'<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',back:'<path d="m14 6-6 6 6 6"/>'
};
function icon(k){var s=h('i',{class:'ts-ic','aria-hidden':'true'});s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ICONS[k]+'</svg>';return s}
function mediaThumb(m,bare){
  var box=h('span',{class:'ts-mthumb'}),k=mKind(m);
  if(k==='video')box.appendChild(h('span',{class:'ts-mdur'},'Video'));
  if(!bare)box.appendChild(h('span',{class:'ts-mname'},m.name||'Archivo'));
  TH.put(box,m);return box;
}
/* Menú chico que sale del botón que lo abrió. items=[{t:texto, go:función, danger, off}] */
function openMenu(btn,items){
  var old=$('.ts-menu');if(old){old._close();if(old._btn===btn)return}
  var box=h('div',{class:'ts-menu',role:'menu'});
  var close=function(back){if(box._bye)return;box._bye=true;document.removeEventListener('pointerdown',out,true);document.removeEventListener('keydown',key,true);window.removeEventListener('scroll',shut,true);window.removeEventListener('resize',shut);
    btn.setAttribute('aria-expanded','false');if(back&&btn.isConnected)btn.focus();box.classList.remove('ts-menu');box.classList.add('ts-menubye');box.inert=true;TFX.leave(box,function(){box.remove()},{dur:110})};
  var shut=function(){close()};
  var out=function(e){if(!box.contains(e.target)&&!btn.contains(e.target))close()};
  var key=function(e){var l=[].slice.call(box.children),i=l.indexOf(document.activeElement);
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()}
    else if(e.key==='Tab')close()};
  items.filter(Boolean).forEach(function(it){box.appendChild(h('button',{type:'button',role:'menuitem',class:it.danger?'danger':'',onclick:function(){close(true);it.go()}},it.t))});
  box._close=close;box._btn=btn;document.body.appendChild(box);
  var r=btn.getBoundingClientRect(),w=box.offsetWidth,hh=box.offsetHeight,up=r.bottom+6+hh>window.innerHeight&&r.top-6-hh>0;
  box.style.left=Math.max(8,Math.min(window.innerWidth-w-8,r.right-w))+'px';box.style.top=(up?r.top-6-hh:r.bottom+6)+'px';box.style.transformOrigin=up?'100% 100%':'100% 0';
  btn.setAttribute('aria-expanded','true');
  TFX.play(box,[{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],{duration:200,easing:TFX.POP});
  box.children[0].focus({preventScroll:true});
  document.addEventListener('pointerdown',out,true);document.addEventListener('keydown',key,true);window.addEventListener('scroll',shut,true);window.addEventListener('resize',shut);
}
/* ---------- Grupos de medios ----------
   Para ordenar lo de cada prédica o cada parte del culto: «Predica pastor invitado», «Predica pastor Ismael Alas»…
   Cada grupo guarda sus archivos en orden (se enumeran 1, 2, 3…) y puede tener subgrupos adentro.
   D.mgroups=[{id,name,items:[url],kids:[...]}]. Se guarda en biblioteca.json con todo lo demás.
   Los archivos no se copian: un mismo archivo puede estar en varios grupos, y quitarlo de un grupo no lo borra. */
function mgRoot(){if(!D.mgroups)D.mgroups=[];return D.mgroups}
function mgPath(id,list,path){list=list||mgRoot();path=path||[];for(var i=0;i<list.length;i++){var g=list[i],p=path.concat([g]);if(g.id===id)return p;var r=mgPath(id,g.kids||[],p);if(r)return r}return null}
function mgCur(){var p=C.mgroup?mgPath(C.mgroup):null;if(!p){C.mgroup=null;return null}return p[p.length-1]}
function mgParentList(g){var p=mgPath(g.id);return p&&p.length>1?p[p.length-2].kids:mgRoot()}
function mgMedia(g){var all=mediaAll();return (g.items||[]).map(function(u){return all.filter(function(m){return m.url===u})[0]}).filter(Boolean)}
function mgCount(g){return mgMedia(g).length+(g.kids||[]).reduce(function(a,k){return a+mgCount(k)},0)}
function mgOpen(id){C.mgroup=id||null;C.tab='media';drawLib();openMedia()}
function mgName(title,start,cb){
  var inp=h('input',{class:'u-in',type:'text',value:start||'',placeholder:'Ej.: Predica pastor invitado',onkeydown:function(e){if(e.key==='Enter'){e.preventDefault();ok()}}});
  var ok=function(){var v=inp.value.trim();if(!v){inp.focus();return}close();cb(v)};
  var close=API.dlg(title,h('div',{class:'ts-form'},inp),[
    h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar'),
    h('button',{class:'u-btn pri',type:'button',onclick:ok},'Guardar')],true);
  setTimeout(function(){inp.focus();inp.select()},30);
}
function mgNew(parent){
  mgName(parent?'Nuevo subgrupo en «'+parent.name+'»':'Nuevo grupo','',function(v){
    var g={id:'g'+uid(),name:v,items:[],kids:[]};
    if(parent){parent.kids=parent.kids||[];parent.kids.push(g)}else mgRoot().push(g);
    save();mgOpen(g.id);API.toast('✓ Grupo «'+v+'» listo');
  });
}
function mgRename(g){mgName('Cambiar nombre',g.name,function(v){g.name=v;save();drawLib();openMedia()})}
function mgDelete(g){
  var n=(g.kids||[]).length;
  API.ask('¿Borrar el grupo «'+g.name+'»'+(n?' y sus '+n+(n===1?' subgrupo':' subgrupos'):'')+'? Las imágenes y videos no se borran: siguen en «Todos los medios».','Borrar grupo').then(function(y){
    if(!y)return;var p=mgPath(g.id),list=mgParentList(g),i=list.indexOf(g);if(i>=0)list.splice(i,1);
    save();mgOpen(p&&p.length>1?p[p.length-2].id:null);
  });
}
function mgMove(g,url,d){var a=g.items,i=a.indexOf(url),j=i+d;if(i<0||j<0||j>=a.length)return;a.splice(i,1);a.splice(j,0,url);save();mdFlip(openMedia)}
function mgRemove(g,url){var i=g.items.indexOf(url);if(i>=0)g.items.splice(i,1);save();mdFlip(mdRefresh);API.toast('Se quitó del grupo (el archivo sigue en «Todos los medios»).')}
function mgMoveGroup(g,d){var list=mgParentList(g),i=list.indexOf(g),j=i+d;if(i<0||j<0||j>=list.length)return;list.splice(i,1);list.splice(j,0,g);save();drawLib();openMedia()}
/* Elegir qué archivos van en el grupo: se enumeran en el orden en que se tocan */
function mgPick(g){
  var sel=(g.items||[]).slice(),all=mediaAll();
  var grid=h('div',{class:'ts-bgpick ts-mgpick'});
  var draw=function(){
    grid.innerHTML='';
    all.forEach(function(m){
      var k=sel.indexOf(m.url);
      var b=h('button',{type:'button',class:'ts-bgpk'+(k>=0?' on':''),'aria-pressed':k>=0?'true':'false',onclick:function(){var i=sel.indexOf(m.url),st=grid.scrollTop;if(i>=0)sel.splice(i,1);else sel.push(m.url);draw();grid.scrollTop=st}},mediaThumb(m));
      if(k>=0)b.appendChild(h('span',{class:'ts-anum'},String(k+1)));
      grid.appendChild(b);
    });
    cnt.textContent=sel.length?sel.length+(sel.length===1?' elegido':' elegidos'):'Ninguno elegido';
  };
  var cnt=h('b',{});
  var body=h('div',{class:'ts-form'},
    h('p',{},'Toca las imágenes y videos que van en «'+g.name+'», en el orden en que se van a usar. El número es su orden; tócalo otra vez para quitarlo.'),
    all.length?grid:h('p',{class:'ts-hint'},'Todavía no hay imágenes ni videos. Súbelos con «Subir».'),cnt);
  draw();
  var close=API.dlg('Archivos de «'+g.name+'»',body,[
    h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar'),
    h('button',{class:'u-btn pri',type:'button',onclick:function(){
      /* Los que no se ven aquí (por ejemplo, de una página sin el programa) se conservan al final */
      var keep=(g.items||[]).filter(function(u){return !all.some(function(m){return m.url===u})});
      g.items=sel.concat(keep);save();close();drawLib();openMedia()}},'Listo')]);
}
/* Grupos en la columna izquierda: dónde buscar */
function mgTree(){
  var cur=C.mgroup,box=h('div',{class:'ts-mgtree'});
  box.appendChild(h('button',{type:'button',class:'ts-mgrow'+(!cur?' on':''),'aria-current':!cur?'true':'false',onclick:function(){mgOpen(null)}},icon('all'),h('span',{},'Todos los medios'),h('small',{},String(mediaAll().length))));
  mdAllGroups().forEach(function(x){var g=x.g;
    box.appendChild(mdDropOn(h('button',{type:'button',class:'ts-mgrow'+(cur===g.id?' on':''),'aria-current':cur===g.id?'true':'false',style:'padding-left:'+(10+x.lvl*18)+'px',title:x.path,onclick:function(){mgOpen(g.id)}},
      icon('folder'),h('span',{},g.name),h('small',{},String(mgCount(g)))),g));
  });
  return box;
}
/* ---------- La vista de Medios ----------
   Izquierda: solo dónde buscar (todos o un grupo). Centro: los grupos como carpetas y abajo los archivos.
   Un clic lo pasa a las pantallas; lo demás (agregar a un grupo, borrar…) está en el botón ⋯ de cada archivo.
   Subir: botón o arrastrar los archivos a la ventana. En un grupo se arrastra para ordenar; sobre una carpeta, para agregar. */
var MV={q:'',kind:'',gid:null,known:null,fresh:{}},MU=[],muBusy=false,mdDrag=null;
function mdPlural(n,a,b){return n+' '+(n===1?a:b)}
function mdBase(){var g=mgCur();return g?mgMedia(g):mediaAll()}
function mdFiltered(){return !!(MV.q.trim()||MV.kind)}
function mdCards(){
  var g=mgCur(),base=mdBase(),f=noAcc(MV.q).trim();
  C.cards=base.map(function(m,i){return {kind:'media',label:(g?(i+1)+' · ':'')+m.name,m:m,n:g?i+1:0}})
    .filter(function(c){return (!MV.kind||mKind(c.m)===MV.kind)&&(!f||noAcc(c.m.name).indexOf(f)>=0)});
  C.live=-1;if(S.media)C.cards.forEach(function(c,i){if(c.m.id===S.media.id&&S.show==='media')C.live=i});
}
function openMedia(){
  if(MV.gid!==(C.mgroup||null)){MV.gid=C.mgroup||null;MV.q='';MV.kind=''}
  C.item={kind:'media'};mdCards();drawCards();
}
/* Volver a dibujar sin sacar a nadie de donde está (por ejemplo, si ya se pasó a una canción mientras subía un video) */
function mdRefresh(){if(C.tab==='media')drawLib();if(C.item&&C.item.kind==='media')openMedia()}
function mdPick(){
  if(!el.mdIn){el.mdIn=h('input',{type:'file',accept:'image/*,video/*',multiple:true,hidden:true,id:'tsMediaIn',onchange:function(e){var f=[].slice.call(e.target.files);e.target.value='';mdUpload(f)}});document.body.appendChild(el.mdIn)}
  el.mdIn.click();
}
function mdUpload(files){
  var ok=[].slice.call(files||[]).filter(function(f){return /^(image|video)\//.test(f.type)||/\.(mp4|m4v|mov|webm|jpe?g|png|webp|gif)$/i.test(f.name)});
  if(!ok.length){if(files&&files.length)API.toast('Aquí solo van imágenes y videos.');return}
  var g=mgCur();
  ok.forEach(function(f){MU.push({f:f,gid:g?g.id:null,p:0,st:'espera'})});
  drawUploads();muNext();
}
function muNext(){
  if(muBusy)return;var j=MU.filter(function(x){return x.st==='espera'})[0];
  if(!j){
    var good=MU.filter(function(x){return x.st==='listo'}).length;
    if(good)API.toast('✓ '+mdPlural(good,'archivo listo','archivos listos'));
    MU=MU.filter(function(x){return x.st==='error'});drawUploads();return;
  }
  muBusy=true;j.st='sube';drawUploads();
  Link.upload(j.f,function(p){j.p=p;if(j.bar)j.bar.style.transform='scaleX('+p.toFixed(3)+')';if(j.pct)j.pct.textContent=p>=1?'Guardando…':Math.round(p*100)+' %'}).then(function(url){
    if(!url)throw new Error('sin dirección');
    if(!Link.srv)localMedia.push({id:'l'+uid(),url:url,name:j.f.name,type:j.f.type,size:j.f.size,from:'taber'});
    var p=j.gid?mgPath(j.gid):null,g=p&&p[p.length-1];
    if(g){g.items=g.items||[];if(g.items.indexOf(url)<0){g.items.push(url);save()}}
    MV.fresh[url]=1;j.st='listo';mdRefresh();
  }).catch(function(){j.st='error';API.toast('No se pudo subir «'+j.f.name+'».')}).then(function(){muBusy=false;drawUploads();muNext()});
}
function drawUploads(){
  var U=el.uploads;if(!U)return;U.innerHTML='';U.hidden=!MU.length;
  var left=MU.filter(function(x){return x.st==='espera'}).length;
  MU.forEach(function(j){
    if(j.st==='espera'||j.st==='listo')return;
    U.appendChild(h('div',{class:'ts-up'+(j.st==='error'?' err':'')},icon(/^video/.test(j.f.type)?'video':'image'),h('b',{},j.f.name),
      j.st==='error'?h('button',{type:'button',class:'u-btn sm',onclick:function(){j.st='espera';j.p=0;drawUploads();muNext()}},'Reintentar'):(j.pct=h('small',{},j.p>=1?'Guardando…':Math.round(j.p*100)+' %')),
      j.st==='error'?h('button',{type:'button',class:'u-btn sm',onclick:function(){MU.splice(MU.indexOf(j),1);drawUploads()}},'Quitar'):h('span',{class:'ts-upbar'},j.bar=h('i',{style:'transform:scaleX('+j.p+')'}))));
  });
  if(left)U.appendChild(h('small',{class:'ts-upleft'},left===1?'Falta 1 más':'Faltan '+left+' más'));
}
/* Grupos: agregar, quitar y ordenar */
function mdAllGroups(){var out=[],walk=function(l,p){l.forEach(function(g){out.push({g:g,lvl:p.length,path:p.concat([g.name]).join(' › ')});walk(g.kids||[],p.concat([g.name]))})};walk(mgRoot(),[]);return out}
function mdAdd(g,url){g.items=g.items||[];if(g.items.indexOf(url)>=0){API.toast('Ya estaba en «'+g.name+'».');return}g.items.push(url);save();mdRefresh();API.toast('✓ Agregado a «'+g.name+'»')}
function mdToGroups(m){
  var list=h('div',{class:'ts-mdglist'});
  mdAllGroups().forEach(function(x){
    list.appendChild(h('label',{class:'ts-mdgopt',style:'margin-left:'+x.lvl*20+'px'},h('input',{type:'checkbox',checked:(x.g.items||[]).indexOf(m.url)>=0,onchange:function(e){
      var a=x.g.items=x.g.items||[],i=a.indexOf(m.url);if(e.target.checked&&i<0)a.push(m.url);if(!e.target.checked&&i>=0)a.splice(i,1);save();mdRefresh()}}),icon('folder'),h('span',{},x.g.name)));
  });
  var close=API.dlg('Agregar a un grupo',h('div',{class:'ts-form'},h('p',{},'Marca en qué grupos va «'+m.name+'». Puede estar en varios.'),
    list.children.length?list:h('p',{class:'ts-hint'},'Todavía no hay grupos.')),[
    h('button',{class:'u-btn',type:'button',onclick:function(){close();mgName('Nuevo grupo','',function(v){mgRoot().push({id:'g'+uid(),name:v,items:[m.url],kids:[]});save();mdRefresh();API.toast('✓ Grupo «'+v+'» creado con este archivo')})}},'+ Nuevo grupo'),
    h('button',{class:'u-btn pri',type:'button',onclick:function(){close()}},'Listo')],true);
}
function mdDelete(m){
  var seq=D.songs.filter(function(s){return seqMedia(s)===m})[0];
  if(seq){API.toast('Es la video secuencia de «'+seq.title+'»: no se puede borrar.');return}
  if(S.media&&S.media.id===m.id&&S.show==='media'||S.bg&&S.bg.src===m.url){API.toast('Ese archivo está en las pantallas. Quítalo de ahí antes de borrarlo.');return}
  var bg=D.songs.filter(function(s){return s.bg&&s.bg.url===m.url}),gs=mdAllGroups().filter(function(x){return (x.g.items||[]).indexOf(m.url)>=0});
  API.ask('¿Borrar «'+m.name+'» para siempre?'+(gs.length?' También sale de '+gs.map(function(x){return '«'+x.g.name+'»'}).join(', ')+'.':'')+(bg.length?' Es el fondo de '+bg.map(function(s){return '«'+s.title+'»'}).join(', ')+'.':''),'Borrar archivo').then(function(y){
    if(!y)return;
    /* Pudo cambiar mientras se confirmaba */
    if(S.media&&S.media.id===m.id&&S.show==='media'){API.toast('Ese archivo está en las pantallas. No se borró.');return}
    (Link.srv?fetch('/api/media/'+encodeURIComponent(m.id),{method:'DELETE'}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.error||'')})}):Promise.resolve()).then(function(){
      if(Link.srv)Link.media=Link.media.filter(function(x){return x.id!==m.id});else{localMedia=localMedia.filter(function(x){return x.id!==m.id});URL.revokeObjectURL(m.url)}
      mdAllGroups().forEach(function(x){if(x.g.items)x.g.items=x.g.items.filter(function(u){return u!==m.url})});
      bg.forEach(function(s){delete s.bg});
      if(S.media&&S.media.id===m.id){S.media=null;MS=null;if(prevContent==='media')prevContent=null;push()}
      save();mdFlip(mdRefresh);API.toast('Archivo borrado');
    }).catch(function(e){API.toast(e&&e.message&&/secuencia/.test(e.message)?e.message:'No se pudo borrar el archivo.')});
  });
}
function mdFlip(fn){TFX.flip(function(){return el.mid.querySelectorAll('.ts-mcard')},function(e){return e.getAttribute('data-u')},fn)}
function mgMoveTo(g,url,to){var a=g.items,i=a.indexOf(url);if(i<0||i===to)return;a.splice(i,1);a.splice(to>i?to-1:to,0,url);save();mdFlip(openMedia)}
function mdGroupMenu(btn,g){
  openMenu(btn,[{t:'Nuevo subgrupo',go:function(){mgNew(g)}},{t:'Cambiar nombre',go:function(){mgRename(g)}},
    {t:'Subir en la lista',go:function(){mgMoveGroup(g,-1)}},{t:'Bajar en la lista',go:function(){mgMoveGroup(g,1)}},{t:'Borrar grupo…',danger:true,go:function(){mgDelete(g)}}]);
}
function mdFileMenu(btn,c){
  var g=mgCur(),m=c.m,i=g?g.items.indexOf(m.url):-1,F=mdFiltered(),last=g&&c.n===mgMedia(g).length;
  openMenu(btn,[{t:'Agregar a un grupo…',go:function(){mdToGroups(m)}},
    g&&!F&&c.n>1?{t:'Mover antes',go:function(){mgMove(g,m.url,-1)}}:null,
    g&&!F&&!last?{t:'Mover después',go:function(){mgMove(g,m.url,1)}}:null,
    i>=0?{t:'Quitar de este grupo',go:function(){mgRemove(g,m.url)}}:null,
    {t:'Borrar archivo…',danger:true,go:function(){mdDelete(m)}}]);
}
/* Soltar un archivo de Medios sobre una carpeta (centro o izquierda) lo agrega a ese grupo */
function mdDropOn(node,g){
  node.addEventListener('dragover',function(e){if(!mdDrag)return;e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';node.classList.add('drop')});
  node.addEventListener('dragleave',function(e){if(!node.contains(e.relatedTarget))node.classList.remove('drop')});
  node.addEventListener('drop',function(e){if(!mdDrag)return;e.preventDefault();e.stopPropagation();node.classList.remove('drop');var u=mdDrag;mdDrag=null;mdAdd(g,u)});
  return node;
}
function mdFolder(g){
  var ms=mgMedia(g);(g.kids||[]).forEach(function(k){if(ms.length<3)ms=ms.concat(mgMedia(k))});
  var n=mgCount(g),k=(g.kids||[]).length,cov=h('span',{class:'ts-mdcov n'+Math.min(3,ms.length)},ms.length?ms.slice(0,3).map(function(m){return mediaThumb(m,true)}):icon('folder'));
  return mdDropOn(h('button',{type:'button',class:'ts-mdfold','data-g':g.id,onclick:function(){mgOpen(g.id)}},cov,
    h('span',{class:'ts-mdftx'},icon('folder'),h('span',{},h('b',{},g.name),h('small',{},(n?mdPlural(n,'archivo','archivos'):'Vacío')+(k?' · '+mdPlural(k,'subgrupo','subgrupos'):''))))),g);
}
function mdCard(c,i){
  var m=c.m,k=mKind(m),g=mgCur(),th=mediaThumb(m,true);
  if(c.n)th.appendChild(h('span',{class:'ts-mnum'},String(c.n)));
  th.appendChild(h('span',{class:'ts-mgo'},'Pasar a pantallas'));
  th.appendChild(h('span',{class:'ts-mlive'},'En vivo'));
  th.appendChild(h('span',{class:'ts-mnext'},'Sigue'));
  var btn=h('button',{type:'button',class:'ts-cardbtn anu ts-mbtn',title:'Pasar «'+m.name+'» a las pantallas','aria-label':m.name+', pasar a las pantallas',onclick:function(){manualTake(c);goCard(i)}},th);
  var more=h('button',{type:'button',class:'ts-mmore','aria-label':'Más opciones de '+m.name,'aria-haspopup':'menu',onclick:function(){mdFileMenu(more,c)}},icon('more'));
  var play=k==='video'?h('button',{type:'button',class:'ts-mplay',onclick:function(){mdToggle()}},'▶ Reproducir'):null;
  var card=h('div',{class:'ts-mcard k-'+k,'data-u':m.url,draggable:'true'},btn,play,
    h('div',{class:'ts-mfoot'},icon(k),h('span',{class:'ts-mft'},h('b',{title:m.name},m.name.replace(/\.[a-z0-9]{2,4}$/i,'')),h('small',{},(k==='video'?'Video':'Imagen')+(m.from==='arpa'?' · de Arpa':''))),more));
  card.addEventListener('dragstart',function(e){mdDrag=m.url;card.classList.add('drag');try{e.dataTransfer.setData('text/plain',m.name);e.dataTransfer.effectAllowed='copyMove'}catch(x){}});
  card.addEventListener('dragend',function(){mdDrag=null;card.classList.remove('drag');[].forEach.call(document.querySelectorAll('.ts-mcard.bef,.ts-mcard.aft'),function(x){x.classList.remove('bef','aft')})});
  if(g&&!mdFiltered()){
    var side=function(e){var r=card.getBoundingClientRect();return e.clientX>r.left+r.width/2};
    card.addEventListener('dragover',function(e){if(!mdDrag||mdDrag===m.url)return;e.preventDefault();e.dataTransfer.dropEffect='move';var a=side(e);card.classList.toggle('aft',a);card.classList.toggle('bef',!a)});
    card.addEventListener('dragleave',function(e){if(!card.contains(e.relatedTarget))card.classList.remove('bef','aft')});
    card.addEventListener('drop',function(e){if(!mdDrag||mdDrag===m.url)return;e.preventDefault();var u=mdDrag,to=g.items.indexOf(m.url)+(side(e)?1:0);mdDrag=null;card.classList.remove('bef','aft');mgMoveTo(g,u,to)});
  }
  return card;
}
/* Solo los archivos: al buscar no se vuelve a dibujar el resto, así no se pierde lo que se está escribiendo */
function drawMediaGrid(){
  var G=el.mdGrid,g=mgCur();if(!G)return;G.innerHTML='';
  C.cards.forEach(function(c,i){G.appendChild(mdCard(c,i))});
  if(!C.cards.length){
    var F=mdFiltered();
    G.appendChild(F?h('div',{class:'ts-mdempty sm'},h('b',{},'No hay nada con ese nombre'),h('button',{type:'button',class:'u-btn sm',onclick:function(){MV.q='';MV.kind='';openMedia()}},'Ver todo'))
      :h('div',{class:'ts-mdempty'},icon('up'),h('b',{},g?'«'+g.name+'» todavía está vacío':'Aquí van tus imágenes y videos'),h('p',{},'Arrastra los archivos hasta aquí, o búscalos en la computadora.'),
        h('div',{class:'ts-row wrap'},h('button',{type:'button',class:'u-btn pri',onclick:mdPick},'Subir archivos'),g&&mediaAll().length?h('button',{type:'button',class:'u-btn',onclick:function(){mgPick(g)}},'Elegir de los que ya hay'):null)));
  }
  /* Lo recién subido entra con un salto, para que se vea dónde quedó */
  [].forEach.call(G.children,function(e){var u=e.getAttribute('data-u');if(u&&MV.fresh[u]){delete MV.fresh[u];TFX.pop(e)}});
  mdMarks();
}
function drawMediaView(M){
  var g=mgCur(),path=g?mgPath(g.id):[],base=mdBase(),all=mediaAll().length;
  var title=h('div',{class:'ts-mdtitle'});
  if(g){
    var up=path.length>1?path[path.length-2]:null;
    title.appendChild(h('button',{type:'button',class:'ts-mdback','aria-label':'Volver a '+(up?up.name:'Todos los medios'),onclick:function(){mgOpen(up?up.id:null)}},icon('back')));
    var cr=h('nav',{class:'ts-mdcrumbs','aria-label':'Dónde estás'},h('button',{type:'button',onclick:function(){mgOpen(null)}},'Todos los medios'));
    path.slice(0,-1).forEach(function(p){cr.appendChild(h('span',{'aria-hidden':'true'},'›'));cr.appendChild(h('button',{type:'button',onclick:function(){mgOpen(p.id)}},p.name))});
    title.appendChild(h('div',{},cr,h('h2',{},g.name)));
  }else title.appendChild(h('div',{},h('h2',{},'Todos los medios')));
  var gm=null;
  M.appendChild(h('div',{class:'ts-mdtop'},title,h('div',{class:'ts-mdacts'},
    g&&all?h('button',{class:'u-btn',type:'button',onclick:function(){mgPick(g)}},'Elegir de Medios'):null,
    h('button',{class:'u-btn pri',type:'button',onclick:mdPick},icon('up'),g?'Subir aquí':'Subir'),
    g?(gm=h('button',{class:'u-btn ts-mdmore',type:'button','aria-label':'Más opciones del grupo','aria-haspopup':'menu',onclick:function(){mdGroupMenu(gm,g)}},icon('more'))):null)));
  el.uploads=h('div',{class:'ts-ups',role:'status'});M.appendChild(el.uploads);drawUploads();
  var kids=g?(g.kids||[]):mgRoot();
  if(kids.length||!g&&all)M.appendChild(h('section',{class:'ts-mdsec','aria-label':g?'Subgrupos':'Grupos'},
    h('div',{class:'ts-mdsh'},h('h3',{},g?'Subgrupos':'Grupos'),kids.length?null:h('small',{},'Junta en uno lo de cada prédica o parte del culto.')),
    h('div',{class:'ts-mdfolds'},kids.map(mdFolder),h('button',{type:'button',class:'ts-mdnew',onclick:function(){mgNew(g)}},icon('plus'),g?'Nuevo subgrupo':'Nuevo grupo'))));
  var nv=base.filter(function(m){return mKind(m)==='video'}).length,ni=base.length-nv,head=h('div',{class:'ts-mdsh'},h('h3',{},'Archivos'));
  if(base.length){
    head.appendChild(h('small',{},g?'Van en este orden. Arrástralos para cambiarlo; con → pasas al siguiente.':'Toca uno para pasarlo a las pantallas.'));
    var tools=h('div',{class:'ts-mdtools'});
    if(nv&&ni){var seg=h('div',{class:'ts-seg ts-mdseg',role:'tablist','aria-label':'Qué mostrar'},[['','Todos',base.length],['image','Imágenes',ni],['video','Videos',nv]].map(function(x){
      return h('button',{type:'button',role:'tab','data-k':x[0],'aria-selected':MV.kind===x[0]?'true':'false',onclick:function(e){MV.kind=x[0];
        [].forEach.call(seg.children,function(b){b.setAttribute('aria-selected',b===e.currentTarget?'true':'false')});TFX.glide('medios-tipo',e.currentTarget);mdCards();drawMediaGrid();TFX.enter(el.mdGrid.children,{y:6,step:10,dur:180})}},x[1]+' ',h('span',{},String(x[2])))}));tools.appendChild(seg)}
    if(base.length>6||MV.q)tools.appendChild(h('input',{class:'u-in',type:'search',placeholder:'Buscar por nombre','aria-label':'Buscar en Medios','data-keep':'mq',value:MV.q,oninput:function(e){MV.q=e.target.value;mdCards();drawMediaGrid()}}));
    if(tools.children.length)head.appendChild(tools);
  }
  M.appendChild(h('section',{class:'ts-mdsec','aria-label':'Archivos'},base.length?head:null,el.mdGrid=h('div',{class:'ts-cards ts-mgrid'})));
  drawMediaGrid();
}
/* Qué tarjeta está en vivo, cuál sigue y el botón ▶ de la que está en vivo */
function mdToggle(){
  if(MS&&MS.playing&&!mEnded())mPause();
  else{if(mEnded())MS.pos=0,MS.at=OUTM.CLOCK.now(),MS.playing=false;mPlay()}
}
function mEnded(){var d=audioEl&&audioEl.duration;return !!(MS&&d&&isFinite(d)&&curPos()>=d-.05)}
function mPlayLab(){return mEnded()?'⟲ Ver otra vez':MS&&MS.playing?'⏸ Pausa':'▶ Reproducir'}
function mdMarks(){
  if(!C.item||C.item.kind!=='media'||!el.mdGrid)return;
  var g=mgCur(),air=S.show==='media'&&S.media;
  [].forEach.call(el.mdGrid.querySelectorAll('.ts-mcard'),function(e,i){
    var c=C.cards[i],on=!!(air&&c&&c.m.id===air.id);
    e.classList.toggle('on',on);e.classList.toggle('next',!!(g&&C.live>=0&&i===C.live+1));
    e.firstChild.classList.toggle('live',on);
    var p=e.querySelector('.ts-mplay');if(p&&on)p.textContent=mPlayLab();
  });
}
/* Archivos arrastrados desde la computadora. Fuera de Medios no hacen nada (si no, el navegador abriría el archivo y se cerraría la consola) */
(function(){
  var has=function(e){return document.body.classList.contains('ts-mode')&&!mdDrag&&e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],'Files')>=0},T=0;
  var can=function(){return C.item&&C.item.kind==='media'&&!document.querySelector('.u-modal:not(.bye)')};
  var hide=function(){clearTimeout(T);if(el.mid)el.mid.classList.remove('dropping')};
  document.addEventListener('dragover',function(e){if(!has(e))return;e.preventDefault();if(!can()){e.dataTransfer.dropEffect='none';return}e.dataTransfer.dropEffect='copy';el.mid.classList.add('dropping');clearTimeout(T);T=setTimeout(hide,300)});
  document.addEventListener('drop',function(e){if(!has(e))return;e.preventDefault();hide();if(can())mdUpload(e.dataTransfer.files)});
})();
function libMedia(b){
  var hd=h('div',{class:'ts-mdlh'},h('b',{},'Grupos'),h('button',{type:'button',title:'Nuevo grupo','aria-label':'Nuevo grupo',onclick:function(){mgNew(null)}},icon('plus')));
  b.appendChild(hd);b.appendChild(mgTree());
  var opts=[['arpa','De Arpa (la compu de la consola de audio)'],['aqui','De esta computadora'],['no','Sin sonido']],cur=D.set.maudio||'arpa',short={arpa:'de Arpa',aqui:'de esta compu',no:'apagado'};
  var out=h('b',{},short[cur]);
  b.appendChild(h('details',{class:'ts-mdsnd'},h('summary',{},'Sonido de los videos: ',out),
    h('select',{class:'u-sel','aria-label':'¿De dónde sale el sonido del video?',onchange:function(e){D.set.maudio=e.target.value;out.textContent=short[e.target.value];save();followAudio();drawTransport()}},
      opts.map(function(o){return h('option',{value:o[0],selected:cur===o[0]?'':null},o[1])})),
    cur==='arpa'&&!Link.arpa?h('p',{class:'ts-hint'},'Arpa no está conectada: ahora mismo los videos no se oyen.'):null));
  if(!Link.srv)b.appendChild(h('p',{class:'ts-hint'},'Sin el programa Taber Screens los archivos solo duran mientras esté abierta esta página, y no llegan a Arpa.'));
}
/* Pasa una imagen o video a las pantallas. play: empezar a reproducir ya */
function showMedia(m,play,pos,at,seq){
  var kind=mKind(m);
  MS={id:m.id,playing:!!play&&kind==='video',pos:+pos||0,at:+at||OUTM.CLOCK.now(),loop:false};
  S.media={id:m.id,src:m.url,kind:kind,name:m.name,sync:MS};if(seq)S.media.seq=seq.title||true;
  if(isContent(S.show)&&S.show!=='media')prevContent=S.show;
  S.show='media';prevContent='media';
  if(C.item&&C.item.kind==='media')C.cards.forEach(function(c,i){if(c.m.id===m.id)C.live=i});
  push();if(kind==='video'){Link.sendSync(MS)}
  drawTransport();
}
function curPos(){return MS?OUTM.syncTarget(MS,audioEl&&audioEl.duration||0):0}
function setSync(o){if(!MS)return;MS=Object.assign({},MS,{pos:curPos(),at:OUTM.CLOCK.now()},o);if(S.media)S.media.sync=MS;Link.sendSync(MS);drawTransport()}
function mPlay(){if(S.show!=='media'&&S.media){S.show='media';push()}setSync({playing:true})}
function mPause(){setSync({playing:false})}
function mRestart(){setSync({pos:0})}
function transport(){return h('div',{class:'ts-transport'})}
function fmtT(t){t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+(t%60<10?'0':'')+t%60}
var trT=0,trHold=false;
/* Un solo cambio puede pedir esto varias veces seguidas: se dibuja una vez, en cuanto termina */
var trSoon=false;
function drawTransport(){if(trSoon)return;trSoon=true;Promise.resolve().then(function(){trSoon=false;paintTransport()})}
function paintTransport(){
  mdMarks();
  var T=el.transport;if(!T||!T.isConnected||trHold)return;
  T.innerHTML='';T.hidden=!S.media;clearInterval(trT);
  if(!S.media)return;
  var vid=S.media.kind==='video',on=S.show==='media';
  T.className='ts-transport'+(on?' on':'');
  T.appendChild(h('div',{class:'ts-trhead'},icon(vid?'video':'image'),h('b',{class:'ts-trname',title:S.media.name||''},S.media.name||''),
    on?h('span',{class:'ts-trlive'},'En vivo'):h('button',{class:'u-btn sm',type:'button',onclick:function(){S.show='media';prevContent='media';push()}},'Volver a mostrarlo')));
  if(!vid)return;
  var len=function(){var d=audioEl&&audioEl.duration;return d&&isFinite(d)?d:0};
  var btn=h('button',{class:'u-btn pri ts-trplay',type:'button',onclick:mdToggle},mPlayLab());
  var time=el.trTime=h('span',{class:'ts-trtime'});
  /* Barra del video: se arrastra para ir a otra parte; las pantallas brincan al soltarla */
  var bar=h('input',{type:'range',class:'u-rng ts-trbar','aria-label':'Parte del video',min:0,max:len()||1,step:.1,value:0,disabled:!len(),
    oninput:function(){trHold=true;paint(+bar.value)},onchange:function(){trHold=false;setSync({pos:+bar.value});bar.blur()}});
  var paint=function(t){var d=len();time.textContent=fmtT(t)+(d?' / '+fmtT(d):'');bar.style.setProperty('--p',(d?Math.min(100,t/d*100):0)+'%')};
  var tick=function(){if(trHold)return;var t=curPos(),d=len();bar.value=t;paint(t);var l=mPlayLab();if(btn.textContent!==l){btn.textContent=l;mdMarks()}};
  T.appendChild(bar);
  T.appendChild(h('div',{class:'ts-trrow'},btn,h('button',{class:'u-btn sm',type:'button',title:'Volver al inicio del video',onclick:mRestart},'⟲ Inicio'),time));
  var snd=D.set.maudio||'arpa';
  T.appendChild(h('small',{class:'ts-hint'},snd==='arpa'?(Link.arpa?'Sonido: sale de Arpa ✓':'Sonido: Arpa no está conectada, no se oye'):snd==='aqui'?'Sonido: de esta computadora':'Sin sonido'));
  tick();trT=setInterval(function(){if(!bar.isConnected){clearInterval(trT);trHold=false;return}tick()},500);
}
/* Sonido en esta compu: un video escondido que sigue el mismo reloj */
function followAudio(){
  var want=S.media&&S.media.kind==='video'?S.media.src:null;
  if(!want){if(audioEl){audioEl.pause();audioEl.remove();audioEl=null}return}
  if(!audioEl||audioEl.getAttribute('data-src')!==want){
    if(audioEl){audioEl.pause();audioEl.remove()}
    audioEl=h('video',{preload:'auto','data-src':want,src:want,hidden:true});document.body.appendChild(audioEl);
    audioEl.addEventListener('loadedmetadata',drawTransport);
  }
  /* La video secuencia nunca suena aquí: su audio es la pista que toca Arpa */
  audioEl.muted=(D.set.maudio||'arpa')!=='aqui'||S.show!=='media'||!!S.media.seq;
  OUTM.follow(audioEl,MS);
}
setInterval(function(){if(audioEl&&MS)followAudio()},250);
var thClean=false;
Link.onMedia=function(l){if(!thClean){thClean=true;setTimeout(function(){TH.clean(Link.media)},8000)}if(liveSong||C.item&&C.item.kind==='song')push();if((C.tab==='media'||C.tab==='canciones')&&document.body.classList.contains('ts-mode'))drawLib();if(C.item&&C.item.kind==='media')openMedia();else if(C.item&&C.item.kind==='song'&&seqOf(C.item.song))drawCards()};
/* Arpa también puede dar play o pausa: llega por el mismo reloj */
Link.onSync=function(sy){if(!sy||!S.media||sy.id!==S.media.id)return;MS=sy;S.media.sync=sy;if(preview)preview.sync(sy);followAudio();drawTransport()};

/* ---------- Órdenes que llegan de Arpa (POST /api/arpa) ---------- */
function findSong(c){
  var id=c.id!=null?String(c.id):'',t=noAcc(c.title||'').trim();
  return D.songs.filter(function(s){return id&&String(s.arpa||'')===id})[0]
    ||D.songs.filter(function(s){return t&&noAcc(s.title).trim()===t})[0]
    ||D.songs.filter(function(s){return t&&noAcc(s.title).indexOf(t)===0})[0];
}
function secCard(cards,sec,n){
  if(sec==null||sec==='')return 0;
  var starts=[],seen={};cards.forEach(function(c,i){if(c.first&&!seen[c.sec]){seen[c.sec]=1;starts.push(i)}});
  if(typeof sec==='number')return starts[sec]!=null?starts[sec]:-1;
  var want=noAcc(sec).replace(/\s+/g,' ').trim(),hits=starts.filter(function(i){return noAcc(cards[i].secName).trim()===want});
  if(!hits.length)hits=starts.filter(function(i){return noAcc(cards[i].secName).indexOf(want)===0});
  return hits.length?hits[Math.min(hits.length,Math.max(1,+n||1))-1]:-1;
}
function sameLines(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every(function(x,j){return String(x)===String(b[j])})}
/* ---------- Seguir la letra a tiempo dentro de una sección ----------
   Arpa avisa cuando empieza cada sección. Las canciones que vienen de Arpa traen el segundo de cada línea,
   así que Taber pasa solo las pantallas de esa sección a su tiempo, como en Arpa. Se detiene si alguien
   toca otra pantalla, si Arpa manda otra orden o al terminar la sección. */
var arpaF=null,arpaT=0,LEAD=.35;
function arpaStop(){clearInterval(arpaT);arpaT=0;arpaF=null}
function cardWithLine(from,line){var w=noAcc(line).replace(/[^a-z0-9ñ ]/g,'').trim();if(!w)return -1;var hit=-1;
  var test=function(j){var c=C.cards[j];return c&&c.kind==='letra'&&c.lines.some(function(l){return noAcc(l).replace(/[^a-z0-9ñ ]/g,'').trim()===w})};
  for(var j=Math.max(0,from);j<C.cards.length&&hit<0;j++)if(test(j))hit=j;for(j=0;j<from&&hit<0;j++)if(test(j))hit=j;return hit}
function cardAtTime(t){var best=-1;C.cards.forEach(function(c,j){if(c.kind==='letra'&&c.t!=null&&c.t<=t+LEAD)best=j});return best}
function arpaFollow(songId,i,t,lvl){
  arpaStop();
  var c0=C.cards[i];if(!c0||c0.kind!=='letra')return;
  var sec=c0.sec,end=i;while(end+1<C.cards.length&&C.cards[end+1].sec===sec)end++;
  var t0=t!=null?t:c0.t;
  /* Cuánto dura la sección: hasta la primera línea de la sección siguiente */
  var next=C.cards[end+1],dur=next&&next.t!=null&&t0!=null?next.t-t0:(C.cards[end].t!=null&&t0!=null?C.cards[end].t-t0+6:0);
  arpaF={song:songId,i:i,at:Date.now(),dur:Math.max(0,dur),lastSet:C.live};
  if(t0==null||end===i&&t==null)return;
  var F=arpaF;
  arpaT=setInterval(function(){
    if(arpaF!==F)return;
    if(C.live!==F.lastSet||S.show!=='texto'||!C.item||C.item.kind!=='song'||C.songId!==songId){clearInterval(arpaT);arpaT=0;return}
    var now=t0+(Date.now()-F.at)/1000,j=-1;
    for(var k=i;k<=end;k++){var ck=C.cards[k];if(ck.t!=null&&ck.t<=now+LEAD)j=k}
    if(j>C.live){if(lvl&&/^[1-6]$/.test(String(lvl)))C.cards[j].level=+lvl;goCard(j);F.lastSet=C.live}
    if(C.live>=end||now>t0+F.dur+2){clearInterval(arpaT);arpaT=0}
  },150);
}
var arpaLast=0;
function arpaSay(t){if(Date.now()-arpaLast>1500){arpaLast=Date.now();API.toast('Arpa: '+t)}}
function arpaDesc(c){
  var k=c.cmd;
  return k==='song'?'Canción '+(c.title||c.id||'')+(c.section?' · '+c.section:''):k==='next'?'Siguiente':k==='prev'?'Anterior':k==='card'?'Pantalla '+((+c.i||0)+1):
    k==='level'?'Intensidad '+(c.v||c.level):k==='show'?({descanso:'Descanso',negro:'Negro',fondo:'Solo fondo',texto:'Letra',anuncios:'Anuncios',media:'Video'}[c.v||c.show]||'Mostrar'):
    k==='text'?'Letra suelta':k==='bible'?'Biblia '+(c.ref||''):k==='media'?'Video '+(c.name||''):k==='play'?'Reproducir':k==='pause'?'Pausa':k==='songs'?'Lista de canciones':k==='setlist'?'Setlist de hoy':k;
}
Link.onArpa=function(c){
  if(!c||!c.cmd)return;
  var k=c.cmd,data=k==='songs'||k==='setlist';/* la lista de canciones no cambia la pantalla: se acepta aunque tú pases la letra */
  arpaLog={t:Date.now(),txt:arpaDesc(c),off:!!D.set.arpaOff&&!data};drawArpa();
  if(D.set.arpaOff&&!data)return;
  if(k==='song'){
    var s=findSong(c);if(!s){API.toast('Arpa pidió «'+(c.title||c.id)+'», pero esa canción no está en Taber. Usa «Traer de Arpa».');return}
    if(C.songId!==s.id||!C.item||C.item.kind!=='song'){C.tab='canciones';selectSong(s.id);arpaSay(s.title)}
    if(c.section==null&&c.card==null&&c.pos==null&&c.line==null&&!c.live)return;
    var i=c.card!=null?+c.card:c.section==null&&(c.pos!=null||c.line!=null)?0:secCard(C.cards,c.section,c.n);
    /* line: el texto de la línea que va cantando Arpa (busca la pantalla que la tiene, primero en la sección) */
    if(c.line!=null){var jl=cardWithLine(i,c.line);if(jl>=0)i=jl}
    if(i<0){arpaSay('no encontré la sección «'+c.section+'» en '+s.title);return}
    i+=Math.max(0,+c.page||0);
    i=Math.min(i,C.cards.length-1);
    if(c.level&&/^[1-6]$/.test(String(c.level)))C.cards[i]&&(C.cards[i].level=+c.level);
    /* Con el segundo de la canción (pos) se va directo a la pantalla que toca */
    if(c.pos!=null&&isFinite(+c.pos)){var jt=cardAtTime(+c.pos);if(jt>=0)i=jt}
    /* Arpa puede repetir la misma orden muchas veces: si ya estamos en esa sección (siguiéndola a tiempo)
       o esa pantalla ya está en vivo, no se vuelve a empezar (si no, la letra se queda borrosa o regresa) */
    if(c.pos==null&&arpaF&&arpaF.song===s.id&&arpaF.i===i&&C.live>=0&&C.cards[C.live]&&C.cards[C.live].sec===C.cards[i].sec&&S.show==='texto'&&(Date.now()-arpaF.at)/1000<arpaF.dur-1){
      var lv0=C.cards[C.live].level;if(c.level)lv0=+c.level;if(D.set.auto&&lv0&&S.level!==lv0){S.level=lv0;push()}return;
    }
    if(C.live===i&&S.show==='texto'&&C.cards[i]&&C.cards[i].kind==='letra'&&S.text&&sameLines(S.text.lines,C.cards[i].lines)){
      var lv=C.cards[i].level;if(D.set.auto&&lv&&S.level!==lv){S.level=lv;push()}
    }else goCard(i);
    arpaFollow(s.id,i,c.pos!=null&&isFinite(+c.pos)?+c.pos:null,c.level);
  }
  else if(k==='next'){arpaStop();step(1)}
  else if(k==='prev'){arpaStop();step(-1)}
  else if(k==='card'){arpaStop();goCard(+c.i||0)}
  else if(k==='level'){var l=+c.v||+c.level;if(l>=1&&l<=6)setLevel(l)}
  else if(k==='show'){var v=c.v||c.show;if(['descanso','negro','fondo','texto','anuncios','media'].indexOf(v)<0)return;
    /* Al salir de una video secuencia, el video se detiene (aunque Arpa no haya mandado pause antes) */
    if(v!=='media'&&S.media&&S.media.seq&&MS&&MS.playing)mPause();if(S.show!==v){if(v==='texto'&&!S.text||v==='media'&&!S.media)return;if(isContent(S.show))prevContent=S.show;S.show=v;if(v==='texto')S.textRev++;push()}}
  else if(k==='text'){/* Letra suelta, para cuando la canción no está en Taber */
    var lines=Array.isArray(c.lines)?c.lines:String(c.text||'').split('\n');
    if(S.show==='texto'&&S.text&&sameLines(S.text.lines,lines)){if(c.level>=1&&c.level<=6&&S.level!==+c.level){S.level=+c.level;push()}return}
    S.text={kind:'letra',lines:lines.map(String)};S.textRev++;liveSong=null;if(c.level>=1&&c.level<=6)S.level=+c.level;
    if(isContent(S.show))prevContent=S.show;S.show='texto';prevContent='texto';C.live=-1;push();
  }
  else if(k==='bible'){if(c.ref){C.tab='biblia';C.ref=c.ref;findPassage(c.ref);if(c.live!==false)setTimeout(function(){if(C.item&&C.item.kind==='bible')goCard(C.passage?C.passage.h0:0)},300)}}
  else if(k==='media'){
    var all=mediaAll(),m=all.filter(function(x){return c.id&&x.id===c.id||c.url&&x.url===c.url})[0]||all.filter(function(x){return c.name&&x.name===c.name})[0];
    var sq=seqBySong(c.id);
    if(!m){API.toast(sq?seqMsg(sq):'Arpa pidió un archivo que no está en Taber.');if(sq&&C.item&&C.item.kind==='song')drawCards();return}
    if(sq){
      /* Video secuencia: sale en vez de la letra. Se deja de seguir la letra y la canción queda elegida en la consola */
      arpaStop();
      if(C.songId!==sq.id||!C.item||C.item.kind!=='song'){C.tab='canciones';selectSong(sq.id)}
      /* Arpa puede repetir la misma orden: si el video ya va en ese punto, no se toca nada. Si cambió pos (saltó de sección), brinca */
      if(S.show==='media'&&S.media&&S.media.id===m.id&&MS&&!!MS.playing===!!c.play){
        var want=OUTM.syncTarget({pos:+c.pos||0,at:+c.at||OUTM.CLOCK.now(),playing:!!c.play});
        if(Math.abs(want-curPos())<0.4)return;
      }
    }
    showMedia(m,c.play,c.pos,c.at,sq);arpaSay(sq?sq.title+' · video secuencia':m.name);
  }
  else if(k==='play')mPlay();
  else if(k==='pause')mPause();
  else if((k==='songs'||k==='setlist')&&c.setlist){clearTimeout(hoyAskT);var r=arpaImport(c.setlist,k==='setlist'?'setlist':(c.name||'setlist'));if(k==='setlist'&&!r.hoy&&c.setlist)r.hoy=setHoyFromArpa(arpaSongs(c.setlist),'arpa');if(C.tab==='canciones')drawLib();drawCards();API.toast(arpaMsg(r));
    /* Si una canción trae video secuencia pero el archivo no está en Taber, se avisa */
    setTimeout(function(){seqWarnAll(k==='setlist'||r.hoy?hoySongs():null)},1600)}
};

/* ---------- Centro: pantallas del elemento elegido ---------- */
/* Al volver a dibujar no se pierde lo que alguien está escribiendo en un buscador (data-keep) */
function keepFocus(root){
  var a=document.activeElement,k=a&&root.contains(a)&&a.getAttribute('data-keep');if(!k)return function(){};
  var s=a.selectionStart,e=a.selectionEnd;
  return function(){var n=root.querySelector('[data-keep="'+k+'"]');if(n){n.focus({preventScroll:true});try{n.setSelectionRange(s,e)}catch(x){}}};
}
/* Las tarjetas entran en cascada solo cuando se elige algo distinto, no en cada cambio */
var itemWas=null;
function itemIn(){
  var i=C.item,k=!i?'':i.kind==='song'?'s'+i.song.id:i.kind==='media'?'m'+(C.mgroup||''):i.kind==='bible'&&C.passage?'b'+C.passage.r.b+':'+C.passage.r.c:i.kind;
  if(k===itemWas)return;itemWas=k;
  if(!document.body.classList.contains('ts-mode'))return;
  TFX.enter(el.mid.querySelectorAll('.ts-mdfold,.ts-mdnew,.ts-sechd,.ts-cardbtn:not(.ts-mbtn),.ts-mcard,.ts-mdempty'));
}
/* La pantalla en vivo se mantiene a la vista si se pasa con las flechas o la pasa Arpa */
function seeLive(){requestAnimationFrame(seeLiveNow)}
function seeLiveNow(){
  if(!document.body.classList.contains('ts-mode')||C.live<0||mdDrag||document.querySelector('.u-modal:not(.bye)'))return;
  var b=el.mid.querySelectorAll('.ts-cardbtn')[C.live];if(!b)return;
  var r=b.getBoundingClientRect(),hd=el.mid.querySelector('.ts-bhead'),top=hd?hd.getBoundingClientRect().bottom:0;
  if(r.top<Math.max(0,top)||r.bottom>window.innerHeight)b.scrollIntoView({block:'center',behavior:TFX.on()?'smooth':'auto'});
}
function drawCards(soft){
  var M=el.mid;if(!M)return;
  if(soft&&M.querySelector('.ts-cards')){[].forEach.call(M.querySelectorAll('.ts-cardbtn'),function(b,i){b.classList.toggle('live',i===C.live&&S.show!=='fondo')});var bh=M.querySelector('.ts-bhead');if(bh&&C.item&&C.item.kind==='bible'&&C.passage)bh.parentNode.replaceChild(bibleHead(),bh);drawTransport();return}
  var keep=keepFocus(M);
  M.innerHTML='';
  var title='',acts=[];
  var hp=hoyPills();if(hp)M.appendChild(hp);
  if(!C.item){
    M.appendChild(h('div',{class:'ts-welcome'},h('h2',{},'Elige qué vas a proyectar'),h('p',{},'A la izquierda: una canción, un pasaje de la Biblia, la prédica o los anuncios. Aquí aparecen sus pantallas; haz clic en una para mandarla en vivo.'),
      h('ul',{class:'ts-keys'},h('li',{},h('kbd',{},'→'),' o ',h('kbd',{},'Espacio'),' siguiente'),h('li',{},h('kbd',{},'←'),' anterior'),h('li',{},h('kbd',{},'1'),'–',h('kbd',{},'6'),' intensidad'),h('li',{},h('kbd',{},'D'),' descanso'),h('li',{},h('kbd',{},'B'),' negro'),h('li',{},h('kbd',{},'C'),' solo fondo'))));
    return;
  }
  if(C.item.kind==='song'){var s=C.item.song;title=s.title;
    acts.push(h('button',{class:'u-btn sm'+(songVideoOk(s)?' ts-hasbg':''),type:'button',title:'Un video ya hecho que sale detrás de la letra de esta canción',onclick:function(){pickSongBg(s)}},songVideoOk(s)?'Fondo: '+(s.bg.name||'video'):'Fondo de video'));
    acts.push(h('button',{class:'u-btn sm',type:'button',onclick:function(){editSong(s)}},'Editar letra'))}
  else if(C.item.kind==='free')title=C.cards.length?C.cards[0].label:'Biblia';
  else if(C.item.kind==='bible'&&C.passage){M.appendChild(bibleHead());title=null}
  else if(C.item.kind==='sermon')title=D.sermon.title||'Prédica';
  else if(C.item.kind==='deck')title='Anuncios';
  else if(C.item.kind==='media'){drawMediaView(M);keep();itemIn();return}
  if(title!==null)M.appendChild(h('div',{class:'ts-midhd'},h('h2',{},title),acts));
  if(C.item.kind==='song'&&seqOf(C.item.song))M.appendChild(h('div',{class:'ts-seqbar'},seqTag(C.item.song),seqWarn(C.item.song),
    seqMissing(C.item.song)?null:h('small',{class:'ts-hint'},'Cuando Arpa toque esta canción, las pantallas pasan el video en vez de la letra.')));
  var grid=h('div',{class:'ts-cards'});
  var lastSec=-1;
  C.cards.forEach(function(c,i){
    if(c.kind==='letra'&&c.sec!==lastSec){
      lastSec=c.sec;
      var secIdx=c.sec,song=C.item.song;
      grid.appendChild(h('div',{class:'ts-sechd'},h('b',{},c.secName),
        h('button',{type:'button',class:'ts-lvl l'+c.level,title:'Intensidad de esta sección. Clic para cambiarla.',onclick:function(){var cur=c.level%6+1;song.levels=song.levels||{};song.levels[secIdx]=cur;save();var live=C.live;C.cards=parseSong(song);C.live=live;drawCards();if(C.live>=0&&C.cards[C.live].sec===secIdx&&D.set.auto)setLevel(cur)}},c.level+' · '+LEVELS[c.level-1])));
    }
    var body;
    if(c.kind==='letra')body=h('span',{class:'tx'},c.lines.join('\n').replace(/\*/g,''));
    else if(c.kind==='verso'&&c.n)body=h('span',{class:'tx ts-vtx'},h('b',{class:'ts-vn'},String(c.n)),String(c.text.text).replace(/\*/g,''));
    else if(c.kind==='verso')body=h('span',{class:'tx'},h('b',{},c.label),'\n'+String(c.text.text).replace(/\*/g,''));
    else if(c.kind==='predica'){var t=c.text;body=t.kind==='imagen'?h('img',{src:t.src,alt:''}):h('span',{class:'tx'},h('b',{},ITEM_NAMES[c.item.kind]),'\n'+(t.title||t.text||'').replace(/\*/g,'')+(t.ref?'\n'+t.ref:''))}
    else if(c.kind==='anuncio'&&c.thumb){body=h('span',{class:'ts-thumb'});body.innerHTML=c.thumb;}
    else body=h('span',{class:'tx'},c.label);
    var cb=h('button',{type:'button',class:'ts-cardbtn'+(c.kind==='anuncio'?' anu':'')+(c.kind==='verso'&&c.n?' ts-vcard':'')+(c.hit?' hit':'')+(i===C.live&&S.show!=='fondo'?' live':''),title:c.label,onclick:function(){manualTake(c);goCard(i)}},body);
    if(c.kind==='anuncio')cb.appendChild(h('span',{class:'ts-anum'},String(i+1)));
    if(c.kind==='media'&&c.n){
      cb.appendChild(h('span',{class:'ts-anum'},String(c.n)));
      var mg=mgCur(),u=c.m.url,last=c.n===C.cards.length;
      grid.appendChild(h('div',{class:'ts-mcard'},cb,h('div',{class:'ts-mctl'},
        h('button',{type:'button',title:'Mover antes',disabled:c.n===1?'':null,onclick:function(){mgMove(mg,u,-1)}},'←'),
        h('button',{type:'button',title:'Mover después',disabled:last?'':null,onclick:function(){mgMove(mg,u,1)}},'→'),
        h('button',{type:'button',title:'Quitar del grupo (no borra el archivo)',onclick:function(){mgRemove(mg,u)}},'Quitar'))));
      return;
    }
    grid.appendChild(cb);
  });
  if(!C.cards.length)grid.appendChild(h('p',{class:'ts-empty'},'No hay pantallas todavía.'));
  M.appendChild(grid);
  fitDeckThumbs(grid);itemIn();
}
function fitDeckThumbs(root){
  requestAnimationFrame(function(){[].forEach.call(root.querySelectorAll('.ts-thumb'),function(t){var k=t.clientWidth/1920,st=t.querySelector('.stage');if(k>0&&st)st.style.transform='scale('+k+')'})});
}
window.addEventListener('resize',function(){if(el.mid)fitDeckThumbs(el.mid)});

window.TS_syncTheme=function(t,from){
  if(['vidrio','resplandor','permanecemos','firmes'].indexOf(t)<0)return;
  if(from!=='anuncios')API.setTheme(t);
  if(from!=='redes'&&window.RD&&RD.setStyle)RD.setStyle(t);
  if(el.theme)el.theme.value=t;
  if(S.theme!==t){S.theme=t;push()}
  scheduleDeck(300);
};
/* Cuando llega un estado de otra computadora (por ejemplo Arpa por la red), la consola lo muestra */
Link.onRemote=function(st){S=Object.assign(S,st);if(preview)preview.apply(S);drawLiveBar()};

/* =====================================================================
   GUÍA (sale al abrir)
   ===================================================================== */
function openGuide(start){
  var off=start===2?1:0;
  var box=h('div',{class:'ts-guide'});
  var close=API.dlg('Taber',box,null);
  var dlgEl=box.parentNode;dlgEl.classList.add('ts-gdlg');
  function step(n,q,opts,extra){
    box.innerHTML='';
    box.appendChild(h('div',{class:'ts-gstep'},'Paso '+(n-off)));
    box.appendChild(h('p',{class:'ts-gq'},q));
    if(extra)box.appendChild(extra);
    if(opts)box.appendChild(h('div',{class:'ts-gopts'},opts.map(function(o){return h('button',{class:'ts-gopt'+(o.pri?' pri':''),type:'button',onclick:o.go},h('b',{},o.t),o.d?h('span',{},o.d):null)})));
  }
  function s1(){step(1,'¿Abriste esto para crear anuncios, o porque usarás las pantallas sin la computadora de alabanza?',[
    {t:'Crear anuncios',d:'Armar las diapositivas de la semana desde WhatsApp',go:function(){close();setMode('anuncios')}},
    {t:'Usar las pantallas',d:'Letras, Biblia, prédica y fondos, sin la computadora de alabanza',pri:true,go:s2}])}
  function s2(){step(2,'Okay. ¿Conectarás las pantallas por IP o por cable?',[
    {t:'Por IP',d:'Por la red Wi‑Fi: televisores, otra computadora o el OBS',pri:true,go:sIP},
    {t:'Por cable',d:'El proyector va conectado por HDMI a esta computadora',go:sCable},
    off?null:{t:'← Atrás',go:s1}].filter(Boolean))}
  function sCable(){
    step(3,'Conecta el proyector por HDMI a esta computadora.',null,h('ol',{class:'ts-gsteps'},
      h('li',{},'Pulsa ',h('kbd',{},'Windows'),' + ',h('kbd',{},'P'),' y elige ',h('b',{},'Extender'),'.'),
      h('li',{},'Pulsa ',h('b',{},'Abrir pantalla'),'. Si la ventana nueva no sale ya en el proyector, arrástrala hasta allá.'),
      h('li',{},'Haz doble clic dentro de esa ventana para ponerla en pantalla completa.'),
      h('li',{},'Vuelve a esta ventana y maneja todo desde aquí. No cierres la de la pantalla.')));
    box.appendChild(h('div',{class:'ts-gopts'},
      h('button',{class:'ts-gopt pri',type:'button',onclick:function(){Link.openWindow('pantalla')}},h('b',{},'Abrir pantalla')),
      h('button',{class:'ts-gopt',type:'button',onclick:function(){close();setMode('pantallas')}},h('b',{},'Listo, ir a Pantallas')),
      h('button',{class:'ts-gopt',type:'button',onclick:s2},h('b',{},'← Atrás'))));
  }
  function sIP(){
    if(Link.srv){
      var ip=(Link.srv.ips||[])[0]||'(no encontré la IP)',port=Link.srv.port;
      var st=h('p',{class:'ts-state'});
      var upd=function(){var n=Link.count();st.className='ts-state'+(n?' ok':'');st.textContent=n?('✓ '+n+(n===1?' pantalla conectada':' pantallas conectadas')):'Esperando que se conecte una pantalla…'};
      Link.on(upd);
      var extra=h('div',{},
        h('div',{class:'ts-bigurl'},'http://'+ip+':'+port),
        h('p',{class:'ts-gwarn'},'Asegúrate de que estén en la misma red Wi‑Fi.'),st,
        (Link.srv.ips||[]).length>1?h('p',{class:'ts-hint'},'Si esa no abre, prueba: '+Link.srv.ips.slice(1).map(function(x){return 'http://'+x+':'+port}).join('  ·  ')):null,
        h('p',{class:'ts-hint'},'Para OBS en esta computadora: agrega una Fuente de navegador con ',h('b',{},'http://localhost:'+port+'/obs'),' (letras con fondo transparente).'),
        h('p',{class:'ts-hint'},'Si Windows pregunta por el Firewall la primera vez, pulsa Permitir en redes privadas.'));
      upd();
      step(3,'Bueno: ve al navegador de la pantalla y pon esta dirección.',[
        {t:'Listo, ir a Pantallas',pri:true,go:function(){close();setMode('pantallas')}},
        {t:'← Atrás',go:s2}],extra);
    }else{
      var ex=h('div',{},h('ol',{class:'ts-gsteps'},
        h('li',{},'En esta computadora abre el programa ',h('b',{},'Taber Screens'),' (TaberScreens.exe, o "Iniciar Taber Screens").'),
        h('li',{},'Se abrirá Taber solo en el navegador, en ',h('b',{},'http://localhost:'+PORT),'.'),
        h('li',{},'Allí te saldrá la dirección que tienes que poner en el navegador de cada pantalla.')),
        h('p',{class:'ts-hint'},'Ahora mismo abriste Taber desde internet; desde aquí no se pueden mandar las letras por la red.'));
      step(3,'Para conectar por IP o localhost, Taber tiene que abrirse desde el programa Taber Screens.',[
        {t:'Ya lo abrí: ir a localhost',pri:true,go:function(){location.href='http://localhost:'+PORT+'/'}},
        {t:'Mejor por cable',go:sCable},
        {t:'← Atrás',go:s2}],ex);
    }
  }
  if(start===2)s2();else s1();
}

/* Las canciones de Arpa (canciones-arpa.json junto a TaberScreens.exe) se traen solas; si cambian, se actualizan */
function syncServerSongs(){
  fetch('/canciones-arpa.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    var stamp=j.stamp||'';if(stamp&&D.set.arpaStamp===stamp&&D.set.arpaLt)return;
    var r=mergeArpa(arpaSongs(j));D.set.arpaStamp=stamp;D.set.arpaLt=1;save();if(C.songId&&C.item&&C.item.kind==='song'){var lv=C.live;C.cards=parseSong(C.item.song);C.live=lv}
    if(r.add||r.upd)API.toast('Canciones de Arpa: '+r.add+' nuevas'+(r.upd?', '+r.upd+' actualizadas':''));
    if(C.tab==='canciones')drawLib();
  }).catch(function(){});
}
/* Las Biblias de Arpa (carpeta biblia junto a TaberScreens.exe) se guardan solas en esta computadora */
function syncServerBibles(){
  fetch('/api/biblias',{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).then(function(list){
    return IDB.keys().then(function(have){
      var todo=(list||[]).filter(function(v){return have.indexOf(v.short||v.id)<0});
      if(!todo.length)return;
      API.toast('Trayendo '+todo.length+(todo.length===1?' Biblia':' Biblias')+' de Arpa…');
      return todo.reduce(function(p,v){return p.then(function(){
        return fetch('/biblia/'+encodeURIComponent(v.id)+'.json').then(function(r){return r.text()}).then(function(t){
          var bb=parseBibleText(t);if(!bb)return;var name=bb.short||v.short||v.id;bb.name=name;
          return IDB.put(name,bb).then(function(){bibleCache[name]=bb;if(!D.set.bible){D.set.bible=name;save()}});
        });
      })},Promise.resolve()).then(function(){API.toast('Biblias listas: '+todo.map(function(v){return v.short||v.id}).join(', '));if(C.tab==='biblia')drawLib()});
    });
  }).catch(function(){});
}

/* =====================================================================
   ARRANQUE
   ===================================================================== */
function boot(){
  if(window.TS_IS_LETRAS){startLetras();return}
  if(window.TS_IS_OUTPUT){startOutput();return}
  if(!$('.u-app'))return;
  API.onChange=function(){deckDirty=true;scheduleDeck(1500)};
  build();
  S.theme=API.theme();if(window.RD&&RD.setStyle)RD.setStyle(S.theme);
  autoTheme();
  Link.init().then(function(srv){
    scheduleDeck(800);
    if(srv)loadServerLib().then(function(){S.level=D.set.level;S.bg=S.bg&&S.bg.id==='media'?S.bg:{id:D.set.bg};syncServerBibles();syncServerSongs();drawLib();drawBgs();drawCards();push();arpaFlush()});
    S.rest=restState();
    push();
    if(srv)document.body.classList.add('ts-served');
    if(srv&&srv.update&&srv.update.updated&&(Date.now()-Date.parse(srv.update.updated))<10*60*1000)API.toast('✓ Taber se actualizó solo a la versión más nueva.');
    if(srv&&srv.server&&srv.server.changed)setTimeout(function(){API.toast('✓ El programa también se actualizó solo (versión '+srv.server.v+').')},4200);
    /* Programa de antes de que se actualizara solo: avisar una vez que hay que reemplazarlo (solo esa vez) */
    if(srv&&!srv.server&&/^(localhost|127\.)/.test(location.hostname))oldServerNote();
    /* Cada vez que se abre la consola, el programa revisa si ya hay una versión nueva en la página */
    if(srv&&/^(localhost|127\.)/.test(location.hostname))setTimeout(checkNewVersion,2500);
    openHome();
  });
}

/* Actualización del 18 de diciembre de 2026: el diseño pasa solo a «Permanecemos» (Anuncios, Redes y pantallas).
   Se hace una sola vez en cada computadora; si después alguien elige otro diseño, se respeta. */
function autoTheme(){
  var K='taber-auto-tema-permanecemos-2026-12-18';
  try{if(localStorage.getItem(K))return;if(Date.now()<new Date(2026,11,18).getTime())return;localStorage.setItem(K,'1')}catch(e){return}
  if(API.theme()==='permanecemos')return;
  TS_syncTheme('permanecemos','auto');
  setTimeout(function(){API.toast('✓ El diseño cambió solo a «Permanecemos». Puedes cambiarlo en «Diseño», arriba.')},1200);
}
function checkNewVersion(){
  fetch('/api/update',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    if(!j||!j.changed)return;
    var close=API.dlg('Hay una versión nueva de Taber',h('p',{},'Ya se descargó. Recarga para verla. Si estás en pleno culto, puedes hacerlo después: lo que está en las pantallas no cambia.'),[
      h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Después'),
      h('button',{class:'u-btn pri',type:'button',onclick:function(){location.reload()}},'Recargar ahora')],true);
  }).catch(function(){});
}
function oldServerNote(){
  var d=document.createElement('div');d.className='ts-oldsrv';
  d.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;max-width:560px;width:calc(100% - 32px);background:#0D3B66;color:#fff;border:2px solid #1866B0;border-radius:14px;padding:14px 16px;font:14px/1.45 Montserrat,system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.45)';
  d.innerHTML='<b style="display:block;font-size:15px;margin-bottom:4px">Falta un paso, y es la última vez</b>Este <b>TaberScreens.exe</b> es de antes de que el programa se actualizara solo, por eso Arpa no se puede conectar. Cámbialo por el del ZIP nuevo (deja <i>biblioteca.json</i>, <i>biblia</i> y <i>multimedia</i> como están). Desde ese, el programa se actualiza solo al abrir, igual que la página.<div style="text-align:right;margin-top:8px"><button type="button" style="background:#1866B0;color:#fff;border:0;border-radius:8px;padding:6px 14px;font:inherit;cursor:pointer">Entendido</button></div>';
  d.querySelector('button').onclick=function(){d.remove()};
  document.body.appendChild(d);
}

/* ---------- Menú de inicio: Anuncios · Redes · Conectar a pantallas ---------- */
function openHome(){
  var old=$('.th-home');if(old)old.remove();
  var gone=false;
  function go(fn){if(gone)return;gone=true;back.inert=true;back.classList.add('bye');fn();TFX.leave(back,function(){back.remove()},{dur:180})}
  function card(k,num,title,txt,fn){return h('button',{class:'th-card th-'+k,type:'button',onclick:function(){go(fn)}},
    h('span',{class:'th-num'},num),h('b',{},title),h('span',{class:'th-txt'},txt),h('span',{class:'th-go','aria-hidden':'true'},'→'))}
  var back=h('div',{class:'th-home',role:'dialog','aria-modal':'true','aria-label':'Inicio'},
    h('div',{class:'th-in'},
      h('div',{class:'th-head'},h('span',{class:'u-mark','aria-hidden':'true'}),h('div',{},h('b',{},'Taber Screens'),h('small',{},'¿Qué vas a hacer hoy?'))),
      h('div',{class:'th-grid'},
        card('anuncios','01','Anuncios','Arma las diapositivas del culto desde los mensajes de WhatsApp.',function(){setMode('anuncios')}),
        card('redes','02','Redes','Historias, posts y portadas 16:9 con fotos del culto, en el lenguaje de diseño elegido.',function(){setMode('redes')}),
        card('pantallas','03','Conectar a pantallas','Proyector, prédica y letras en vivo. Te guía paso a paso.',function(){setMode('pantallas');openGuide(2)})),
      h('p',{class:'th-foot'},'Puedes cambiar en cualquier momento con los botones de arriba o con «Inicio».')));
  document.body.appendChild(back);
  TFX.play(back,[{opacity:0},{opacity:1}],{duration:180});
  TFX.enter([back.querySelector('.th-head')].concat([].slice.call(back.querySelectorAll('.th-card'))),{y:14,step:45,dur:320});
  var f=back.querySelector('.th-card');if(f)f.focus();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,0);
})();
