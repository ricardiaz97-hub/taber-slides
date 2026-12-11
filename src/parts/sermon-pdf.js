/* ===== Prédica desde un PDF (Taber Screens, etapa 2) =====
   Lee el texto de un PDF de sermón con pdf.js (se carga solo cuando se usa) y propone las diapositivas:
   título, puntos y versículos. Entiende tres formas de PDF:
   - Guion de púlpito con «DIAPOSITIVA 1 · TÍTULO» y «LEE: Juan 3:16 “…”» (los guiones de Ricardo).
   - PDF marcado con «↓LAMINA #1↓» (los guiones de clase del pastor).
   - Cualquier otro: título en letra grande, puntos numerados (1., I., A.) y citas bíblicas.
   Aquí no se toca la pantalla: solo se leen líneas y se arma la lista. La revisión y la Biblia están en screens.js. */
(function(){
'use strict';
var PDFJS_V='3.11.174';
var noAcc=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')};

/* ---------- Cargar pdf.js: primero del programa o de la página (vendor/), si no, de internet ---------- */
var loading=null;
function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=function(){res()};s.onerror=function(){s.remove();rej(new Error('no cargó '+src))};document.head.appendChild(s)})}
function loadPdfJs(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(loading)return loading;
  var here=/^https?:$/.test(location.protocol)?'/vendor/pdfjs-'+PDFJS_V+'/':null;
  var cdn='https://cdn.jsdelivr.net/npm/pdfjs-dist@'+PDFJS_V+'/legacy/build/';
  var bases=(here?[here]:[]).concat([cdn]);
  loading=bases.reduce(function(p,b){return p.catch(function(){return loadScript(b+'pdf.min.js').then(function(){if(!window.pdfjsLib)throw new Error('pdf.js');return b})})},Promise.reject()).then(function(b){
    window.pdfjsLib.GlobalWorkerOptions.workerSrc=b+'pdf.worker.min.js';
    return window.pdfjsLib;
  });
  loading.catch(function(){loading=null});
  return loading;
}

/* ---------- Del PDF a líneas: {p, sz, t, bold} en orden de lectura ---------- */
function readLines(lib,data){
  return lib.getDocument({data:data,disableFontFace:true,isEvalSupported:false}).promise.then(function(doc){
    var out=[],p=0;
    function next(){
      p++;if(p>doc.numPages){try{doc.destroy()}catch(e){}return out}
      return doc.getPage(p).then(function(pg){return pg.getTextContent()}).then(function(tc){
        out.push.apply(out,pageLines(tc,p));return next();
      });
    }
    return next();
  });
}
function pageLines(tc,p){
  var rows=[],styles=tc.styles||{};
  (tc.items||[]).forEach(function(it){
    if(!it.str||!it.transform)return;
    var y=it.transform[5],x=it.transform[4],sz=Math.hypot(it.transform[2],it.transform[3])||Math.abs(it.transform[0])||10;
    if(!it.str.trim()&&!rows.length)return;
    var r=null;for(var i=0;i<rows.length;i++)if(Math.abs(rows[i].y-y)<Math.max(sz,rows[i].sz)*0.5){r=rows[i];break}
    if(!r){r={y:y,items:[],sz:0};rows.push(r)}
    var st=styles[it.fontName]||{};
    r.items.push({x:x,s:it.str,w:it.width||0,b:/bold|black|heavy|semibold|demi/i.test((st.fontFamily||'')+' '+(it.fontName||''))});
    if(it.str.trim())r.sz=Math.max(r.sz,sz);
  });
  rows.sort(function(a,b){return b.y-a.y});
  var out=[];
  rows.forEach(function(r){
    r.items.sort(function(a,b){return a.x-b.x});
    var s='',end=null,bold=0,all=0;
    r.items.forEach(function(i){
      if(end!==null&&i.x-end>r.sz*0.15&&!/\s$/.test(s)&&!/^\s/.test(i.s))s+=' ';
      s+=i.s;end=i.x+i.w;var n=i.s.trim().length;all+=n;if(i.b)bold+=n;
    });
    s=s.replace(/\s+/g,' ').trim();
    if(s)out.push({p:p,sz:Math.round(r.sz*10)/10,t:s,bold:all>0&&bold/all>0.6});
  });
  return out;
}

/* ---------- Citas bíblicas ---------- */
function makeRefs(books,alias){
  var keys=books.map(function(b){return noAcc(b).replace(/\s+/g,'')});
  function book(name){
    var s0=noAcc(name).replace(/\./g,'').trim();
    var a=[s0.replace(/\s+/g,''),s0.replace(/^(primera|primer|1ra|1a|iii|ii|i)\s+/,function(x){return /^(iii|tercer)/.test(x)?'3':/^(ii|segund)/.test(x)?'2':'1'}).replace(/^(segunda|segundo|2da|2a)\s+/,'2').replace(/^(tercera|tercer|3ra|3a)\s+/,'3').replace(/\s+/g,'')];
    for(var j=0;j<a.length;j++){
      var s=a[j];if(s.length<2)continue;
      if(alias&&alias[s])return alias[s]-1;
      for(var i=0;i<keys.length;i++)if(keys[i]===s)return i;
      if(s.length>=4)for(i=0;i<keys.length;i++)if(keys[i].indexOf(s)===0)return i;
    }
    return -1;
  }
  var RX=/((?:[123]\s*|I{1,3}\s+)[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+\.?|[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+\.?)\s+(\d{1,3})\s*:\s*(\d{1,3}[ab]?(?:\s*[-–]\s*\d{1,3}[ab]?)?(?:\s*,\s*\d{1,3}[ab]?(?:\s*[-–]\s*\d{1,3}[ab]?)?)*)/g;
  /* Todas las citas de un texto: [{ref, b, c, vs:[[v1,v2]], at, len}] */
  function find(t){
    var out=[],m;RX.lastIndex=0;
    while((m=RX.exec(t))){
      var b=book(m[1]);
      if(b<0){/* «de Juan 3:16»: la palabra pegada pudo ser otra; prueba sin la primera palabra */continue}
      var vs=m[3].split(',').map(function(x){var a=x.split(/[-–]/);var v1=parseInt(a[0],10),v2=a[1]?parseInt(a[1],10):v1;return [v1,Math.max(v1,v2)]});
      var label=books[b]+' '+m[2]+':'+m[3].replace(/\s+/g,'').replace(/–/g,'-').replace(/,/g,', ');
      out.push({ref:label,b:b,c:+m[2],vs:vs,at:m.index,len:m[0].length});
    }
    return out;
  }
  return {find:find,book:book};
}

/* ---------- Ayudas de texto ---------- */
function isUpper(s){return /[A-ZÁÉÍÓÚÑ]/.test(s)&&s===s.toUpperCase()}
/* «CARRO DEPORTIVO, FRENOS DE BICICLETA» → «Carro deportivo, frenos de bicicleta», pero deja «Dios», «Pablo»… como se escriben en el texto */
function sentence(s,proper){
  if(!isUpper(s))return s;
  var first=true;
  return s.toLowerCase().replace(/[a-záéíóúüñ]+/g,function(w){
    var out=proper[w]||w;
    if(first){out=out.charAt(0).toUpperCase()+out.slice(1);first=false}
    return out;
  }).replace(/([.!?¿¡]\s*)([a-záéíóúñ])/g,function(_,a,b){return a+b.toUpperCase()});
}
function properNouns(lines){
  var d={},low={};
  lines.forEach(function(l){
    if(isUpper(l.t))return;
    l.t.replace(/(^|[^.!?¿¡:“"«]\s)([A-ZÁÉÍÓÚÑ][a-záéíóúüñ]+)/g,function(_,a,w){d[w.toLowerCase()]=w;return _});
    l.t.replace(/[a-záéíóúüñ]+/g,function(w){low[w]=1;return w});
  });
  Object.keys(d).forEach(function(k){if(low[k])delete d[k]});
  return d;
}
function same(a,b){var x=noAcc(a).replace(/[^a-z0-9]+/g,' ').trim(),y=noAcc(b).replace(/[^a-z0-9]+/g,' ').trim();return !!x&&(x===y||x.indexOf(y)===0&&y.length>8||y.indexOf(x)===0&&x.length>8)}
var NUM=/^\s*((?:\d{1,2}(?:\.\d{1,2})*)|[IVX]{1,5}|[A-H])\s*[.)]\s+(\S.{0,110})$/;
function versionOf(text){
  var t=noAcc(text);
  if(/reina[\s-]*valera\s*1960|rvr\s*1960|rv\s*1960|rv60|rvr60/.test(t))return 'RVR1960';
  if(/nueva version internacional|\bnvi\b/.test(t))return 'NVI';
  if(/nueva traduccion viviente|\bntv\b/.test(t))return 'NTV';
  if(/dios habla hoy|\bdhh\b/.test(t))return 'DHH';
  if(/la biblia de las americas|\blbla\b/.test(t))return 'LBLA';
  return '';
}
function median(a){if(!a.length)return 12;a=a.slice().sort(function(x,y){return x-y});return a[Math.floor(a.length/2)]}

/* ---------- Líneas → prédica ---------- */
function parse(lines,opts){
  opts=opts||{};
  var R=makeRefs(opts.books||[],opts.alias||{});
  var chars=lines.reduce(function(n,l){return n+l.t.length},0);
  if(chars<40)return {scanned:true,items:[],title:'',mode:'vacío'};
  /* Quitar encabezados y pies que se repiten en cada página («Página 3», «Título · Juan 3:16 Página 4») */
  var seen={},pages={};
  lines.forEach(function(l){pages[l.p]=1;var k=noAcc(l.t).replace(/\d+/g,'#');(seen[k]=seen[k]||{})[l.p]=1});
  var np=Object.keys(pages).length;
  lines=lines.filter(function(l){
    if(/^p[aá]gina\s+\d+(\s+de\s+\d+)?$/i.test(l.t)||/^\d{1,3}$/.test(l.t))return false;
    var k=noAcc(l.t).replace(/\d+/g,'#');
    return !(np>=3&&Object.keys(seen[k]).length>=Math.max(3,np*0.5));
  });
  /* Tamaño de la letra normal (la que más se usa) */
  /* (sin contar los versículos citados, que suelen ir en otra letra) */
  var inQ=false,w={};
  lines.forEach(function(l,k){
    var prevLee=k>0&&/^LEE\s*:/i.test(lines[k-1].t);
    if(!inQ&&prevLee&&/^[“"«]/.test(l.t))inQ=true;
    if(!inQ)w[l.sz]=(w[l.sz]||0)+l.t.length;
    if(inQ&&/[”»]|"\s*\.?$/.test(l.t))inQ=false;
  });
  var body=+Object.keys(w).sort(function(a,b){return w[b]-w[a]})[0]||12;
  var proper=properNouns(lines);
  var all=lines.map(function(l){return l.t}).join('\n');
  var ver=versionOf(all.slice(0,3000));
  /* Título: las líneas más grandes de la primera página */
  var p1=lines.filter(function(l){return l.p===lines[0].p}),max=Math.max.apply(null,p1.map(function(l){return l.sz})),title='',ti=-1;
  for(var i=0;i<lines.length&&lines[i].p===lines[0].p;i++){
    if(Math.abs(lines[i].sz-max)<0.6){title+=(title?' ':'')+lines[i].t;ti=i}else if(title)break;
  }
  title=sentence(title,proper);
  var sub='',base=/texto\s+base\s*:\s*([^·|]+)/i.exec(all.slice(0,1500));
  if(base)sub=base[1].trim();
  var who=/(?:predicador|predica|por|pastor|expositor)\s*:\s*([^·|\n]{3,60})/i.exec(all.slice(0,1500));
  if(who)sub=who[1].trim()+(sub?' · '+sub:'');

  var mode=lines.filter(function(l){return /^DIAPOSITIVA\s+\d+/i.test(l.t)}).length>=2?'guion':
    lines.filter(function(l){return /L[AÁ]MINA\s*#?\s*\d+/i.test(l.t)}).length>=2?'marcado':'general';
  var items=[];
  function add(it,on){it.on=on!==false;items.push(it);return it}
  function verse(ref,text,on){var r=R.find(ref)[0];return add({kind:'verso',ref:r?r.ref:ref.trim(),text:text||'',ver:ver,want:r||null},on)}
  if(title)add({kind:'titulo',eyebrow:'Prédica',title:title,sub:sub});

  if(mode==='guion'){
    var heading=null,slide=null,cap=null,frase=null;
    var flush=function(){
      if(frase){add({kind:'texto',text:frase.t,frase:true},false);frase=null}
      if(!slide)return;
      var s=slide;slide=null;
      var tt=sentence(s.title,proper),generic=/^(el |la |los )?(texto|lectura|vers[ií]culos?|pasajes?|cita)( (base|biblic[oa]))?$/i.test(noAcc(s.title));
      if(s.point){
        add({kind:'punto',n:s.point.n,text:s.point.text});
        if(!same(s.point.text,s.title)&&!generic)add({kind:'texto',text:tt});
      }else if(s.title&&!(items.length===1&&title&&same(s.title,title))&&!(generic&&s.verses.length))add({kind:'texto',text:tt});
      s.verses.forEach(function(v){verse(v.ref,v.text)});
    };
    var closes=function(t){return /[”»]/.test(t)||(t.match(/"/g)||[]).length>=2};
    var endCap=function(){
      var v=cap;cap=null;
      v.text=v.text.replace(/^[“"«]\s*/,'').replace(/\s*[”"»]\s*[.,;]?\s*(\([^)]*\))?\s*$/,'').trim();
      (slide||(slide={title:'',verses:[]})).verses.push(v);
    };
    var start=lines.findIndex?lines.findIndex(function(l){return /^DIAPOSITIVA\s+\d+/i.test(l.t)}):0;
    /* Los encabezados de sección (letra grande) que vienen antes de la primera diapositiva también cuentan */
    var firstHead=start;for(i=start-1;i>ti;i--){if(lines[i].sz>=body*1.4&&lines[i].p!==lines[0].p){firstHead=i}}
    for(i=Math.min(firstHead,start);i<lines.length;i++){
      var l=lines[i],m;
      if(cap){
        if(!cap.text&&!/^[“"«]/.test(l.t)||/^(DIAPOSITIVA\s+\d+|LEE\s*:)/i.test(l.t)||cap.text.length>1500)endCap();/* el versículo no viene escrito: se toma de la Biblia */
        else{cap.text+=(cap.text?' ':'')+l.t;if(closes(cap.text))endCap();continue}
      }
      if((m=/^DIAPOSITIVA\s+(\d+)\s*(?:[·:\-–—|]\s*(.*))?$/i.exec(l.t))){
        flush();slide={n:+m[1],title:(m[2]||'').trim(),verses:[]};
        while(lines[i+1]&&Math.abs(lines[i+1].sz-l.sz)<0.6&&isUpper(lines[i+1].t)&&!/^(DIAPOSITIVA|LEE)\b/i.test(lines[i+1].t)){i++;slide.title+=' '+lines[i].t}
        if(heading&&!heading.used&&heading.n){slide.point={n:heading.n,text:heading.text};heading.used=true}
        continue;
      }
      if((m=/^LEE\s*:\s*(.+)$/i.exec(l.t))&&R.find(m[1]).length){
        if(frase){add({kind:'texto',text:frase.t,frase:true},false);frase=null}
        var q=/[“"«].*$/.exec(m[1]);cap={ref:m[1].replace(/\s*[“"«].*$/,''),text:q?q[0]:''};
        if(q&&closes(cap.text))endCap();
        continue;
      }
      if(l.sz>=body*1.4&&l.t.length<=110){
        if(frase){add({kind:'texto',text:frase.t,frase:true},false);frase=null}
        var hm=NUM.exec(l.t);
        if(heading&&heading.line===i-1&&!heading.used){heading.text+=' '+l.t;heading.line=i;continue}
        heading={n:hm?hm[1]:'',text:hm?hm[2]:l.t.replace(/:.*$/,''),line:i};
        continue;
      }
      if(l.sz>=body*1.15&&l.sz<body*1.4&&!/^\(/.test(l.t)){
        if(frase&&frase.line>=i-1)frase.t+=' '+l.t;else{if(frase)add({kind:'texto',text:frase.t,frase:true},false);frase={t:l.t}}
        frase.line=i;continue;
      }
      if(frase&&!(l.sz>=body*1.15)){add({kind:'texto',text:frase.t,frase:true},false);frase=null}
    }
    if(cap)endCap();
    flush();
  }
  else if(mode==='marcado'){
    var LM=/[↓↑]?\s*L[AÁ]MINAS?\s*#?\s*\d+(?:\s*[-–,y]\s*#?\s*\d+)*\s*[↓↑]?/i;
    var seenM={};
    var refsIn=function(a,b){for(var k=a;k<b;k++)R.find(lines[k].t).forEach(function(r){if(!seenM[r.ref]){seenM[r.ref]=1;verse(r.ref,'',false)}})};
    /* «Los pobres en espíritu (Mateo 5:3)»: el punto sin la cita, y la cita como versículo aparte */
    var headItem=function(text){
      var refs=R.find(text),clean=text.replace(/\s*\(([^)]*)\)\s*$/,function(x,inner){var bm=/^\s*((?:[123]\s*)?[^\d\s]+)\s+\d/.exec(inner);return R.find(inner).length||bm&&R.book(bm[1])>=0?'':x}).replace(/[.:]\s*$/,'').trim();
      var hm=NUM.exec(clean);
      if(hm)add({kind:'punto',n:hm[1],text:sentence(hm[2],proper)});
      else add({kind:'texto',text:sentence(clean,proper)});
      refs.forEach(function(r){if(seenM[r.ref])return;seenM[r.ref]=1;var n=r.vs.reduce(function(t,v){return t+v[1]-v[0]+1},0);verse(r.ref,'',n<=6)});
    };
    var isHead=function(t){return t&&t.length<=130&&!LM.test(t)&&(NUM.test(t)||isUpper(t))};
    var marks=[];lines.forEach(function(l,k){if(LM.test(l.t))marks.push(k)});
    marks.forEach(function(k,j){
      var head=lines[k].t.replace(LM,'').replace(/\s+/g,' ').trim(),from=k+1;
      var next=lines[k+1]?lines[k+1].t:'';
      if(/^(desarrollo|resumen.*|contenido.*)$/i.test(noAcc(head))){
        if(next&&j===0&&items[0]&&items[0].kind==='titulo'){
          var tm=/^(?:tema\s*(?:de\s*la\s*)?(?:clase)?\s*#?\s*\d*\s*:\s*)?(.+)$/i.exec(next);
          items[0].title=sentence(tm[1].trim(),proper);items[0].eyebrow=/clase/i.test(next)?'Clase':'Prédica';from=k+2;
        }
        head='';
      }
      if(!head&&isHead(next)&&from===k+1){head=next;from=k+2}
      if(head)headItem(head);
      refsIn(from,j+1<marks.length?marks[j+1]:lines.length);
    });
  }
  else{
    var seenR={};
    for(i=ti+1;i<lines.length;i++){
      var L=lines[i],hm2=NUM.exec(L.t),big=L.sz>=body*1.25&&L.t.length<=90;
      var refs=R.find(L.t),alone=refs.length===1&&L.t.replace(/[“”"«»()\[\].,;:\s-]/g,'').length<=refs[0].len+3;
      if(alone){if(!seenR[refs[0].ref])seenR[refs[0].ref]=verse(refs[0].ref,'',true);else seenR[refs[0].ref].on=true;continue}
      if(hm2&&(big||L.bold||L.t.length<=70)&&!/[,;]$/.test(L.t)){add({kind:'punto',n:hm2[1],text:sentence(hm2[2].replace(/[.:]\s*$/,''),proper)});}
      else if(big&&!/[.,;]$/.test(L.t))add({kind:'texto',text:sentence(L.t,proper)},!/^\(/.test(L.t));
      refs.forEach(function(r){if(!seenR[r.ref])seenR[r.ref]=verse(r.ref,'',false)});
    }
  }
  if(items[0]&&items[0].kind==='titulo')title=items[0].title;
  return {title:title,sub:sub,ver:ver,mode:mode,items:items,body:body};
}

window.TS_SERMON_PDF={version:PDFJS_V,load:loadPdfJs,lines:readLines,parse:parse,refs:makeRefs};
})();
