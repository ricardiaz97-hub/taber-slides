/* ===== Taber Redes: historias, posts y portadas 16:9 con la marca Permanecemos =====
   Las fotos solo viven en memoria mientras la app está abierta (como en Pegar de WhatsApp).
   El texto y los ajustes sí se guardan en este navegador.
   Cada foto tiene su propio diseño (preset) y decide qué gráficos de la marca lleva. */
var RD=(function(){
  var API=window.TS_API,h=API.h,LSK='taber-redes';
  var FMT={
    historia:{name:'Historia',size:'1080×1920',W:1080,H:1920,u:540},
    post:{name:'Post',size:'1080×1350 (4:5)',W:1080,H:1350,u:540},
    slide:{name:'16:9',size:'1920×1080',W:1920,H:1080,u:960}
  };
  /* Zona segura (en unidades de 540 o 960 de ancho). En historias deja libres los botones de Instagram arriba y abajo. */
  var SAFE={historia:{l:36,r:36,t:128,b:210},post:{l:32,r:32,t:28,b:30},slide:{l:44,r:44,t:32,b:34}};
  var SZ={historia:{title:35,verse:16,mono:12,big:27,logo:30,bars:180},post:{title:36,verse:14,mono:11,big:25,logo:28,bars:38},slide:{title:36,verse:15,mono:11,big:30,logo:28,bars:28}};
  var DEF={fmt:'historia',title:'PERMANECEMOS',verse:'«Él mismo os perfeccione, afirme, fortalezca y establezca.»',ref:'1 PEDRO 5 : 10',date:'[ FECHA ]',place:'[ LUGAR ]',
    frase:'Aquí aprendimos que *no estamos solos*.',nombre:'Nombre · Jóvenes Taber',preset:'clasico',pmLook:{}};
  var S=load(),photos=[],cur=-1,el={},bakeCache={},renderT=0,busy=false;
  var draft={preset:S.preset,o:{}};
  if(!S.style)S.style='permanecemos';   /* diseño cuando todavía no hay fotos */

  function load(){try{var j=JSON.parse(localStorage.getItem(LSK)||'null');return Object.assign({},DEF,j||{})}catch(e){return Object.assign({},DEF)}}
  function save(){try{localStorage.setItem(LSK,JSON.stringify(S))}catch(e){}}
  function look(){return PM.lookOf({pmLook:S.pmLook})}
  function item(){return photos[cur]||draft}
  function presetOf(p){return PRESETS[p.preset]?p.preset:'clasico'}
  function gfx(p){return Object.assign({},PRESETS[presetOf(p)].g,p.o||{})}
  function fraseOf(p){return p.frase!=null?p.frase:S.frase}
  function nombreOf(p){return p.nombre!=null?p.nombre:S.nombre}

  /* ---------- fotos ---------- */
  function shrink(file,max){
    return new Promise(function(res){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){
      var k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);res({u:c.toDataURL('image/jpeg',.9),w:c.width,h:c.height})};im.onerror=function(){res(null)};im.src=r.result};r.readAsDataURL(file)});
  }
  function addFiles(files){
    var list=[].slice.call(files||[]).filter(function(f){return /^image\//.test(f.type)});if(!list.length)return;
    API.toast('Preparando '+list.length+(list.length===1?' foto…':' fotos…'));
    var base=item();
    list.reduce(function(p,f){return p.then(function(){return shrink(f,2200).then(function(r){if(r)photos.push({src:r.u,iw:r.w,ih:r.h,zoom:1,fx:.5,fy:.42,name:f.name,preset:presetOf(base),o:Object.assign({},base.o||{})})})})},Promise.resolve())
      .then(function(){if(cur<0)cur=0;drawPhotos();drawFocus();drawSide();drawZoom();later(0)});
  }

  /* ---------- piezas de dibujo ---------- */
  /* Lenguajes de diseño: mismos diseños, distinta piel */
  var STY={
    permanecemos:{name:'Permanecemos',desc:'Negro verdoso y amarillo',bg:'#030B07',sh:'3,11,7',fg:'#F4F8EE',fg2:'#DDE8DA',body:'#EEF6EC',acc:'#FFD60A',line:'rgba(94,220,148,.55)',
      disp:'900 PX Unbounded',dispLs:-.02,upper:true,serif:null,bodyF:'"Space Grotesk"',monoF:'500 PX "JetBrains Mono"',monoLs:.14,monoUp:false,symK:1.37,grade:'pm',sw:['#030B07','#0E9A52','#FFD60A']},
    vidrio:{name:'Vidrio estelar',desc:'Vidrio sci-fi naranja y negro',bg:'#080606',sh:'8,6,6',fg:'#F5EEE6',fg2:'#E8DCCF',body:'#EFE6DC',acc:'#FF7A1A',acc2:'#FFB27A',line:'rgba(255,122,26,.55)',
      disp:'700 PX "Chakra Petch"',dispLs:.01,upper:true,serif:null,bodyF:'Archivo',monoF:'600 PX "Chakra Petch"',monoLs:.22,monoUp:true,symK:.7,grade:'none',sw:['#080606','#FF7A1A','#FFB27A']},
    resplandor:{name:'Resplandor',desc:'Azul de concierto y luz cálida',bg:'#050a22',sh:'5,10,34',fg:'#F7F1E8',fg2:'#D6DDF2',body:'#EEF0F8',acc:'#FFD9A6',line:'rgba(190,210,255,.45)',
      disp:'800 PX Archivo',dispLs:-.035,upper:false,serif:'italic 400 PX "Instrument Serif"',bodyF:'Archivo',monoF:'600 PX Archivo',monoLs:.2,monoUp:true,symK:.7,grade:'rs',sw:['#050a22','#3E6BFF','#FFD9A6']}
  };
  var TH=STY.permanecemos;
  function sty(){return STY[S.style]?S.style:'permanecemos'}
  function F(f,px){return f.replace('PX',px+'px')}
  var SYM_A=new Path2D('M10 10H32V90H10Z M38 10H76L90 24V48L76 62H38Z M52 24V48H70L76 42V30L70 24Z M38 68H54V90H38Z'),SYM_B=new Path2D('M60 68H76L66 90H60Z');
  function symbol(x,X,Y,size){
    if(TH===STY.permanecemos){x.save();x.translate(X,Y);x.scale(size/100,size/100);x.fillStyle=TH.fg;x.fill(SYM_A,'evenodd');x.fillStyle=TH.acc;x.fill(SYM_B);x.restore();return}
    var cx=X+size/2,cy=Y+size/2;x.save();x.shadowColor=TH.acc;x.shadowBlur=size*.5;x.fillStyle=TH.acc;
    if(TH===STY.vidrio){var r=size*.26;x.translate(cx,cy);x.rotate(Math.PI/4);x.fillRect(-r,-r,r*2,r*2)}
    else{var R=size*.42,q=size*.08;x.beginPath();x.moveTo(cx,cy-R);x.quadraticCurveTo(cx+q,cy-q,cx+R,cy);x.quadraticCurveTo(cx+q,cy+q,cx,cy+R);x.quadraticCurveTo(cx-q,cy+q,cx-R,cy);x.quadraticCurveTo(cx-q,cy-q,cx,cy-R);x.fill()}
    x.restore()}
  function grad(x,x0,y0,x1,y1,stops){var g=x.createLinearGradient(x0,y0,x1,y1);stops.forEach(function(s){g.addColorStop(s[0],s[1])});return g}
  function spaced(x,px){try{x.letterSpacing=px+'px'}catch(e){}}
  function wrap(x,text,maxW){var out=[];String(text||'').split('\n').forEach(function(par){var words=par.split(/\s+/).filter(Boolean),line='';words.forEach(function(w){var t=line?line+' '+w:w;if(x.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});if(line)out.push(line)});return out}
  function dateLine(){return [S.date,S.place].filter(function(t){return t&&t.trim()}).join(' · ')}
  function logoImg(){var src=(API.logo&&API.logo())||API.defaultLogo;if(logoImg.src!==src){logoImg.src=src;logoImg.im=new Image();logoImg.p=new Promise(function(r){logoImg.im.onload=r;logoImg.im.onerror=r});logoImg.im.src=src}return logoImg.p.then(function(){return logoImg.im})}

  function shadeB(c,hu,a){if(a<=0)return;var x=c.x,s=c.s,y0=(c.uh-hu)*s;x.fillStyle=grad(x,0,c.uh*s,0,y0,[[0,'rgba('+TH.sh+','+a+')'],[.35,'rgba('+TH.sh+','+a+')'],[1,'rgba('+TH.sh+',0)']]);x.fillRect(0,y0,c.Wpx,hu*s+1)}
  function shadeT(c,hu,a){if(a<=0)return;var x=c.x,s=c.s;x.fillStyle=grad(x,0,0,0,hu*s,[[0,'rgba('+TH.sh+','+a+')'],[.3,'rgba('+TH.sh+','+a+')'],[1,'rgba('+TH.sh+',0)']]);x.fillRect(0,0,c.Wpx,hu*s)}
  function veil(c,a){if(a<=0)return;c.x.fillStyle='rgba('+TH.sh+','+a+')';c.x.fillRect(0,0,c.Wpx,c.Hpx)}
  function bars(c){
    var pos=c.g.bars;if(pos!=='abajo'&&pos!=='arriba')return;
    if(TH!==STY.permanecemos)return glowArt(c,pos);
    var x=c.x,s=c.s,W=c.Wpx,bh=c.z.bars*s,gap=(c.fmt==='slide'?9:10)*s,bar=(c.fmt==='slide'?5:6)*s,cv=document.createElement('canvas');cv.width=W;cv.height=Math.max(1,Math.round(bh));
    var cx=cv.getContext('2d');cx.fillStyle='rgba(14,154,82,.55)';for(var px=gap;px<W;px+=gap+bar)cx.fillRect(px,0,bar,cv.height);
    cx.globalCompositeOperation='destination-in';cx.fillStyle=pos==='abajo'?grad(cx,0,cv.height,0,0,[[0,'#000'],[1,'rgba(0,0,0,0)']]):grad(cx,0,0,0,cv.height,[[0,'#000'],[1,'rgba(0,0,0,0)']]);cx.fillRect(0,0,W,cv.height);
    x.drawImage(cv,0,pos==='abajo'?c.Hpx-cv.height:0);
  }
  /* Vidrio estelar: brillo naranja, línea con rombo y destellos. Resplandor: luz cálida y prisma suave. */
  function glowArt(c,pos){
    var x=c.x,s=c.s,W=c.Wpx,H=c.Hpx,bh=Math.max(c.z.bars,60)*s*(c.fmt==='historia'?1:1.6),top=pos==='arriba',y0=top?0:H-bh;
    x.save();x.globalCompositeOperation='screen';
    if(TH===STY.vidrio){
      var g=x.createRadialGradient(W*.85,top?0:H,0,W*.85,top?0:H,W*.75);g.addColorStop(0,'rgba(255,122,26,.55)');g.addColorStop(1,'rgba(255,122,26,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
      x.restore();x.save();var ly=top?bh*.55:H-bh*.55;x.fillStyle=grad(x,0,0,W,0,[[0,'rgba(255,122,26,0)'],[.5,'rgba(255,178,122,.9)'],[1,'rgba(255,122,26,0)']]);x.fillRect(0,ly,W,Math.max(1,1.2*s));
      x.translate(W/2,ly);x.rotate(Math.PI/4);x.fillStyle=TH.acc;x.shadowColor=TH.acc;x.shadowBlur=12*s;x.fillRect(-4*s,-4*s,8*s,8*s);x.restore();x.save();
      var rnd=1;for(var i=0;i<14;i++){rnd=(rnd*16807)%2147483647;var px=(rnd%1000)/1000*W;rnd=(rnd*16807)%2147483647;var py=y0+(rnd%1000)/1000*bh;var r=(.6+(i%3)*.5)*s;x.fillStyle='rgba(255,220,190,'+(.4+(i%4)*.15)+')';x.beginPath();x.arc(px,py,r,0,7);x.fill()}
    }else{
      var g2=x.createRadialGradient(W*.15,top?0:H,0,W*.15,top?0:H,W*.8);g2.addColorStop(0,'rgba(255,170,90,.45)');g2.addColorStop(1,'rgba(255,170,90,0)');x.fillStyle=g2;x.fillRect(0,0,W,H);
      /* prisma: franjas pastel en diagonal, con borde suave por todos lados (sin cuadro visible) */
      var pw=Math.round(W*.7),ph=Math.round(bh*1.4),pc=document.createElement('canvas');pc.width=pw;pc.height=ph;var px2=pc.getContext('2d');
      var pg=px2.createLinearGradient(0,0,pw,ph);[[0,'rgba(255,140,190,0)'],[.3,'rgba(255,170,210,.26)'],[.5,'rgba(255,220,150,.26)'],[.7,'rgba(140,210,255,.26)'],[1,'rgba(140,210,255,0)']].forEach(function(t){pg.addColorStop(t[0],t[1])});
      px2.fillStyle=pg;px2.fillRect(0,0,pw,ph);px2.globalCompositeOperation='destination-in';
      var m=px2.createRadialGradient(pw/2,ph/2,0,pw/2,ph/2,Math.max(pw,ph)/2);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.55,'rgba(0,0,0,.6)');m.addColorStop(1,'rgba(0,0,0,0)');
      px2.setTransform(1,0,0,ph/pw,0,ph/2-ph*ph/pw/2);px2.fillStyle=m;px2.fillRect(0,0,pw,pw);
      x.drawImage(pc,W-pw*.85,top?-ph*.25:H-ph*.75);
    }
    x.restore();
  }
  function monoText(c,text,X,Y,px,color,align,ls){var x=c.x,s=c.s;if(TH.monoUp)text=String(text).toUpperCase();x.font=F(TH.monoF,px*s);spaced(x,(ls==null?TH.monoLs:Math.max(ls,TH.monoLs))*px*s);x.fillStyle=color;x.textAlign=align||'left';x.fillText(text,X*s,Y*s);x.textAlign='left';spaced(x,0)}
  /* Fila de arriba: logo de la iglesia a la izquierda y referencia a la derecha */
  function topRow(c){
    var t=c.sf.t,lh=c.z.logo;
    if(c.g.logo&&c.lg&&c.lg.width){var w=c.lg.width*lh/c.lg.height;c.x.drawImage(c.lg,c.sf.l*c.s,t*c.s,w*c.s,lh*c.s)}
    if(c.g.ref&&S.ref)monoText(c,S.ref,c.u-c.sf.r,t+lh*.7,c.z.mono+1,TH.fg,'right');
    return t+lh;
  }

  /* Bloques de texto: cada uno sabe su alto (en unidades) y cómo dibujarse en un rectángulo */
  function gap(n){return {h:n,draw:function(){}}}
  function xFor(align,X,W){return align==='center'?X+W/2:align==='right'?X+W:X}
  function linesIt(c,font,px,lh,color,text,maxW,align,ls){
    var x=c.x;x.font=font.replace('PX',px*c.s+'px');spaced(x,(ls||0)*px*c.s);var L=wrap(x,text,maxW*c.s);spaced(x,0);if(!L.length)return null;
    return {h:(L.length-1)*lh+px*1.05,draw:function(top,X,W){x.font=font.replace('PX',px*c.s+'px');spaced(x,(ls||0)*px*c.s);x.fillStyle=color;x.textAlign=align;x.textBaseline='alphabetic';
      L.forEach(function(l,i){x.fillText(l,xFor(align,X,W)*c.s,(top+px*.8+i*lh)*c.s)});x.textAlign='left';spaced(x,0)}};
  }
  /* Texto con *asteriscos* en amarillo */
  function richIt(c,weight,px,lh,text,maxW,align){
    var x=c.x,s=c.s,words=[],on=false;
    String(text||'').split(/\s+/).filter(Boolean).forEach(function(w){var st=w.charAt(0)==='*';if(st){on=true;w=w.slice(1)}var en=/\*[.,;:!?»”"]*$/.test(w);if(en)w=w.replace(/\*([.,;:!?»”"]*)$/,'$1');words.push({t:w,y:on});if(en)on=false});
    if(!words.length)return null;
    function font(em){x.font=em&&TH.serif?F(TH.serif,px*s*1.12):weight+' '+px*s+'px '+TH.bodyF}
    font();var sp=x.measureText(' ').width,lines=[],line=[],lw=0;
    words.forEach(function(w){font(w.y);var ww=x.measureText(w.t).width;font();if(line.length&&lw+sp+ww>maxW*s){lines.push({w:line,lw:lw});line=[];lw=0}lw+=(line.length?sp:0)+ww;line.push({t:w.t,y:w.y,ww:ww})});if(line.length)lines.push({w:line,lw:lw});
    return {h:(lines.length-1)*lh+px*1.05,draw:function(top,X,W){font();x.textAlign='left';
      lines.forEach(function(L,i){var px0=align==='center'?(X+W/2)*s-L.lw/2:align==='right'?(X+W)*s-L.lw:X*s,y=(top+px*.8+i*lh)*s;
        L.w.forEach(function(w){font(w.y);x.fillStyle=w.y?TH.acc:TH.fg;x.fillText(w.t,px0,y);font();px0+=w.ww+sp})})}};
  }
  function titleIt(c,px,sym,maxW,align,color){
    var x=c.x,s=c.s,raw=S.title||'';if(TH.upper)raw=raw.toUpperCase();if(!raw.replace(/\*/g,'').trim())return null;
    var segs=raw.split('*').map(function(t,i){return {t:t,em:i%2===1}}).filter(function(g){return g.t});
    var fp=px;
    function font(em){x.font=em&&TH.serif?F(TH.serif,fp*s*1.15):F(TH.disp,fp*s);spaced(x,(em&&TH.serif?-.01:TH.dispLs)*fp*s)}
    function width(){return segs.reduce(function(a,g){font(g.em);return a+x.measureText(g.t).width},0)/s}
    var symW=function(){return sym?fp*TH.symK+14:0};
    while(width()>maxW-symW()&&fp>12)fp-=1;
    var tw=width();spaced(x,0);var sz=fp*TH.symK,hh=sym?Math.max(sz,fp*.74):fp*.74;
    return {h:hh,draw:function(top,X,W){var total=symW()+tw,x0=align==='center'?X+W/2-total/2:align==='right'?X+W-total:X,base=top+hh/2+fp*.36;
      if(sym)symbol(x,x0*s,(base-sz/2-fp*.36)*s,sz*s);var px0=(x0+symW())*s;x.textAlign='left';
      segs.forEach(function(g){font(g.em);x.fillStyle=g.em?TH.acc:(color||TH.fg);x.fillText(g.t,px0,base*s);px0+=x.measureText(g.t).width});spaced(x,0)}};
  }
  /* Tamaños editables: t = títulos y texto grande, b = texto, s = texto pequeño, e = logo y gráficos */
  var KDEF={t:1,b:1.15,s:1.35,e:1.1};
  function kOf(){return Object.assign({},KDEF,S.k||{})}
  function sized(z){var k=kOf();return {title:z.title*k.t,big:z.big*k.t,verse:z.verse*k.b,mono:z.mono*k.s,logo:z.logo*k.e,bars:z.bars*k.e}}
  function symIt(c,size){size=size*(c.ke||1);return {h:size,draw:function(top,X,W){symbol(c.x,(X+W/2-size/2)*c.s,top*c.s,size*c.s)}}}
  function monoIt(c,text,px,color,align,square){
    if(!text)return null;return {h:px,draw:function(top,X,W){var y=top+px*.82,tx=X;
      if(square&&align!=='center'&&align!=='right'){c.x.fillStyle=color;c.x.fillRect(X*c.s,(y-px*.78)*c.s,px*.78*c.s,px*.78*c.s);tx=X+px*.78+8}
      monoText(c,text,align==='left'||!align?tx:xFor(align,X,W),y,px,color,align)}};
  }
  /* Etiqueta pequeña: símbolo + PERMANECEMOS en mono */
  function tagIt(c,extra,align){
    var px=c.z.mono,sz=c.g.sym?px*2.2:0,txt=((S.title||'').replace(/\*/g,'')+(extra?'  ·  '+extra:'')).toUpperCase();if(!txt.trim())return null;
    return {h:Math.max(sz,px),draw:function(top,X,W){var x=c.x,s=c.s;x.font=F(TH.monoF,px*s);spaced(x,Math.max(.16,TH.monoLs)*px*s);var tw=x.measureText(txt).width/s;spaced(x,0);
      var total=(sz?sz+10:0)+tw,x0=align==='center'?X+W/2-total/2:X,mid=top+Math.max(sz,px)/2;
      if(sz)symbol(x,x0*s,(mid-sz/2)*s,sz*s);monoText(c,txt,x0+(sz?sz+10:0),mid+px*.36,px,TH.fg2,'left',.16)}};
  }
  function verseIt(c,maxW,align,px){px=px||c.z.verse;return linesIt(c,'400 PX '+TH.bodyF,px,px*1.45,TH.body,S.verse,maxW,align)}
  function dateIt(c,align){var d=dateLine();return d?monoIt(c,d,c.z.mono,TH.acc,align||'left',true):null}
  function stack(c,items,bottom,X,W){items=items.filter(Boolean);var t=items.reduce(function(a,b){return a+b.h},0),y=bottom-t;items.forEach(function(it){it.draw(y,X,W);y+=it.h});return bottom-t}
  function stackDown(c,items,top,X,W){var y=top;items.filter(Boolean).forEach(function(it){it.draw(y,X,W);y+=it.h});return y}
  function bottomOf(c){var b=c.sf.b;if(c.g.bars==='abajo'&&c.fmt!=='historia')b=Math.max(b,c.z.bars+14);return c.uh-b}

  /* ---------- Diseños ----------
     g = gráficos por defecto: bars (abajo/arriba/no), sym (símbolo), logo, ref (referencia arriba), sombra.
     fields = textos que usa (para mostrar solo esos en el panel). */
  var PRESETS={
    clasico:{name:'Clásico',desc:'Título, versículo y fecha abajo',fields:['title','verse','ref','date','place'],g:{bars:'abajo',sym:true,logo:true,ref:true,sombra:.9},
      draw:function(c){shadeT(c,c.sf.t+90,.8*c.sh);shadeB(c,c.uh*.55,.97*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r;stack(c,[titleIt(c,c.z.title,c.g.sym,W,'left'),gap(14),verseIt(c,Math.min(W,460),'left'),gap(12),dateIt(c)],bottomOf(c),c.sf.l,W)}},
    titulo:{name:'Título arriba',desc:'El nombre arriba, el versículo abajo',fields:['title','verse','ref','date','place'],g:{bars:'arriba',sym:true,logo:true,ref:true,sombra:.85},
      draw:function(c){shadeT(c,c.sf.t+(c.fmt==='slide'?170:230),.92*c.sh);shadeB(c,c.uh*.34,.9*c.sh);bars(c);var y=topRow(c);
        var W=c.u-c.sf.l-c.sf.r;stackDown(c,[gap(c.fmt==='historia'?30:22),titleIt(c,c.z.title*1.05,c.g.sym,W,'left')],y,c.sf.l,W);
        stack(c,[verseIt(c,Math.min(W,460),'left'),gap(12),dateIt(c)],bottomOf(c),c.sf.l,W)}},
    versiculo:{name:'Versículo',desc:'La Palabra en grande, sin título',fields:['verse','ref','title'],g:{bars:'abajo',sym:true,logo:true,ref:false,sombra:.95},
      draw:function(c){shadeT(c,c.sf.t+90,.75*c.sh);shadeB(c,c.uh*.66,.98*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r,px=c.z.big*.92;stack(c,[tagIt(c,'','left'),gap(16),linesIt(c,'500 PX '+TH.bodyF,px,px*1.22,TH.fg,S.verse,Math.min(W,c.fmt==='slide'?640:W),'left'),gap(14),monoIt(c,S.ref,c.z.mono+1,TH.acc,'left',true)],bottomOf(c),c.sf.l,W)}},
    frase:{name:'Solo frase',desc:'Una frase sentimental, sin datos',fields:['frase','title'],g:{bars:'abajo',sym:true,logo:true,ref:false,sombra:.9},
      draw:function(c){shadeT(c,c.sf.t+90,.7*c.sh);shadeB(c,c.uh*.58,.97*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r,px=c.z.big*1.12;stack(c,[{h:4,draw:function(top,X){c.x.fillStyle=TH.acc;c.x.fillRect(X*c.s,top*c.s,44*c.s,4*c.s)}},gap(18),richIt(c,700,px,px*1.16,fraseOf(c.p),Math.min(W,c.fmt==='slide'?600:W),'left'),gap(20),tagIt(c,'','left')],bottomOf(c),c.sf.l,W)}},
    testimonio:{name:'Testimonio',desc:'Cita con el nombre de quien la dijo',fields:['frase','nombre','title'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.95},
      draw:function(c){shadeT(c,c.sf.t+90,.7*c.sh);shadeB(c,c.uh*.62,.98*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r,px=c.z.big*.92,q=c.z.big*2.6;
        stack(c,[{h:q*.42,draw:function(top,X){c.x.font=F(TH.disp,q*c.s);c.x.fillStyle=TH.acc;c.x.textAlign='left';c.x.fillText('“',(X-q*.04)*c.s,(top+q*.72)*c.s)}},gap(10),
          richIt(c,500,px,px*1.24,fraseOf(c.p),Math.min(W,c.fmt==='slide'?620:W),'left'),gap(16),monoIt(c,'— '+nombreOf(c.p).toUpperCase(),c.z.mono,TH.acc,'left'),gap(22),tagIt(c,'','left')],bottomOf(c),c.sf.l,W)}},
    evento:{name:'Evento',desc:'Fecha en grande para invitar',fields:['title','date','place'],g:{bars:'abajo',sym:true,logo:true,ref:true,sombra:.92},
      draw:function(c){shadeT(c,c.sf.t+90,.8*c.sh);shadeB(c,c.uh*.55,.97*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r,x=c.x,big=c.z.big*1.7,d=(S.date||'').toUpperCase(),fp=big;
        x.font=F(TH.disp,fp*c.s);while(x.measureText(d).width>W*c.s&&fp>14){fp--;x.font=F(TH.disp,fp*c.s)}
        stack(c,[titleIt(c,c.z.title*.62,c.g.sym,W,'left'),gap(16),d?{h:fp*.76,draw:function(top,X){x.font=F(TH.disp,fp*c.s);x.fillStyle=TH.acc;x.textAlign='left';x.fillText(d,X*c.s,(top+fp*.74)*c.s)}}:null,gap(14),monoIt(c,(S.place||'').toUpperCase(),c.z.mono+2,TH.fg,'left',true)],bottomOf(c),c.sf.l,W)}},
    centro:{name:'Centrado',desc:'Símbolo y título al centro',fields:['title','ref'],g:{bars:'abajo',sym:true,logo:true,ref:false,sombra:.6},
      draw:function(c){veil(c,.38*c.sh);shadeT(c,c.sf.t+90,.7*c.sh);shadeB(c,c.uh*.4,.8*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r,items=[c.g.sym?symIt(c,c.fmt==='slide'?84:96):null,gap(c.g.sym?22:0),titleIt(c,c.z.title*1.05,false,W,'center'),gap(14),monoIt(c,S.ref,c.z.mono+1,TH.acc,'center')];
        var hh=items.filter(Boolean).reduce(function(a,b){return a+b.h},0),mid=c.fmt==='historia'?c.uh*.56:c.uh*.54;stack(c,items,mid+hh/2,c.sf.l,W)}},
    limpia:{name:'Foto limpia',desc:'Casi solo la foto, marca discreta',fields:['title','ref'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.55},
      draw:function(c){shadeT(c,c.sf.t+80,.6*c.sh);shadeB(c,c.uh*.22,.85*c.sh);bars(c);topRow(c);
        var W=c.u-c.sf.l-c.sf.r;stack(c,[tagIt(c,S.ref,'left')],bottomOf(c),c.sf.l,W)}},
    marco:{name:'Marco',desc:'Foto enmarcada, texto debajo',fields:['title','verse','ref','date','place'],g:{bars:'no',sym:true,logo:true,ref:true,sombra:0},
      area:function(f){return f==='historia'?[36,176,468,396]:f==='post'?[32,74,476,372]:[44,78,540,400]},
      draw:function(c){var a=c.area,x=c.x,s=c.s;x.strokeStyle=TH.line;x.lineWidth=Math.max(1,1.2*s);x.strokeRect(a[0]*s+.5,a[1]*s+.5,a[2]*s-1,a[3]*s-1);
        x.fillStyle=TH.acc;x.fillRect((a[0]-4)*s,(a[1]-4)*s,9*s,9*s);bars(c);topRow(c);
        if(c.fmt==='slide'){var X=a[0]+a[2]+40,W=c.u-c.sf.r-X;stack(c,[titleIt(c,c.z.title*.8,c.g.sym,W,'left'),gap(16),verseIt(c,W,'left'),gap(14),dateIt(c)],a[1]+a[3],X,W)}
        else{var W2=c.u-c.sf.l-c.sf.r;stackDown(c,[gap(c.fmt==='historia'?30:22),titleIt(c,c.z.title,c.g.sym,W2,'left'),gap(14),verseIt(c,W2,'left'),gap(12),dateIt(c)],a[1]+a[3],c.sf.l,W2)}}}
  };
  var ORDER=['clasico','titulo','versiculo','frase','testimonio','evento','centro','limpia','marco'];

  function areaFor(p,f){var P=PRESETS[presetOf(p)];return P.area?P.area(f):[0,0,FMT[f].u,FMT[f].H/FMT[f].W*FMT[f].u]}
  function photoCanvas(p,area,f,scale,raw){
    var aw=Math.round(area[2]*f.W/f.u*scale),ah=Math.round(area[3]*f.W/f.u*scale),L=look(),dest=L.destello,st=sty(),g=STY[st].grade;
    var o={look:L,fx:p.fx,fy:p.fy,zoom:p.zoom||1,aspect:aw/ah,destello:dest,maxSide:Math.max(aw,ah),raw:!!raw||g!=='pm'};
    if(raw)return PM.bake(p.src,o);
    var k=[st,p.src.length,p.src.slice(-40),p.fx,p.fy,p.zoom||1,aw,ah,dest,JSON.stringify(L),PM.lutName()].join('|');
    if(bakeCache[k])return Promise.resolve(bakeCache[k]);
    var job=PM.bake(p.src,o);
    if(g==='rs')job=job.then(function(cv){return RS.bake(cv.toDataURL('image/jpeg',.92),{look:RS.lookOf({}),fx:.5,fy:.42,aspect:0,maxSide:Math.max(aw,ah)})})
      .then(function(u){return new Promise(function(res){var im=new Image();im.onload=function(){var c2=document.createElement('canvas');c2.width=aw;c2.height=ah;c2.getContext('2d').drawImage(im,0,0,aw,ah);res(c2)};im.src=u})});
    return job.then(function(cv){bakeCache={};bakeCache[k]=cv;return cv});
  }
  var FONTQ=['700 40px "Chakra Petch"','600 16px "Chakra Petch"','800 40px Archivo','400 16px Archivo','500 16px Archivo','700 16px Archivo','italic 400 40px "Instrument Serif"','900 40px Unbounded','400 16px "Space Grotesk"','500 16px "Space Grotesk"','700 16px "Space Grotesk"','500 12px "JetBrains Mono"'];
  function render(scale,p,raw){
    p=p||item();
    var f=FMT[S.fmt],W=Math.round(f.W*scale),H=Math.round(f.H*scale),s=W/f.u,cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d');
    TH=STY[sty()];x.fillStyle=TH.bg;x.fillRect(0,0,W,H);
    var area=areaFor(p,S.fmt);
    return Promise.all([p.src?photoCanvas(p,area,f,scale,raw):Promise.resolve(null),logoImg(),document.fonts?Promise.all(FONTQ.map(function(q){return document.fonts.load(q)})):null]).then(function(r){
      if(r[0]){x.imageSmoothingQuality='high';x.drawImage(r[0],area[0]*s,area[1]*s,area[2]*s,area[3]*s)}
      var g=gfx(p),c={x:x,s:s,fmt:S.fmt,u:f.u,uh:f.H/f.W*f.u,Wpx:W,Hpx:H,sf:Object.assign({},SAFE[S.fmt]),z:sized(SZ[S.fmt]),ke:kOf().e,g:g,sh:g.sombra==null?1:g.sombra,lg:r[1],p:p,area:area};
      if(g.bars==='arriba'&&S.fmt!=='historia')c.sf.t=Math.max(c.sf.t,c.z.bars*.5);
      x.textBaseline='alphabetic';PRESETS[presetOf(p)].draw(c);
      return cv;
    });
  }
  function later(ms){clearTimeout(renderT);renderT=setTimeout(preview,ms==null?160:ms)}
  var fastBusy=false,fastAgain=false;
  function fastPreview(){
    if(fastBusy){fastAgain=true;return}fastBusy=true;
    var f=FMT[S.fmt],scale=Math.min(1,(S.fmt==='slide'?960:540)/f.W);
    render(scale,null,true).then(function(cv){el.cv.getContext('2d').drawImage(cv,0,0,el.cv.width,el.cv.height)}).catch(function(){}).then(function(){fastBusy=false;if(fastAgain){fastAgain=false;fastPreview()}});
  }
  function preview(){
    if(busy){later(120);return}busy=true;el.state.textContent=photos.length?'Aplicando Cine Verde y Destello…':'';
    var f=FMT[S.fmt],scale=Math.min(1,(S.fmt==='slide'?960:540)/f.W);
    render(scale).then(function(cv){el.cv.width=cv.width;el.cv.height=cv.height;el.cv.getContext('2d').drawImage(cv,0,0);el.state.textContent=''})
      .catch(function(){el.state.textContent='No se pudo procesar la foto.'}).then(function(){busy=false});
  }
  function download(i){
    var p=photos[i==null?cur:i]||item();
    return render(1,p).then(function(cv){return new Promise(function(res){cv.toBlob(function(b){
      var a=document.createElement('a'),n=((S.title||'Taber').replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ0-9 ]/g,'').trim()||'Taber')+' '+FMT[S.fmt].name.replace(/[^A-Za-z0-9 ]/g,'')+' '+PRESETS[presetOf(p)].name.replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ0-9 ]/g,'')+' '+((i==null?cur:i)+1)+'.png';
      a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);res()},'image/png')})});
  }

  /* ---------- interfaz ---------- */
  function field(k,label,multi,help){
    var e=multi?h('textarea',{class:'u-ta',rows:multi,id:'rd-'+k}):h('input',{class:'u-in',type:'text',id:'rd-'+k});e.value=S[k]||'';
    e.addEventListener('input',function(){S[k]=e.value;save();later()});
    return h('div',{class:'u-field'},h('label',{for:'rd-'+k},label),e,help?h('p',{class:'u-help'},help):null);
  }
  /* Frase y nombre van con cada foto (cada foto puede decir algo distinto) */
  function photoField(k,label,multi,help){
    var p=item(),e=multi?h('textarea',{class:'u-ta',rows:multi,id:'rd-'+k}):h('input',{class:'u-in',type:'text',id:'rd-'+k});e.value=k==='frase'?fraseOf(p):nombreOf(p);
    e.addEventListener('input',function(){item()[k]=e.value;S[k]=e.value;save();later()});
    return h('div',{class:'u-field'},h('label',{for:'rd-'+k},label),e,help?h('p',{class:'u-help'},help):null);
  }
  function slider(key,label,max,help){
    var L=look(),out=h('output',{},Math.round(L[key]*100)+'%');
    var inp=h('input',{type:'range',class:'u-rng',id:'rd-'+key,min:0,max:max||1,step:.01,value:L[key],oninput:function(e){S.pmLook=S.pmLook||{};S.pmLook[key]=+e.target.value;out.textContent=Math.round(e.target.value*100)+'%';save();later(260)}});
    return h('div',{class:'u-field'},h('label',{for:'rd-'+key},label,out),inp,help?h('p',{class:'u-help'},help):null);
  }
  function setG(k,v){var p=item();p.o=p.o||{};p.o[k]=v;later(0)}
  function presetSec(){
    var p=item(),now=presetOf(p);
    var grid=h('div',{class:'rd-presets',role:'radiogroup','aria-label':'Diseño'},ORDER.map(function(k){var P=PRESETS[k];
      return h('button',{type:'button',role:'radio',class:'rd-pre','aria-checked':k===now?'true':'false',onclick:function(){var it=item();it.preset=k;it.o={};S.preset=k;save();drawSide();if(photos.length)drawPhotos();later(0)}},
        h('i',{class:'rd-ico rd-ico-'+k,'aria-hidden':'true'}),h('b',{},P.name),h('span',{},P.desc))}));
    return [h('h2',{class:'u-h'},photos.length>1?'Diseño de esta foto':'Diseño'),grid,
      photos.length>1?h('button',{class:'u-btn sm',type:'button',onclick:function(){var it=item();photos.forEach(function(q){q.preset=it.preset;q.o=Object.assign({},it.o||{})});API.toast('Listo: '+photos.length+' fotos con el diseño «'+PRESETS[presetOf(it)].name+'»');drawPhotos()}},'Usar este diseño en todas las fotos'):null];
  }
  function gfxSec(){
    var g=gfx(item());
    var barsSel=h('select',{class:'u-sel',id:'rd-bars',onchange:function(e){setG('bars',e.target.value)}},h('option',{value:'abajo'},'Abajo'),h('option',{value:'arriba'},'Arriba'),h('option',{value:'no'},'Sin gráfico'));barsSel.value=g.bars;
    function chk(k,label){return h('label',{class:'u-chk',for:'rd-g-'+k},h('input',{type:'checkbox',id:'rd-g-'+k,checked:!!g[k],onchange:function(e){setG(k,e.target.checked)}}),label)}
    var out=h('output',{},Math.round((g.sombra||0)*100)+'%');
    return [h('h2',{class:'u-h'},'Gráficos de la marca'),
      h('div',{class:'u-field'},h('label',{for:'rd-bars'},sty()==='permanecemos'?'Franjas verdes':sty()==='vidrio'?'Brillo y destellos':'Luz y prisma'),barsSel),
      chk('sym',sty()==='permanecemos'?'Símbolo de Permanecemos':sty()==='vidrio'?'Rombo junto al título':'Destello junto al título'),chk('logo','Logo de la iglesia'),chk('ref','Referencia arriba a la derecha'),
      h('div',{class:'u-field'},h('label',{for:'rd-sombra'},'Sombra para leer el texto',out),h('input',{type:'range',class:'u-rng',id:'rd-sombra',min:0,max:1,step:.01,value:g.sombra||0,oninput:function(e){out.textContent=Math.round(e.target.value*100)+'%';setG('sombra',+e.target.value)}})),
      h('p',{class:'u-help'},photos.length>1?'Esto cambia solo en la foto que estás viendo.':'Cada diseño trae sus propios valores; aquí los ajustas.')];
  }
  function textSec(){
    var F=PRESETS[presetOf(item())].fields,out=[h('h2',{class:'u-h'},'Texto')];
    F.forEach(function(k){
      if(k==='title')out.push(field('title','Título'));
      else if(k==='verse')out.push(field('verse','Versículo',3));
      else if(k==='ref')out.push(field('ref','Referencia'));
      else if(k==='date')out.push(field('date','Fecha'));
      else if(k==='place')out.push(field('place','Lugar'));
      else if(k==='frase')out.push(photoField('frase','Frase de esta foto',3,'Pon *asteriscos* para resaltar en amarillo.'));
      else if(k==='nombre')out.push(photoField('nombre','Quién lo dijo'));
    });
    return out;
  }
  function lutBox(){
    var name=PM.lutName(),inp=h('input',{type:'file',accept:'.cube',hidden:true,onchange:function(e){var f=e.target.files[0];if(!f)return;f.text().then(function(t){try{PM.setLut(f.name.replace(/\.cube$/i,''),t);bakeCache={};API.toast('LUT cargado: '+f.name);drawSide();later(0)}catch(er){API.toast('Ese archivo no parece un LUT .cube válido.')}})}});
    return h('div',{class:'u-field'},h('span',{class:'u-lab'},'LUT de cine'),
      h('p',{class:'u-help'},name?('Cargado: '+name+'. Se guarda en esta computadora.'):'Carga una vez el archivo «Colorify Cinematic Standard LUT.cube». Sin LUT se aplica solo el toque verde.'),
      inp,h('div',{class:'u-row'},h('button',{class:'u-btn sm',type:'button',onclick:function(){inp.click()}},name?'Cambiar LUT':'Cargar LUT (.cube)'),
        name?h('button',{class:'u-btn sm',type:'button',onclick:function(){PM.clearLut();bakeCache={};drawSide();later(0)}},'Quitar'):null));
  }
  function drawPhotos(){
    el.thumbs.innerHTML='';
    if(!photos.length){el.thumbs.appendChild(h('p',{class:'ts-empty'},'Todavía no hay fotos. Elige una o varias.'));return}
    photos.forEach(function(p,i){
      el.thumbs.appendChild(h('div',{class:'rd-th'+(i===cur?' on':'')},
        h('button',{type:'button',class:'rd-thb','aria-label':'Usar foto '+(i+1)+' ('+PRESETS[presetOf(p)].name+')','aria-pressed':i===cur?'true':'false',onclick:function(){cur=i;drawPhotos();drawFocus();drawSide();drawZoom();later(0)}},h('img',{src:p.src,alt:''}),h('span',{class:'rd-tag'},PRESETS[presetOf(p)].name)),
        h('button',{type:'button',class:'rd-x','aria-label':'Quitar foto '+(i+1),onclick:function(){photos.splice(i,1);if(cur>=photos.length)cur=photos.length-1;drawPhotos();drawFocus();drawSide();later(0)}},'✕')));
    });
  }
  function drawFocus(){
    el.focus.innerHTML='';var p=photos[cur];if(!p)return;
    var box=h('div',{class:'u-focus',role:'button',tabindex:0,'aria-label':'Toca la persona principal para encuadrar'},h('img',{src:p.src,alt:''}),h('i',{class:'u-dot'}));
    var dot=box.querySelector('.u-dot');function place(){dot.style.left=(p.fx*100)+'%';dot.style.top=(p.fy*100)+'%'}place();
    box.addEventListener('click',function(e){var r=box.getBoundingClientRect();p.fx=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));p.fy=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));place();later(0)});
    el.focus.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Encuadre'),box,h('p',{class:'u-help'},'También puedes arrastrar la foto en la vista previa y usar + y − para el zoom.')));
  }
  /* Encuadre directo en la vista previa: arrastrar mueve la foto; rueda, pellizco o botones hacen zoom */
  function cropFrac(p){var f=FMT[S.fmt],a=areaFor(p,S.fmt),asp=a[2]/a[3],ia=(p.iw||16)/(p.ih||9),z=p.zoom||1;
    return ia>asp?[asp/ia/z,1/z]:[1/z,ia/asp/z]}
  function setZoom(z,full){var p=photos[cur];if(!p)return;p.zoom=Math.max(.5,Math.min(3,Math.round(z*100)/100));drawZoom();fastPreview();if(full)later(350)}
  function drawZoom(){var p=photos[cur];if(el.zv)el.zv.textContent=p?Math.round((p.zoom||1)*100)+'%':'—'}
  function bindDrag(){
    var pts={},start=null,pinch=null;
    function ptsArr(){return Object.keys(pts).map(function(k){return pts[k]})}
    el.cv.addEventListener('pointerdown',function(e){var p=photos[cur];if(!p)return;el.cv.setPointerCapture(e.pointerId);pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var a=ptsArr();if(a.length===1)start={x:e.clientX,y:e.clientY,fx:p.fx,fy:p.fy};else if(a.length===2){pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),z:p.zoom||1};start=null}
      el.cv.classList.add('grab')});
    el.cv.addEventListener('pointermove',function(e){var p=photos[cur];if(!p||!pts[e.pointerId])return;pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var a=ptsArr();
      if(pinch&&a.length===2){setZoom(pinch.z*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/pinch.d);return}
      if(!start)return;var r=el.cv.getBoundingClientRect(),ar=areaFor(p,S.fmt),u=FMT[S.fmt].u,cf=cropFrac(p);
      var aw=r.width*ar[2]/u,ah=r.height*ar[3]/(FMT[S.fmt].H/FMT[S.fmt].W*u);
      p.fx=Math.min(1,Math.max(0,start.fx-(e.clientX-start.x)/aw*cf[0]));p.fy=Math.min(1,Math.max(0,start.fy-(e.clientY-start.y)/ah*cf[1]));fastPreview()});
    function up(e){delete pts[e.pointerId];if(!ptsArr().length){start=null;pinch=null;el.cv.classList.remove('grab');later(0);drawFocus()}}
    el.cv.addEventListener('pointerup',up);el.cv.addEventListener('pointercancel',up);
    el.cv.addEventListener('wheel',function(e){var p=photos[cur];if(!p)return;e.preventDefault();setZoom((p.zoom||1)*(e.deltaY<0?1.08:1/1.08),true)},{passive:false});
  }
  function drawFmt(){
    [].forEach.call(el.fmt.children,function(b){b.setAttribute('aria-selected',b.getAttribute('data-f')===S.fmt?'true':'false')});
    el.size.textContent=FMT[S.fmt].size+(sty()==='permanecemos'&&look().destello?' · con Destello':'');
  }
  function sizeSec(){
    var k=kOf();
    function sl(key,label){
      var out=h('output',{},Math.round(k[key]*100)+'%');
      return h('div',{class:'u-field'},h('label',{for:'rd-k-'+key},label,' ',out),h('input',{type:'range',class:'u-rng',id:'rd-k-'+key,min:.6,max:2,step:.05,value:k[key],
        oninput:function(e){S.k=Object.assign({},kOf());S.k[key]=+e.target.value;out.textContent=Math.round(e.target.value*100)+'%';save();later(160)}}));
    }
    return [h('h2',{class:'u-h'},'Tamaño'),sl('t','Títulos y texto grande'),sl('b','Texto (versículo)'),sl('s','Texto pequeño (fecha, lugar, referencia)'),sl('e','Logo y gráficos'),
      h('p',{class:'u-help'},'Vale para todas las fotos. Piensa en cómo se ve en el celular: si dudas, más grande.'),
      h('button',{class:'u-btn sm',type:'button',onclick:function(){S.k=null;save();drawSide();later(0)}},'Tamaños recomendados')];
  }
  function drawSide(){
    var b=el.side,keep=b.scrollTop;b.innerHTML='';
    b.appendChild(h('h2',{class:'u-h'},'Lenguaje de diseño'));
    b.appendChild(h('div',{class:'rd-styles',role:'radiogroup','aria-label':'Lenguaje de diseño'},Object.keys(STY).map(function(k){var T=STY[k];
      return h('button',{type:'button',role:'radio',class:'rd-sty','aria-checked':k===sty()?'true':'false',onclick:function(){S.style=k;save();bakeCache={};drawSide();drawFmt();later(0);if(window.TS_syncTheme)TS_syncTheme(k,'redes')}},
        h('span',{class:'rd-sw','aria-hidden':'true'},T.sw.map(function(c){return h('i',{style:'background:'+c})})),h('b',{},T.name),h('span',{},T.desc))})));
    [presetSec(),gfxSec(),textSec(),sizeSec()].forEach(function(list){list.forEach(function(n){if(n)b.appendChild(n)})});
    if(sty()!=='permanecemos'){
      b.appendChild(h('h2',{class:'u-h'},'Fotos'));
      b.appendChild(h('p',{class:'u-help'},sty()==='resplandor'?'Las fotos llevan el efecto Resplandor (azul de concierto, luz cálida y prismas) igual que en las diapositivas. Tarda un poco más.':'En Vidrio estelar las fotos van sin filtro, como en las diapositivas. La sombra y el brillo naranja hacen el resto.'));
      b.scrollTop=keep;return;
    }
    b.appendChild(h('h2',{class:'u-h'},'Cine Verde'));
    b.appendChild(lutBox());
    b.appendChild(slider('lut','LUT',1,'60 % es el valor del manual.'));
    b.appendChild(slider('verde','Toque verde',1,'35 % es el valor del manual. Si una cara se ve verde o gris, bájalo.'));
    b.appendChild(h('h2',{class:'u-h'},'Destello'));
    b.appendChild(h('label',{class:'u-chk',for:'rd-dest'},h('input',{type:'checkbox',id:'rd-dest',checked:look().destello,onchange:function(e){S.pmLook=S.pmLook||{};S.pmLook.destello=e.target.checked;save();drawFmt();later(0)}}),'Aplicar Destello'));
    b.appendChild(slider('bloom','Bloom'));
    b.appendChild(slider('estela','Estela'));
    b.appendChild(slider('prisma','Prisma'));
    b.appendChild(slider('ca','Aberración cromática'));
    b.appendChild(slider('grano','Grano'));
    b.appendChild(h('button',{class:'u-btn sm',type:'button',onclick:function(){S.pmLook={};save();drawSide();drawFmt();later(0)}},'Volver a los valores del manual'));
    b.scrollTop=keep;
  }
  function build(){
    var wrap=h('section',{class:'rd-studio',id:'rdStudio',hidden:true,'aria-label':'Redes'});
    var file=h('input',{type:'file',accept:'image/*',multiple:true,hidden:true,onchange:function(e){addFiles(e.target.files);e.target.value=''}});
    el.fmt=h('div',{class:'ts-seg rd-fmt',role:'tablist','aria-label':'Formato'},Object.keys(FMT).map(function(k){return h('button',{type:'button',role:'tab','data-f':k,onclick:function(){S.fmt=k;save();drawFmt();later(0)}},FMT[k].name)}));
    el.size=h('p',{class:'u-help'});
    el.thumbs=h('div',{class:'rd-thumbs'});el.focus=h('div',{});
    var left=h('aside',{class:'u-box rd-left'},
      h('h2',{class:'u-h'},'Formato'),el.fmt,el.size,
      h('h2',{class:'u-h'},'Fotos'),file,h('button',{class:'u-btn pri',type:'button',onclick:function(){file.click()}},'+ Elegir fotos'),
      h('p',{class:'u-help'},'Se reducen solas y solo viven mientras la app está abierta. Cada foto guarda su propio diseño.'),el.thumbs,el.focus);
    el.cv=h('canvas',{class:'rd-cv','aria-label':'Vista previa: arrastra para mover la foto'});
    el.zv=h('output',{class:'rd-zv'},'—');el.state=h('div',{class:'u-status',role:'status','aria-live':'polite'});
    var mid=h('main',{class:'rd-mid'},h('div',{class:'rd-frame'},el.cv),
      h('div',{class:'rd-tools'},h('span',{class:'rd-hint'},'Arrastra la foto para moverla'),
        h('div',{class:'rd-zoom'},h('button',{class:'u-btn sm',type:'button','aria-label':'Alejar',onclick:function(){var p=photos[cur];if(p)setZoom((p.zoom||1)/1.15,true)}},'−'),el.zv,
          h('button',{class:'u-btn sm',type:'button','aria-label':'Acercar',onclick:function(){var p=photos[cur];if(p)setZoom((p.zoom||1)*1.15,true)}},'+'),
          h('button',{class:'u-btn sm',type:'button',onclick:function(){var p=photos[cur];if(!p)return;p.zoom=1;p.fx=.5;p.fy=.42;drawZoom();drawFocus();later(0)}},'Centrar'))),
      el.state,
      h('div',{class:'rd-row'},
        h('button',{class:'u-btn pri',type:'button',onclick:function(){if(!photos.length){API.toast('Primero elige una foto.');return}API.toast('Preparando la imagen en alta…');download().then(function(){API.toast('Listo: imagen descargada')})}},'Descargar PNG'),
        h('button',{class:'u-btn',type:'button',onclick:function(){if(photos.length<2){API.toast('Esto es para cuando eliges varias fotos.');return}API.toast('Preparando '+photos.length+' imágenes…');photos.reduce(function(pr,_,i){return pr.then(function(){return download(i)})},Promise.resolve()).then(function(){API.toast('Listo: '+photos.length+' imágenes descargadas')})}},'Descargar todas')));
    el.side=h('aside',{class:'u-box rd-side'});
    wrap.appendChild(left);wrap.appendChild(mid);wrap.appendChild(el.side);
    document.querySelector('.u-app').appendChild(wrap);
    drawFmt();drawPhotos();drawSide();bindDrag();drawZoom();
  }
  function show(on){if(!el.cv)build();document.getElementById('rdStudio').hidden=!on;if(on)later(0)}
  function setStyle(k){if(!STY[k]||S.style===k)return;S.style=k;save();bakeCache={};if(el.side){drawSide();drawFmt();later(0)}}
  return {show:show,setStyle:setStyle,FMT:FMT,PRESETS:PRESETS,_test:{render:render,setPreset:function(k){item().preset=k;item().o={};drawSide();if(photos.length)drawPhotos();later(0)},fmt:function(f){S.fmt=f;drawFmt();later(0)},photo:function(i,o){Object.assign(photos[i],o);cur=i;drawPhotos();drawFocus();drawSide();drawZoom();later(0)}}};
})();
