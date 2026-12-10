/* ===== Permanecemos: tratamiento de foto =====
   Cine Verde = LUT cinematográfico (el .cube que cargue la iglesia, al 60 %) + toque verde de la marca (35 %) + viñeta suave.
   Destello (todas las fotos) = bloom, estela horizontal, prisma pastel en un borde, aberración cromática y grano fino.
   Igual que Resplandor: cada foto se procesa UNA vez en el navegador y el resultado es un JPG normal. */
var PM=(function(){
  var LOOK0={lut:.6,verde:.35,destello:true,bloom:.3,estela:.16,prisma:.10,ca:.35,grano:.5};
  var LUTKEY='taber-lut',LIBKEY='taber-luts',lutObj=null,lib=null,byName={},cache={},order=[],MAXC=80,lastBy={},inflight={},listeners=[],pending=0,total=0,running=false,queue=[];

  function clamp(v,a,b){return v<a?a:v>b?b:v}
  function tick(){return new Promise(function(r){setTimeout(r,0)})}
  function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
  function loadImg(src){return new Promise(function(res,rej){var im=new Image();im.onload=function(){res(im)};im.onerror=function(){rej(new Error('img'))};im.src=src})}
  function hash(str){var h=2166136261,n=str.length,step=n>6000?Math.floor(n/6000):1;for(var i=0;i<n;i+=step){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}h^=n;return (h>>>0).toString(36)}
  function rng(s){s=s>>>0;return function(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
  function lookOf(P){var l=(P&&P.pmLook)||{},o={};Object.keys(LOOK0).forEach(function(k){o[k]=(l[k]===undefined?LOOK0[k]:l[k])});return o}

  /* ---------- LUT (.cube) ---------- */
  function parseCube(text){
    var size=0,vals=[],lines=String(text).split(/\r?\n/);
    for(var i=0;i<lines.length;i++){
      var t=lines[i].trim();if(!t||t[0]==='#')continue;
      var m=t.match(/^LUT_3D_SIZE\s+(\d+)/i);if(m){size=+m[1];continue}
      if(/^[A-Za-z_]/.test(t))continue;
      var p=t.split(/\s+/);if(p.length>=3){vals.push(+p[0],+p[1],+p[2])}
    }
    if(!size||vals.length<size*size*size*3)throw new Error('cube');
    var u=new Uint8Array(size*size*size*3);for(var k=0;k<u.length;k++)u[k]=clamp(Math.round(vals[k]*255),0,255);
    return {size:size,data:u};
  }
  function b64(u){var s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
  function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
  /* Biblioteca de LUTs en esta computadora: {active:'nombre'|'', list:[{name,size,data(b64)}]}. Se elige cuál aplicar. */
  function loadLib(){if(lib)return lib;try{lib=JSON.parse(localStorage.getItem(LIBKEY)||'null')}catch(e){lib=null}
    if(!lib||!lib.list){lib={active:'',list:[]};try{var j=JSON.parse(localStorage.getItem(LUTKEY)||'null');if(j&&j.data){lib.list.push(j);lib.active=j.name}}catch(e){}}
    /* Arreglo: una versión anterior dejaba como LUT de Permanecemos (Cine Verde) el último que se cargaba (Kodak o Brooklyn).
       Permanecemos vuelve a su LUT de Cine Verde (el que no es de Presetpro). Una sola vez. */
    if(!lib.v2){lib.v2=1;var pre=/kodak|brooklyn|presetpro/i;
      if(!lib.active||pre.test(lib.active)){var cv=lib.list.filter(function(x){return !pre.test(x.name)});
        lib.active=cv.length?cv[cv.length-1].name:''}
      try{localStorage.setItem(LIBKEY,JSON.stringify(lib))}catch(e){}}
    return lib}
  function saveLib(){try{localStorage.setItem(LIBKEY,JSON.stringify(lib));localStorage.removeItem(LUTKEY)}catch(e){}lutObj=null;byName={};clearCache()}
  /* Cada estilo escoge su LUT: Permanecemos usa el «activo» (con Cine Verde); los demás guardan el suyo y su intensidad. */
  function lutFor(st){var L=loadLib();if(!st||st==='permanecemos')return L.active||'';var b=L.byStyle||{},n=b[st];
    /* Firmes en Jesús: si nunca se escogió nada, va con Kodak Color (ganó el duelo) cuando está cargado. «Sin LUT» escogido se respeta. */
    if(n===undefined&&st==='firmes')n='Kodak Color';
    n=n||'';return L.list.some(function(x){return x.name===n})?n:''}
  function lutAmt(st){var a=(loadLib().amt||{})[st];return a==null?.8:a}
  function setLutAmt(st,v){var L=loadLib();L.amt=L.amt||{};L.amt[st]=v;saveLib()}
  function getLut(name){if(!name)return false;if(byName[name]!==undefined)return byName[name];var j=null;loadLib().list.forEach(function(x){if(x.name===name)j=x});
    try{byName[name]=j?{name:j.name,size:j.size,data:unb64(j.data)}:false}catch(e){byName[name]=false}return byName[name]}
  /* Solo el LUT, sin verde, viñeta ni Destello. null si ese estilo va sin LUT. */
  function lutLook(st){var n=lutFor(st),f=fxOf(st);if(!n&&!f.destello)return null;
    return {lut:n?lutAmt(st):0,verde:0,destello:!!f.destello,bloom:f.bloom,estela:f.estela,prisma:f.prisma,ca:f.ca,grano:f.grano,lutName:n}}
  /* Efectos del Destello (bloom, estela, prisma, aberración, grano) en los estilos que no son Permanecemos. Apagados de entrada. */
  var FXK=['bloom','estela','prisma','ca','grano'],FXN={bloom:'Bloom',estela:'Estela',prisma:'Prisma',ca:'Aberración cromática',grano:'Grano'};
  function fxOf(st){var f=((loadLib().fx||{})[st])||{},o={destello:!!f.destello};FXK.forEach(function(k){o[k]=f[k]==null?LOOK0[k]:f[k]});return o}
  function setFx(st,k,v){var L=loadLib();L.fx=L.fx||{};L.fx[st]=L.fx[st]||{};L.fx[st][k]=v;saveLib()}
  function fxPanel(h,changed,st){
    if(!st||st==='permanecemos')return null;var f=fxOf(st),tm={};
    var out=[h('label',{class:'u-chk',for:'fx-d-'+st},h('input',{type:'checkbox',id:'fx-d-'+st,checked:f.destello,onchange:function(e){setFx(st,'destello',e.target.checked);changed(true)}}),'Efectos de luz en las fotos (Destello)')];
    if(f.destello)FXK.forEach(function(k){var o=h('output',{},Math.round(f[k]*100)+'%');
      out.push(h('div',{class:'u-field'},h('label',{for:'fx-'+k+'-'+st},FXN[k],o),h('input',{type:'range',class:'u-rng',id:'fx-'+k+'-'+st,min:0,max:1,step:.01,value:f[k],
        oninput:function(e){var v=+e.target.value;o.textContent=Math.round(v*100)+'%';clearTimeout(tm[k]);tm[k]=setTimeout(function(){setFx(st,k,v);changed(false)},250)}})))});
    if(f.destello)out.push(h('button',{type:'button',class:'u-btn sm',onclick:function(){var L=loadLib();if(L.fx)L.fx[st]={destello:true};saveLib();changed(true)}},'Volver a los valores de Permanecemos'));
    return h('div',{style:'margin-top:10px'},out)}
  function loadLut(){if(lutObj!==null)return lutObj;var L=loadLib(),j=null;for(var i=0;i<L.list.length;i++)if(L.list[i].name===L.active)j=L.list[i];
    try{lutObj=j?{name:j.name,size:j.size,data:unb64(j.data)}:false}catch(e){lutObj=false}return lutObj}
  function setLut(name,text,st){var c=parseCube(text),L=loadLib();L.list=L.list.filter(function(x){return x.name!==name});
    L.list.push({name:name,size:c.size,data:b64(c.data)});saveLib();useLut(name,st);return loadLut()}
  function useLut(name,st){var L=loadLib();if(!st||st==='permanecemos')L.active=name||'';else{L.byStyle=L.byStyle||{};L.byStyle[st]=name||''}saveLib()}
  function removeLut(name){var L=loadLib();L.list=L.list.filter(function(x){return x.name!==name});if(L.active===name)L.active='';var b=L.byStyle||{};Object.keys(b).forEach(function(k){if(b[k]===name)b[k]=''});saveLib()}
  function clearLut(){useLut('')}
  function lutList(){return loadLib().list.map(function(x){return x.name})}
  /* Nombre bonito: «Presetpro - Kodak Color» → «Kodak Color» */
  function niceName(n){return String(n).replace(/^.*[\\\/]/,'').replace(/\.cube$/i,'').replace(/^(presetpro|preset pro)\s*[-–]\s*/i,'').trim()||'LUT'}
  /* Carga uno o varios archivos (.cube o .zip con uno o varios .cube). Devuelve los nombres agregados. */
  function addLutFiles(files,st){var names=[];return Array.prototype.reduce.call(files,function(pr,f){return pr.then(function(){return readLutFile(f).then(function(rs){rs.forEach(function(r){addOnly(r.name,r.text);pushServer(r.name,r.text);names.push(r.name)})})})},Promise.resolve()).then(function(){
      /* uno solo: se aplica en este estilo. Varios: cada uno a su lugar (Cine Verde a Permanecemos; Firmes toma Kodak solo) */
      var L=loadLib(),pre=/kodak|brooklyn|presetpro/i;
      if(names.length===1)useLut(names[0],st);
      else{if(!L.active){var cv=names.filter(function(n){return !pre.test(n)});if(cv.length)L.active=cv[0]}
        saveLib()}
      return names})}
  /* ---------- LUTs guardados en el programa Taber Screens (carpeta «luts») ---------- */
  var lutCbs=[];
  function srvBase(){var hn=location.hostname;if(location.protocol==='http:'&&hn)return '';return 'http://localhost:7777'}
  function fetchT(url,o,ms){return new Promise(function(res,rej){var t=setTimeout(function(){rej(new Error('t'))},ms||2500);fetch(url,o).then(function(r){clearTimeout(t);res(r)},function(e){clearTimeout(t);rej(e)})})}
  function pushServer(name,text){try{fetchT(srvBase()+'/api/luts?name='+encodeURIComponent(name),{method:'POST',body:text},8000).catch(function(){})}catch(e){}}
  function syncServer(){
    if(location.protocol==='file:'&&!/localhost/.test(srvBase()))return;
    fetchT(srvBase()+'/api/luts',{cache:'no-store'},2500).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j||!j.luts)return;var L=loadLib(),have={},added=[],srv={};L.list.forEach(function(x){have[x.name]=1});j.luts.forEach(function(x){srv[x.name]=1});
      /* los que ya están en este navegador y no en el programa, se le pasan (así todas las compus quedan iguales) */
      L.list.forEach(function(x){if(srv[x.name])return;try{var u=unb64(x.data),t=['LUT_3D_SIZE '+x.size];for(var i=0;i<u.length;i+=3)t.push((u[i]/255).toFixed(4)+' '+(u[i+1]/255).toFixed(4)+' '+(u[i+2]/255).toFixed(4));pushServer(x.name,t.join('\n'))}catch(e){}});
      j.luts.forEach(function(x){if(have[x.name])return;try{addOnly(x.name,x.text);added.push(x.name)}catch(e){}});
      if(!added.length)return;
      if(!L.active){var cv=added.filter(function(n){return !/kodak|brooklyn|presetpro/i.test(n)});if(cv.length)L.active=cv[0]}
      saveLib();lutCbs.forEach(function(f){try{f(added)}catch(e){}});
    }).catch(function(){});
  }
  setTimeout(syncServer,600);
  function addOnly(name,text){var c=parseCube(text),L=loadLib();L.list=L.list.filter(function(x){return x.name!==name});L.list.push({name:name,size:c.size,data:b64(c.data)})}
  /* Selector: Sin LUT | Kodak Color | Brooklyn | + Agregar. h = creador de elementos de la app. */
  function lutPicker(h,changed,toast,st){
    var L=loadLib(),cur=lutFor(st),inp=h('input',{type:'file',accept:'.cube,.zip',multiple:true,hidden:true,onchange:function(e){var fs=e.target.files;if(!fs||!fs.length)return;
      addLutFiles(fs,st).then(function(n){toast(n.length>1?('Cargados: '+n.join(', ')):('LUT cargado: '+n[0]));changed()}).catch(function(er){toast(er&&er.message==='old'?'Este navegador no abre ese ZIP: usa Chrome actualizado o el .cube suelto.':'Ese archivo no trae un LUT .cube válido.')})}});
    var chip=function(label,name){var on=cur===name;return h('button',{type:'button',class:'u-btn sm'+(on?' pri':''),'aria-pressed':on?'true':'false',title:name?('Aplicar '+label):'Sin LUT: solo los otros ajustes',onclick:function(){useLut(name,st);changed()}},(on?'✓ ':'')+label)};
    var row=[chip('Sin LUT','')];L.list.forEach(function(x){row.push(chip(niceName(x.name),x.name))});
    row.push(h('button',{type:'button',class:'u-btn sm',onclick:function(){inp.click()}},'+ Agregar LUT'));
    var act=cur?h('button',{type:'button',class:'u-btn sm',onclick:function(){if(confirm('¿Borrar «'+niceName(cur)+'» de esta computadora?')){removeLut(cur);changed()}}},'Borrar «'+niceName(cur)+'»'):null;
    return h('div',{},h('p',{class:'u-help'},L.list.length?'Toca cuál aplicarle a las fotos. Quedan guardados en esta computadora.':'Carga tus LUTs una vez: el .cube o el .zip tal cual lo descargaste (puedes escoger varios a la vez).'),
      inp,h('div',{class:'u-row',style:'flex-wrap:wrap;gap:6px'},row),act?h('div',{class:'u-row',style:'margin-top:6px'},act):null,amtRow(h,changed,st,cur))}
  /* intensidad del LUT en los estilos que no son Permanecemos (allá la da el control «LUT») */
  function amtRow(h,changed,st,cur){if(!cur||!st||st==='permanecemos')return null;var v=lutAmt(st),out=h('output',{},Math.round(v*100)+'%'),tm;
    return h('div',{class:'u-field',style:'margin-top:8px'},h('label',{for:'lut-amt-'+st},'Intensidad del LUT',out),
      h('input',{type:'range',class:'u-rng',id:'lut-amt-'+st,min:0,max:1,step:.05,value:v,oninput:function(e){var x=+e.target.value;out.textContent=Math.round(x*100)+'%';clearTimeout(tm);tm=setTimeout(function(){setLutAmt(st,x);changed()},250)}}))}
  /* Lee un .cube o un .zip con .cube dentro (sin descomprimir a mano). Prefiere .cube sobre .3dl y evita __MACOSX. */
  function readLutFile(f){
    if(!/\.zip$/i.test(f.name))return f.text().then(function(t){return[{name:niceName(f.name),text:t}]});
    return f.arrayBuffer().then(function(buf){
      var v=new DataView(buf),u=new Uint8Array(buf),e=-1,i,list=[];
      for(i=u.length-22;i>=Math.max(0,u.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
      if(e<0)throw new Error('zip');
      var n=v.getUint16(e+10,true),p=v.getUint32(e+16,true),dec=new TextDecoder();
      for(i=0;i<n;i++){var m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true),nm=dec.decode(u.subarray(p+46,p+46+nl));
        if(/\.cube$/i.test(nm)&&!/__MACOSX|(^|\/)\._/.test(nm))list.push({nm:nm,m:m,cs:cs,off:off});p+=46+nl+xl+cl}
      if(!list.length)throw new Error('nocube');
      return Promise.all(list.map(function(it){var lh=it.off,data=u.subarray(lh+30+v.getUint16(lh+26,true)+v.getUint16(lh+28,true));data=data.subarray(0,it.cs);
        var txt;if(it.m===0)txt=Promise.resolve(dec.decode(data));
        else if(it.m===8&&typeof DecompressionStream!=='undefined')txt=new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
        else throw new Error('old');
        return txt.then(function(t){return{name:niceName(it.nm),text:t}})}));
    });
  }
  function lutName(){var l=loadLut();return l?l.name:''}

  /* ---------- Cine Verde (un solo recorrido por los píxeles) ---------- */
  function cineVerde(c,look){
    var W=c.width,H=c.height,x=c.getContext('2d'),d=x.getImageData(0,0,W,H),a=d.data;
    var L=look.lutName!==undefined?getLut(look.lutName):loadLut(),ls=L?L.size:0,ld=L?L.data:null,kl=L?clamp(look.lut,0,1):0,kv=clamp(look.verde,0,1);
    var S0=[6/255,20/255,12/255],H0=[1,241/255,194/255],hw=W/2,hh=H/2;
    for(var py=0;py<H;py++){
      var ny=(py-hh)/hh;
      for(var px=0;px<W;px++){
        var i=(py*W+px)*4,r=a[i]/255,g=a[i+1]/255,b=a[i+2]/255;
        /* 1) LUT, interpolación trilineal */
        if(kl>0){
          var fr=r*(ls-1),fg=g*(ls-1),fb=b*(ls-1),r0=Math.min(ls-2,fr|0),g0=Math.min(ls-2,fg|0),b0=Math.min(ls-2,fb|0),tr=fr-r0,tg=fg-g0,tb=fb-b0;
          var i000=((b0*ls+g0)*ls+r0)*3,dR=3,dG=ls*3,dB=ls*ls*3,o0,o1,o2;
          var w000=(1-tr)*(1-tg)*(1-tb),w100=tr*(1-tg)*(1-tb),w010=(1-tr)*tg*(1-tb),w110=tr*tg*(1-tb),w001=(1-tr)*(1-tg)*tb,w101=tr*(1-tg)*tb,w011=(1-tr)*tg*tb,w111=tr*tg*tb;
          var j1=i000+dR,j2=i000+dG,j3=i000+dR+dG,j4=i000+dB,j5=i000+dR+dB,j6=i000+dG+dB,j7=i000+dR+dG+dB;
          o0=(ld[i000]*w000+ld[j1]*w100+ld[j2]*w010+ld[j3]*w110+ld[j4]*w001+ld[j5]*w101+ld[j6]*w011+ld[j7]*w111)/255;
          o1=(ld[i000+1]*w000+ld[j1+1]*w100+ld[j2+1]*w010+ld[j3+1]*w110+ld[j4+1]*w001+ld[j5+1]*w101+ld[j6+1]*w011+ld[j7+1]*w111)/255;
          o2=(ld[i000+2]*w000+ld[j1+2]*w100+ld[j2+2]*w010+ld[j3+2]*w110+ld[j4+2]*w001+ld[j5+2]*w101+ld[j6+2]*w011+ld[j7+2]*w111)/255;
          r=r+(o0-r)*kl;g=g+(o1-g)*kl;b=b+(o2-b)*kl;
        }
        /* 2) toque verde de la marca */
        if(kv>0){
          var mx=Math.max(r,g,b),mn=Math.min(r,g,b),dd=mx-mn,hu=0,s=mx>1e-6?dd/mx:0,v=mx;
          if(dd>1e-6){if(mx===r)hu=((g-b)/dd)%6;else if(mx===g)hu=(b-r)/dd+2;else hu=(r-g)/dd+4;hu*=60;if(hu<0)hu+=360}
          var wb=clamp(1-Math.abs(hu-215)/55,0,1),wr=clamp(1-Math.min(Math.abs(hu-350),Math.abs(hu+10))/30,0,1);
          var h2=hu-75*wb;s=s*(1-.15*wb)*(1-.45*wr);
          h2=((h2%360)+360)%360/60;var k=Math.floor(h2)%6,f=h2-Math.floor(h2),p=v*(1-s),q2=v*(1-s*f),t=v*(1-s*(1-f)),R,G,B;
          if(k===0){R=v;G=t;B=p}else if(k===1){R=q2;G=v;B=p}else if(k===2){R=p;G=v;B=t}else if(k===3){R=p;G=q2;B=v}else if(k===4){R=t;G=p;B=v}else{R=v;G=p;B=q2}
          var Lm=.2126*R+.7152*G+.0722*B,sw=Math.pow(clamp(1-Lm/.55,0,1),1.2),hwt=clamp((Lm-.6)/.4,0,1),mid=1-Math.abs(Lm-.5)*2;
          R=R*(1-.55*sw)+S0[0]*.55*sw;G=G*(1-.55*sw)+S0[1]*.55*sw;B=B*(1-.55*sw)+S0[2]*.55*sw;
          R=R*(1-.18*hwt)+H0[0]*.18*hwt;G=G*(1-.18*hwt)+H0[1]*.18*hwt;B=B*(1-.18*hwt)+H0[2]*.18*hwt;
          R+=-.01*mid;G+=.015*mid;B+=-.012*mid;
          var nx=(px-hw)/hw,rr=Math.sqrt(nx*nx+ny*ny),vig=1-.35*Math.pow(clamp(rr-.55,0,1),1.3);
          R*=vig;G*=vig;B*=vig;
          r=r+(R-r)*kv;g=g+(G-g)*kv;b=b+(B-b)*kv;
        }
        a[i]=r*255;a[i+1]=g*255;a[i+2]=b*255;
      }
    }
    x.putImageData(d,0,0);
  }

  /* ---------- Destello ---------- */
  function highlights(c,scale,thr,pw){
    var t=mk(c.width/scale,c.height/scale),tx=t.getContext('2d');tx.drawImage(c,0,0,t.width,t.height);
    var d=tx.getImageData(0,0,t.width,t.height),a=d.data;
    for(var i=0;i<a.length;i+=4){var l=(.2126*a[i]+.7152*a[i+1]+.0722*a[i+2])/255,w=Math.pow(clamp((l-thr)/(1-thr),0,1),pw);a[i]*=w;a[i+1]*=w;a[i+2]*=w}
    tx.putImageData(d,0,0);return t;
  }
  function blurred(src,px,opaque){var o=mk(src.width,src.height),x=o.getContext('2d');if(opaque){x.fillStyle='#000';x.fillRect(0,0,o.width,o.height)}x.filter='blur('+Math.max(.5,px)+'px)';x.drawImage(src,0,0);return o}
  function bloom(c,k){
    if(k<.01)return;var W=c.width,H=c.height,hi=highlights(c,3,.75,1),x=c.getContext('2d');
    var b1=blurred(hi,14/3,true),b2=blurred(hi,40/3,true);
    x.save();x.globalCompositeOperation='screen';x.imageSmoothingQuality='high';
    x.globalAlpha=clamp(k*2.2*.6,0,1);x.drawImage(b1,0,0,W,H);x.globalAlpha=clamp(k*2.2*.4,0,1);x.drawImage(b2,0,0,W,H);x.restore();
  }
  function estela(c,k){
    if(k<.01)return;var W=c.width,H=c.height,hi=highlights(c,4,.94,2.5);
    /* aplastar a lo ancho y volver a estirar = rastro horizontal */
    var sq=mk(Math.max(8,hi.width/24),hi.height),sx=sq.getContext('2d');sx.imageSmoothingQuality='high';sx.drawImage(hi,0,0,sq.width,sq.height);
    var st=mk(hi.width,hi.height),tx=st.getContext('2d');tx.fillStyle='#000';tx.fillRect(0,0,st.width,st.height);tx.imageSmoothingQuality='high';tx.filter='blur(1px)';tx.drawImage(sq,0,0,st.width,st.height);
    tx.filter='none';tx.globalCompositeOperation='multiply';tx.fillStyle='rgb(217,255,191)';tx.fillRect(0,0,st.width,st.height);
    var x=c.getContext('2d');x.save();x.globalCompositeOperation='screen';x.globalAlpha=clamp(k*5,0,1);x.drawImage(st,0,0,W,H);x.drawImage(st,0,0,W,H);x.restore();
  }
  function prisma(c,k,side){
    if(k<.01)return;var W=c.width,H=c.height,p=mk(W,H),x=p.getContext('2d');
    var g=side>0?x.createLinearGradient(W*.80,H*.08,W,-H*.08):x.createLinearGradient(W*.20,H*.08,0,-H*.08);
    var cols=['rgba(255,255,255,0)','rgba(255,170,190,.9)','rgba(255,230,150,.9)','rgba(170,255,190,.9)','rgba(150,220,255,.9)','rgba(200,170,255,.9)','rgba(255,190,200,.8)'];
    cols.forEach(function(cl,i){g.addColorStop(i/(cols.length-1),cl)});
    x.fillStyle=g;x.fillRect(0,0,W,H);
    /* barras suaves, como luz que atraviesa vidrio */
    x.globalCompositeOperation='destination-in';
    var bars=x.createLinearGradient(side>0?W*.78:W*.22,0,side>0?W:0,0);
    for(var i=0;i<=8;i++)bars.addColorStop(i/8,'rgba(0,0,0,'+(i%2?.55:1)+')');
    x.fillStyle=bars;x.fillRect(0,0,W,H);
    var b=blurred(p,W*.0125),cx=c.getContext('2d');cx.save();cx.globalCompositeOperation='screen';cx.globalAlpha=clamp(k*2.4,0,1);cx.drawImage(b,0,0);cx.restore();
  }
  function caGrain(c,ca,grain,seed){
    if(ca<.01&&grain<.01)return;
    var W=c.width,H=c.height,x=c.getContext('2d'),d=x.getImageData(0,0,W,H),s=d.data,o=ca>=.01?new Uint8ClampedArray(s):null,rnd=rng(seed),amp=grain*.016*4*255,hw=W/2,hh=H/2,K=ca*.01;
    function samp(ch,fx,fy){var x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;x0=clamp(x0,0,W-2);y0=clamp(y0,0,H-2);var k=(y0*W+x0)*4+ch;return (o[k]*(1-tx)+o[k+4]*tx)*(1-ty)+(o[k+W*4]*(1-tx)+o[k+W*4+4]*tx)*ty}
    for(var py=0;py<H;py++){var ny=(py-hh)/hh;
      for(var px=0;px<W;px++){var i=(py*W+px)*4;
        if(o){var nx=(px-hw)/hw,r=Math.sqrt(nx*nx+ny*ny),m=clamp((r-.35)/.8,0,1);
          if(m>0){var dx=(px-hw)*K,dy=(py-hh)*K;s[i]=s[i]*(1-m)+samp(0,px-dx,py-dy)*m;s[i+2]=s[i+2]*(1-m)+samp(2,px+dx,py+dy)*m}}
        if(amp>0){var l=(.2126*s[i]+.7152*s[i+1]+.0722*s[i+2])/255,w=.6+.4*clamp(1-Math.abs(l-.45)*2,0,1),n=(rnd()+rnd()-1)*amp*w*.5;s[i]+=n;s[i+1]+=n;s[i+2]+=n}
      }}
    x.putImageData(d,0,0);
  }

  /* ---------- el tratamiento completo ---------- */
  /* opts: {look, fx, fy (0..1 sobre la foto), zoom (1 = llena el cuadro), raw (sin color, para arrastrar rápido), aspect (ancho/alto; 0 = la de la foto), destello (bool), maxSide} */
  function bake(src,opts){
    var look=opts.look||LOOK0,maxSide=opts.maxSide||1280;
    return loadImg(src).then(function(im){
      var iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,asp=opts.aspect||iw/ih,cw,ch;
      if(iw/ih>asp){ch=ih;cw=ih*asp}else{cw=iw;ch=iw/asp}
      /* zoom: >1 acerca, <1 aleja (lo que sobra se llena con la misma foto desenfocada y oscura) */
      var z=clamp(opts.zoom||1,.4,4);cw/=z;ch/=z;
      var fx=opts.fx==null?.5:opts.fx,fy=opts.fy==null?.42:opts.fy;
      var cx0=cw<=iw?clamp(fx*iw-cw/2,0,iw-cw):(iw-cw)/2,cy0=ch<=ih?clamp(fy*ih-ch*.42,0,ih-ch):(ih-ch)/2;
      var k=Math.min(1,maxSide/Math.max(cw,ch)),W=Math.max(8,Math.round(cw*k)),H=Math.max(8,Math.round(ch*k));
      var c=mk(W,H),x=c.getContext('2d');x.imageSmoothingQuality='high';
      if(cw>iw||ch>ih){var cs=Math.max(W/iw,H/ih);x.fillStyle='#030B07';x.fillRect(0,0,W,H);try{x.filter='blur('+Math.round(W/40)+'px) brightness(.62) saturate(.8)'}catch(e){}
        x.drawImage(im,(W-iw*cs)/2-W*.05,(H-ih*cs)/2-H*.05,iw*cs*1.1,ih*cs*1.1);x.filter='none'}
      var sc=W/cw;x.drawImage(im,-cx0*sc,-cy0*sc,iw*sc,ih*sc);
      var seed=parseInt(hash(src),36)%100000,fxc=(fx*iw-cx0)/cw;
      if(opts.raw)return c;
      return tick().then(function(){cineVerde(c,look);return tick()}).then(function(){
        if(opts.destello&&look.destello){
          bloom(c,look.bloom);estela(c,look.estela);prisma(c,look.prisma,fxc<.5?1:-1);
          caGrain(c,look.ca,look.grano,seed+7);
        }
        return c;
      });
    });
  }
  function bakeURL(src,opts){return bake(src,opts).then(function(c){return c.toDataURL('image/jpeg',.88)})}

  /* ---------- memoria y cola (para el editor de diapositivas) ---------- */
  function keyOf(src,look,o){return hash(src)+'|'+[look.lutName===undefined?'':'n:'+look.lutName,look.lut,look.verde,look.destello?1:0,look.bloom,look.estela,look.prisma,look.ca,look.grano,lutName(),o.aspect||0,o.destello?1:0,Math.round((o.fx==null?.5:o.fx)*100),Math.round((o.fy==null?.42:o.fy)*100),Math.round((o.zoom||1)*100),o.maxSide||0].join(',')}
  function remember(k,v){cache[k]=v;lastBy[k.split('|')[0]]=v;order.push(k);while(order.length>MAXC){delete cache[order.shift()]}}
  function clearCache(){cache={};order=[]}
  function notify(){listeners.forEach(function(f){try{f({pending:pending,total:total})}catch(e){}})}
  function pump(){
    if(running||!queue.length)return;running=true;var job=queue.shift();
    job().then(function(){},function(){}).then(function(){running=false;pending=Math.max(0,pending-1);if(!pending)total=0;notify();pump()});
  }
  function get(src,look,o){
    var k=keyOf(src,look,o);if(cache[k])return cache[k];
    if(!inflight[k]){inflight[k]=true;pending++;total++;notify();
      queue.push(function(){return bakeURL(src,{look:look,fx:o.fx,fy:o.fy,zoom:o.zoom,aspect:o.aspect,destello:o.destello,maxSide:o.maxSide}).then(function(u){remember(k,u)}).catch(function(){remember(k,src)}).then(function(){delete inflight[k]})});
      pump();}
    return null;
  }
  function whenIdle(){return new Promise(function(res){if(!pending){res();return}var f=function(st){if(!st.pending){listeners.splice(listeners.indexOf(f),1);res()}};listeners.push(f)})}

  return {LOOK0:LOOK0,lookOf:lookOf,bake:bake,bakeURL:bakeURL,get:get,whenIdle:whenIdle,pending:function(){return pending},
          lastFor:function(src){return lastBy[hash(src)]||null},onProgress:function(f){listeners.push(f)},
          setLut:setLut,clearLut:clearLut,lutName:lutName,parseCube:parseCube,readLutFile:readLutFile,useLut:useLut,removeLut:removeLut,lutList:lutList,addLutFiles:addLutFiles,lutPicker:lutPicker,lutFor:lutFor,lutLook:lutLook,lutAmt:lutAmt,fxPanel:fxPanel,onLuts:function(f){lutCbs.push(f)},syncLuts:syncServer};
})();
