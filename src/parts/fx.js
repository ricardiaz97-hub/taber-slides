/* ===== Taber Screens · movimiento de la interfaz =====
   Animaciones cortas de la consola y el editor (nunca de lo que sale en el proyector).
   Reglas (las de Animate UI, sin librerías): solo transform y opacity, que las mueve la tarjeta gráfica y no
   obligan a redibujar la página; lo que se toca responde en el mismo cuadro; nada pasa de un tercio de segundo.
   Nada depende de una animación para verse: si no hay, todo aparece en su lugar de inmediato.
   Se apagan solas con «Modo ligero», si Windows pide menos movimiento, o si la compu no alcanza a moverlas bien. */
(function(){
'use strict';
var RM=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
var OUT='cubic-bezier(.22,1,.36,1)',POP='cubic-bezier(.34,1.3,.64,1)';
var lite=false,slow=false,bad=0,measuring=false,last={};
function on(){return !lite&&!slow&&!RM.matches&&!document.hidden&&!!Element.prototype.animate}
function mark(){if(document.body)document.body.classList.toggle('fx-off',lite||slow)}
/* Mide los cuadros mientras algo se mueve: si tres veces seguidas va a menos de unos 22 por segundo, se apagan hasta recargar */
function watch(){
  if(measuring||slow)return;measuring=true;
  var t=[],prev=0,f=function(now){
    if(prev)t.push(now-prev);prev=now;
    if(t.length<11&&!document.hidden){requestAnimationFrame(f);return}
    measuring=false;if(t.length<11)return;
    t=t.slice(2).sort(function(a,b){return a-b});
    if(t[4]>45){if(++bad>=3){slow=true;mark()}}else bad=0;
  };requestAnimationFrame(f);
}
function play(el,frames,o){
  if(!el||!on())return null;
  try{var a=el.animate(frames,Object.assign({duration:220,easing:OUT,fill:'backwards'},o||{}));watch();return a}catch(e){return null}
}
/* Entrada en cascada: solo los primeros, para que una lista larga no cueste más que una corta */
function enter(list,o){
  if(!on()||!list)return;o=o||{};
  var y=o.y==null?8:o.y,step=o.step==null?22:o.step,max=o.max||14;
  [].slice.call(list,0,max).forEach(function(el,i){play(el,[{opacity:0,transform:'translateY('+y+'px)'},{opacity:1,transform:'none'}],{duration:o.dur||240,delay:i*step})});
}
function pop(el){play(el,[{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:260,easing:POP})}
/* Salida: se desvanece y luego se quita. done se llama siempre, una sola vez */
function leave(el,done,o){
  var fin=false,end=function(){if(fin)return;fin=true;done()};
  var a=play(el,(o&&o.frames)||[{opacity:1},{opacity:0}],{duration:(o&&o.dur)||140,easing:'ease-out',fill:'forwards'});
  if(!a){end();return}
  a.onfinish=end;a.oncancel=end;setTimeout(end,((o&&o.dur)||140)+120);
}
/* El fondo de lo elegido se desliza desde el botón anterior (es el ::before del botón; ver animado.css) */
/* Se mide en el siguiente cuadro, cuando ya se dibujó todo: así la página se acomoda una sola vez y no varias */
function glide(name,btn){if(btn)requestAnimationFrame(function(){slide(name,btn)})}
function slide(name,btn){
  if(!btn.isConnected)return;
  var p=btn.parentNode.getBoundingClientRect(),b=btn.getBoundingClientRect();if(!b.width)return;
  var r={x:b.left-p.left,y:b.top-p.top,w:b.width,h:b.height},o=last[name];last[name]=r;
  if(!o||Math.abs(o.x-r.x)<1&&Math.abs(o.y-r.y)<1)return;
  play(btn,[{transformOrigin:'0 0',transform:'translate('+(o.x-r.x)+'px,'+(o.y-r.y)+'px) scale('+(o.w/r.w)+','+(o.h/r.h)+')'},{transformOrigin:'0 0',transform:'none'}],{duration:260,pseudoElement:'::before'});
}
/* Reacomodo: cada elemento viaja de donde estaba a donde quedó. key(el) dice quién es quién aunque se haya vuelto a dibujar */
function flip(get,key,change){
  if(!on()){change();return}
  var old={};[].forEach.call(get(),function(e){old[key(e)]=e.getBoundingClientRect()});
  change();
  var vh=window.innerHeight,n=0;
  [].forEach.call(get(),function(e){
    var a=old[key(e)],b=e.getBoundingClientRect();
    if(!a||b.bottom<0||b.top>vh||n>40)return;
    var dx=a.left-b.left,dy=a.top-b.top;if(Math.abs(dx)<1&&Math.abs(dy)<1)return;n++;
    play(e,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:280});
  });
}
window.TFX={on:on,play:play,enter:enter,pop:pop,leave:leave,glide:glide,flip:flip,OUT:OUT,POP:POP,
  lite:function(v){lite=!!v;mark()},off:function(){return lite||slow}};
})();
