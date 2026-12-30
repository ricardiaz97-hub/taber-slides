/* Puente Arpa → Taber Screens (va del lado de Arpa / Stageline).
   Funciona en el navegador, en Electron y en Node 18 o más nuevo. No necesita instalar nada.

   const taber = TaberPuente('http://192.168.1.50:7777');   // la IP que sale en la ventana de Taber Screens
   taber.conectar();
   taber.cancion({id:'mi-cancion/', section:'Coro'});        // pasa la letra de esa sección a las pantallas
   taber.siguiente(); taber.descanso(); taber.intensidad(5);
   taber.setlistHoy(setlistJson, ['cancion-1/','cancion-2/']);  // el setlist del día: el equipo lo descarga en /letras
   taber.alPedirSetlist(function(){ taber.setlistHoy(setlistJson, orden) }); // botón «Traer de Arpa» en Taber
   taber.subir(archivo, 'video.mp4');                        // manda un archivo a Taber
   taber.video('m3', {play:true});                           // proyecta un video; el audio lo pone Arpa
   taber.seguirVideo(elementoVideoOAudio);                   // Arpa reproduce el audio al mismo tiempo que las pantallas

   Ver PUENTE-ARPA.md para todas las órdenes. */
(function(root){
'use strict';
function TaberPuente(base){
  base=String(base||'http://localhost:7777').replace(/\/+$/,'');
  var off=0,sync=null,media=[],on={},es=null,followEl=null,followT=0,skipFn=null,lastEv=0,sawPing=false,isNode=typeof window==='undefined';
  function emit(ev,d){(on[ev]||[]).forEach(function(f){try{f(d)}catch(e){}})}
  /* Las órdenes cortas se rinden a los 8 s: con el Wi-Fi colgado no se quedan esperando ni ocupan conexiones (las subidas no tienen límite) */
  function post(path,body,type){
    var o={method:'POST',headers:{'Content-Type':type||'application/json'},body:type?body:JSON.stringify(body)},t=0;
    if(!type&&typeof AbortController!=='undefined'){var ac=new AbortController();o.signal=ac.signal;t=setTimeout(function(){ac.abort()},8000)}
    return fetch(base+path,o).then(function(r){clearTimeout(t);return r},function(e){clearTimeout(t);throw new Error(e&&e.name==='AbortError'?'sin respuesta':(e&&e.message||'sin red'))})
      .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j})});
  }
  /* Reloj: calcula la diferencia con la hora del servidor (el mejor de 5 intentos) */
  function medir(){
    var best=null,i=0;
    function one(){var t0=Date.now();return fetch(base+'/api/time',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){var rtt=Date.now()-t0;if(!best||rtt<best.rtt)best={rtt:rtt,off:j.t-(t0+rtt/2)}})}
    /* un intento perdido no tira la medida: se queda con el mejor de los que sí llegaron */
    function loop(){if(i++>=5){if(best)off=best.off;return best}return one().catch(function(){}).then(loop)}
    return loop();
  }
  function ahora(){return Date.now()+off}
  function objetivo(sy,dur){if(!sy)return 0;var t=+sy.pos||0;if(sy.playing)t+=(ahora()-(+sy.at||ahora()))/1000;if(dur&&isFinite(dur)&&t>dur)t=sy.loop?t%dur:dur;return Math.max(0,t)}
  function seguir(){
    var v=followEl,sy=sync;if(!v||!sy)return;
    /* Un video cuyo audio ya pone Arpa (video secuencia) no se baja: no le quita Wi-Fi a las pantallas */
    if(sy.id&&skipFn&&skipFn(sy.id)){if(v.getAttribute('src')){v.pause();v.removeAttribute('src');v.removeAttribute('data-taber');v.load()}return}
    if(sy.id&&v.getAttribute('data-taber')!==sy.id){v.setAttribute('data-taber',sy.id);v.preload='auto';v.src=base+'/media/'+sy.id;return}
    if(v.readyState<1||v.seeking)return;
    var tg=objetivo(sy,v.duration),diff=v.currentTime-tg,end=v.duration&&tg>=v.duration-0.05&&!sy.loop;
    if(!sy.playing||end){if(!v.paused)v.pause();if(Math.abs(diff)>0.05)v.currentTime=tg;v.playbackRate=1;return}
    /* Con Wi-Fi lento no se brinca cada 250 ms (cada brinco vuelve a pedir el video y nunca termina de cargar): uno cada 2 s */
    if(Math.abs(diff)>0.4){var nw=Date.now();if(nw-(+v.getAttribute('data-sk')||0)<2000)return;v.setAttribute('data-sk',nw);v.currentTime=tg;v.playbackRate=1}else v.playbackRate=Math.max(.95,Math.min(1.05,1-diff*.5));
    if(v.paused){var p=v.play();if(p&&p.catch)p.catch(function(){})}
  }
  function onEvent(ev,data){
    lastEv=Date.now();if(ev==='ping'){sawPing=true;return}
    var j;try{j=JSON.parse(data)}catch(e){return}
    if(ev==='sync'){sync=j;seguir()}
    if(ev==='media'){media=j||[];emit('archivos',media)}
    if(ev==='state')emit('estado',j);
    if(ev==='clients')emit('conexiones',j);
    if(ev==='pedir-setlist')emit('pedirSetlist',j);
    emit(ev,j);
  }
  /* Escucha lo que pasa en Taber (estado, archivos, reloj del video). Así Arpa aparece como «conectada». */
  function conectar(){
    medir().catch(function(){});setInterval(function(){medir().catch(function(){})},60000);
    if(!isNode&&root.EventSource){
      var abrir=function(){
        es=new root.EventSource(base+'/api/events?role=arpa');
        ['state','sync','media','clients','pedir-setlist','ping'].forEach(function(ev){es.addEventListener(ev,function(e){onEvent(ev,e.data)})});
        es.onopen=function(){lastEv=Date.now();emit('conectado',true)};es.onerror=function(){emit('conectado',false)};
      };abrir();
      /* Wi-Fi que se cae sin avisar: si el servidor late (v11+) y en 40 s no llega nada, se vuelve a conectar */
      setInterval(function(){if(sawPing&&es&&es.readyState===1&&Date.now()-lastEv>40000){es.close();emit('conectado',false);abrir()}},10000);
    }else{nodeSSE()}
    return api;
  }
  function nodeSSE(){
    var http=require(base.indexOf('https:')===0?'https':'http'),buf='';
    var req=http.get(base+'/api/events?role=arpa',function(res){
      emit('conectado',true);res.setEncoding('utf8');
      res.on('data',function(d){buf+=d;var parts=buf.split('\n\n');buf=parts.pop();parts.forEach(function(p){var ev='message',data='';p.split('\n').forEach(function(l){if(l.indexOf('event: ')===0)ev=l.slice(7);else if(l.indexOf('data: ')===0)data+=l.slice(6)});if(data)onEvent(ev,data)})});
      res.on('end',function(){emit('conectado',false);setTimeout(nodeSSE,1500)});
    });
    req.on('error',function(){emit('conectado',false);setTimeout(nodeSSE,3000)});
  }
  function orden(o){return post('/api/arpa',o)}
  var api={
    conectar:conectar,
    on:function(ev,f){(on[ev]=on[ev]||[]).push(f);return api},
    orden:orden,
    /* Letras */
    cancion:function(o){return orden(Object.assign({cmd:'song'},o))},             // {id|title, section, n, page, level}
    letra:function(lineas,level){return orden({cmd:'text',lines:lineas,level:level})},
    siguiente:function(){return orden({cmd:'next'})},
    anterior:function(){return orden({cmd:'prev'})},
    intensidad:function(n){return orden({cmd:'level',v:n})},
    mostrar:function(v){return orden({cmd:'show',v:v})},                         // descanso | negro | fondo | texto | anuncios | media
    descanso:function(){return orden({cmd:'show',v:'descanso'})},
    negro:function(){return orden({cmd:'show',v:'negro'})},
    biblia:function(ref){return orden({cmd:'bible',ref:ref})},
    canciones:function(setlist){return orden({cmd:'songs',setlist:setlist})},    // el setlist.json entero: Taber agrega o actualiza
    /* Setlist de hoy: lo que el equipo ve y descarga en http://IP:7777/letras.
       setlist = el setlist.json ({songs:{clave:{id,name,artist,lyrics,markers}}}).
       ordenLista (opcional) = las claves de setlist.songs en el orden en que se van a cantar. */
    /* Cuando en Taber tocan «Traer de Arpa»: fn() debe mandar el setlist con setlistHoy */
    alPedirSetlist:function(fn){return api.on('pedirSetlist',fn)},
    setlistHoy:function(setlist,ordenLista){var s=Object.assign({},setlist);if(ordenLista&&ordenLista.length)s.order=ordenLista;return orden({cmd:'setlist',setlist:s})},
    /* Archivos */
    archivos:function(){var o={cache:'no-store'},t=0;if(typeof AbortController!=='undefined'){var ac=new AbortController();o.signal=ac.signal;t=setTimeout(function(){ac.abort()},10000)}
      return fetch(base+'/api/media',o).then(function(r){return r.json()}).then(function(l){clearTimeout(t);media=l;return l},function(e){clearTimeout(t);throw new Error(e&&e.name==='AbortError'?'sin respuesta':(e&&e.message||'sin red'))})},
    subir:function(datos,nombre,tipo){return post('/api/media?from=arpa&name='+encodeURIComponent(nombre||datos.name||'archivo'),datos,tipo||datos.type||'application/octet-stream')},
    url:function(m){return base+(m.url||('/media/'+m))},
    borrar:function(id){return fetch(base+'/api/media/'+id,{method:'DELETE'}).then(function(r){return r.json()})},
    /* Video: Taber lo proyecta sin sonido y Arpa pone el audio */
    video:function(id,o){o=o||{};return orden({cmd:'media',id:id,play:!!o.play,pos:o.pos||0,at:o.play?ahora():undefined})},
    play:function(){return orden({cmd:'play'})},
    pausa:function(){return orden({cmd:'pause'})},
    /* Manda el reloj directo (por ejemplo si Arpa es quien lleva el tiempo) */
    reloj:function(o){return post('/api/sync',Object.assign({at:ahora()},sync||{},o))},
    /* saltar(id) opcional: true = ese video no se baja ni suena aquí (p. ej. la video secuencia, cuyo audio ya va en la canción) */
    seguirVideo:function(el,saltar){followEl=el;skipFn=saltar||null;clearInterval(followT);if(el)followT=setInterval(seguir,250);seguir();return api},
    ahora:ahora,
    estadoVideo:function(){return sync}
  };
  return api;
}
if(typeof module!=='undefined'&&module.exports)module.exports=TaberPuente;else root.TaberPuente=TaberPuente;
})(typeof window!=='undefined'?window:this);
