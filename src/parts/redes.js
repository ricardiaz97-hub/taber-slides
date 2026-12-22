/* ===== Taber Redes: historias, posts y portadas 16:9 con la marca Permanecemos =====
   Las fotos solo viven en memoria mientras la app está abierta (como en Pegar de WhatsApp).
   El texto y los ajustes sí se guardan en este navegador.
   Cada foto tiene su propio diseño (preset) y decide qué gráficos de la marca lleva. */
var RD=(function(){
  var API=window.TS_API,h=API.h,LSK='taber-redes';
  var FMT={
    historia:{name:'Historia',size:'1080×1920',W:1080,H:1920,u:540},
    post:{name:'Post',size:'1080×1350 (4:5)',W:1080,H:1350,u:540},
    cuadrado:{name:'1:1',size:'1080×1080 (cuadrado)',W:1080,H:1080,u:540},
    slide:{name:'16:9',size:'1920×1080',W:1920,H:1080,u:960}
  };
  /* Zona segura (en unidades de 540 o 960 de ancho). En historias deja libres los botones de Instagram arriba y abajo. */
  var SAFE={historia:{l:36,r:36,t:136,b:210},post:{l:32,r:32,t:28,b:30},cuadrado:{l:30,r:30,t:26,b:28},slide:{l:44,r:44,t:32,b:34}};
  var SZ={historia:{title:35,verse:16,mono:12,big:27,logo:30,bars:180},post:{title:36,verse:14,mono:11,big:25,logo:28,bars:38},cuadrado:{title:34,verse:13,mono:11,big:24,logo:26,bars:34},slide:{title:36,verse:15,mono:11,big:30,logo:28,bars:28}};
  var DEF={fmt:'historia',title:'PERMANECEMOS',verse:'«Él mismo os perfeccione, afirme, fortalezca y establezca.»',ref:'1 PEDRO 5 : 10',date:'[ FECHA ]',place:'[ LUGAR ]',
    frase:'Aquí aprendimos que *no estamos solos*.',nombre:'Nombre · Jóvenes Taber',sub:'CULTO DE JÓVENES',linea:'ALABANZA Y ADORACIÓN',orador:'Pastor invitado',hora:'7:00 PM',web:'[ @REDES ]',orador2:'Segundo invitado',rol1:'Predica',rol2:'Música',firma:'Permanecemos',num:'26',numsub:'Aniversario',anio:'2027',
    agenda:'Mié 16 | Primer día | 6:00 p.m.\nVie 18 | Media vigilia | 6:00 p.m.\nSáb 19 | Villa navideña |\nDom 20 | Desayuno congregacional | 9:00 a.m.',preset:'clasico',pmLook:{}};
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
    var base=item(),n0=photos.length;
    list.reduce(function(p,f){return p.then(function(){return shrink(f,2200).then(function(r){if(r)photos.push({src:r.u,iw:r.w,ih:r.h,zoom:1,fx:.5,fy:.42,name:f.name,preset:presetOf(base),o:Object.assign({},base.o||{})})})})},Promise.resolve())
      .then(function(){if(cur<0)cur=0;if(pendingHole&&photos[n0]){var a=pendingHole;pendingHole=null;assignHole(a.i,a.j,n0)}drawPhotos();drawFocus();drawSide();drawZoom();later(0)});
  }

  /* ---------- piezas de dibujo ---------- */
  /* Lenguajes de diseño: mismos diseños, distinta piel */
  var STY={
    permanecemos:{name:'Permanecemos',desc:'Negro verdoso y amarillo',bg:'#030B07',sh:'3,11,7',fg:'#F4F8EE',fg2:'#DDE8DA',body:'#EEF6EC',acc:'#FFD60A',line:'rgba(94,220,148,.55)',
      disp:'900 PX Unbounded',dispLs:-.02,upper:true,serif:null,bodyF:'"Space Grotesk"',monoF:'500 PX "JetBrains Mono"',monoLs:.14,monoUp:false,symK:1.37,grade:'pm',sw:['#030B07','#0E9A52','#FFD60A'],
      /* manual de marca: sin cursivas (acento = Astilla en Unbounded), un solo amarillo por pieza, nunca de fondo; único degradado = haz de luz verde;
         esquinas rectas, nada girado, logo Taber arriba a la izquierda. strict activa esas reglas en los diseños de póster y el carrusel. */
      accF:'900 PX Unbounded',glow:'14,154,82',grad:['3,11,7','14,154,82','94,220,148','8,70,40'],paper:'#F4F8EE',ink:'#030B07',inkRGB:'3,11,7',paperAcc:'#0E9A52',
      hi:'#0E9A52',onHi:'#F4F8EE',lab:'#5EDC94',strict:true},
    vidrio:{name:'Vidrio estelar',desc:'Vidrio sci-fi naranja y negro',bg:'#080606',sh:'8,6,6',fg:'#F5EEE6',fg2:'#E8DCCF',body:'#EFE6DC',acc:'#FF7A1A',acc2:'#FFB27A',line:'rgba(255,122,26,.55)',
      disp:'700 PX "Chakra Petch"',dispLs:.01,upper:true,serif:null,bodyF:'Archivo',monoF:'600 PX "Chakra Petch"',monoLs:.22,monoUp:true,symK:.7,grade:'none',sw:['#080606','#FF7A1A','#FFB27A'],
      accF:'italic 700 PX "Chakra Petch"',glow:'255,122,26',grad:['8,6,6','255,122,26','255,190,120','90,24,6'],paper:'#F2E9DE',ink:'#140C07',inkRGB:'20,12,7',paperAcc:'#D9560A',hi:'#FF7A1A',onHi:'#080606',lab:'#FF7A1A'},
    resplandor:{name:'Resplandor',desc:'Azul de concierto y luz cálida',bg:'#050a22',sh:'5,10,34',fg:'#F7F1E8',fg2:'#D6DDF2',body:'#EEF0F8',acc:'#FFD9A6',line:'rgba(190,210,255,.45)',
      disp:'800 PX Archivo',dispLs:-.035,upper:false,serif:'italic 400 PX "Instrument Serif"',bodyF:'Archivo',monoF:'600 PX Archivo',monoLs:.2,monoUp:true,symK:.7,grade:'rs',sw:['#050a22','#3E6BFF','#FFD9A6'],
      accF:'italic 400 PX "Instrument Serif"',glow:'255,196,140',grad:['5,10,34','62,107,255','255,178,122','255,127,176'],paper:'#F4EFE7',ink:'#0B1238',inkRGB:'11,18,56',paperAcc:'#3150D8',hi:'#FFD9A6',onHi:'#050a22',lab:'#FFD9A6'},
    /* Firmes en Jesús (50 años, 2027): Azul Taber #1866B0, blanco y gris #DDDDDD (manual de Taber).
       Montserrat de punta a punta: títulos en ExtraBold y el acento en Light (como «Montserrat / y su familia tipográfica» del manual).
       Símbolo = logo de los 50 años; nada girado; tarjetas con la esquina grande redondeada del manual. */
    firmes:{name:'Firmes en Jesús',desc:'50 años: Azul Taber, blanco y gris',bg:'#1866B0',sh:'13,59,102',fg:'#FFFFFF',fg2:'#DCE8F4',body:'#F1F6FB',acc:'#8FB5DD',line:'rgba(110,160,215,.55)',
      disp:'800 PX Montserrat',dispLs:-.025,upper:false,serif:'300 PX Montserrat',serifK:1,bodyF:'Montserrat',monoF:'600 PX Montserrat',monoLs:.2,monoUp:true,symK:1.3,grade:'none',sw:['#0D3B66','#1866B0','#FFFFFF'],
      accF:'300 PX Montserrat',glow:'24,102,176',grad:['13,59,102','24,102,176','110,160,215','24,102,176'],paper:'#FFFFFF',ink:'#0D3B66',inkRGB:'13,59,102',paperAcc:'#1866B0',
      hi:'#1866B0',onHi:'#FFFFFF',lab:'#A9C6E6',flat:true,fj:true}
  };
  /* logos de Firmes en Jesús: w = blanco, n = azul Taber oscuro, b = Azul Taber */
  var FJI={},FJP=Promise.all([['w','%%FJ_50_W%%'],['n','%%FJ_50_N%%'],['b','%%FJ_50_B%%']].map(function(q){return new Promise(function(r){var im=new Image();im.onload=im.onerror=r;im.src=q[1];FJI[q[0]]=im})}));
  /* dibuja un logo de Firmes en Jesús centrado dentro de un cuadro (px de canvas) */
  function fjDraw(x,k,X,Y,W,H){var im=FJI[k];if(!im||!im.naturalWidth)return;var r=Math.min(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*r,hh=im.naturalHeight*r;x.drawImage(im,X+(W-w)/2,Y+(H-hh)/2,w,hh)}
  var TH=STY.permanecemos;
  function sty(){return STY[S.style]?S.style:'permanecemos'}
  function F(f,px){return f.replace('PX',px+'px')}
  var SYM_A=new Path2D('M10 10H32V90H10Z M38 10H76L90 24V48L76 62H38Z M52 24V48H70L76 42V30L70 24Z M38 68H54V90H38Z'),SYM_B=new Path2D('M60 68H76L66 90H60Z');
  function symbol(x,X,Y,size){
    if(TH.fj){fjDraw(x,'w',X,Y,size,size);return}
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
    if(TH.fj)return fjBars(c,pos);
    if(TH!==STY.permanecemos)return glowArt(c,pos);
    var x=c.x,s=c.s,W=c.Wpx,bh=c.z.bars*s,gap=(c.fmt==='slide'?9:10)*s,bar=(c.fmt==='slide'?5:6)*s,cv=document.createElement('canvas');cv.width=W;cv.height=Math.max(1,Math.round(bh));
    var cx=cv.getContext('2d');cx.fillStyle='rgba(14,154,82,.55)';for(var px=gap;px<W;px+=gap+bar)cx.fillRect(px,0,bar,cv.height);
    cx.globalCompositeOperation='destination-in';cx.fillStyle=pos==='abajo'?grad(cx,0,cv.height,0,0,[[0,'#000'],[1,'rgba(0,0,0,0)']]):grad(cx,0,0,0,cv.height,[[0,'#000'],[1,'rgba(0,0,0,0)']]);cx.fillRect(0,0,W,cv.height);
    x.drawImage(cv,0,pos==='abajo'?c.Hpx-cv.height:0);
  }
  /* Firmes en Jesús: luz Azul Taber desde el borde y una trama de cruces «+» (la del 50+) que se desvanece */
  function fjBars(c,pos){
    var x=c.x,s=c.s,W=c.Wpx,H=c.Hpx,top=pos==='arriba',bh=Math.max(c.z.bars,70)*s*(c.fmt==='historia'?1.1:1.8);
    x.save();x.globalCompositeOperation='screen';var g=x.createRadialGradient(W*.5,top?0:H,0,W*.5,top?0:H,Math.max(W,bh*2));g.addColorStop(0,'rgba(24,102,176,.62)');g.addColorStop(.6,'rgba(24,102,176,.16)');g.addColorStop(1,'rgba(24,102,176,0)');x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();
    var step=(c.fmt==='slide'?20:24)*s,arm=3.4*s,lw=Math.max(1,1.3*s);x.save();x.fillStyle='#FFFFFF';
    for(var yy=0;yy<bh;yy+=step){var a=.5*(1-yy/bh);if(a<.04)break;x.globalAlpha=a;var py=top?yy+step*.6:H-yy-step*.6;
      for(var px=step*.5;px<W;px+=step){x.fillRect(px-arm,py-lw/2,arm*2,lw);x.fillRect(px-lw/2,py-arm,lw,arm*2)}}
    x.restore();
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
    if(c.g.logo&&c.lg&&c.lg.width){var w=c.lg.width*lh/c.lg.height;grp(c.x,'logo',null,function(){c.x.drawImage(c.lg,c.sf.l*c.s,t*c.s,w*c.s,lh*c.s)})}
    if(c.g.ref&&S.ref)grp(c.x,'referencia',null,function(){monoText(c,S.ref,c.u-c.sf.r,t+lh*.7,c.z.mono+1,TH.fg,'right')});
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
  function richIt(c,weight,px,lh,text,maxW,align,col,emCol){
    var x=c.x,s=c.s,words=[],on=false;
    String(text||'').split(/\s+/).filter(Boolean).forEach(function(w){var st=w.charAt(0)==='*';if(st){on=true;w=w.slice(1)}var en=/\*[.,;:!?»”"]*$/.test(w);if(en)w=w.replace(/\*([.,;:!?»”"]*)$/,'$1');words.push({t:w,y:on});if(en)on=false});
    if(!words.length)return null;
    function font(em){x.font=em&&TH.serif?F(TH.serif,px*s*(TH.serifK||1.12)):weight+' '+px*s+'px '+TH.bodyF}
    font();var sp=x.measureText(' ').width,lines=[],line=[],lw=0;
    words.forEach(function(w){font(w.y);var ww=x.measureText(w.t).width;font();if(line.length&&lw+sp+ww>maxW*s){lines.push({w:line,lw:lw});line=[];lw=0}lw+=(line.length?sp:0)+ww;line.push({t:w.t,y:w.y,ww:ww})});if(line.length)lines.push({w:line,lw:lw});
    return {h:(lines.length-1)*lh+px*1.05,draw:function(top,X,W){font();x.textAlign='left';
      lines.forEach(function(L,i){var px0=align==='center'?(X+W/2)*s-L.lw/2:align==='right'?(X+W)*s-L.lw:X*s,y=(top+px*.8+i*lh)*s;
        L.w.forEach(function(w){font(w.y);x.fillStyle=w.y?(emCol||TH.acc):(col||TH.fg);x.fillText(w.t,px0,y);font();px0+=w.ww+sp})})}};
  }
  function titleIt(c,px,sym,maxW,align,color){
    var x=c.x,s=c.s,raw=S.title||'';if(TH.upper)raw=raw.toUpperCase();if(!raw.replace(/\*/g,'').trim())return null;
    var segs=raw.split('*').map(function(t,i){return {t:t,em:i%2===1}}).filter(function(g){return g.t});
    var fp=px;
    function font(em){x.font=em&&TH.serif?F(TH.serif,fp*s*(TH.serifK||1.15)):F(TH.disp,fp*s);spaced(x,(em&&TH.serif?-.01:TH.dispLs)*fp*s)}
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
      var t2=TH.monoUp?String(text).toUpperCase():String(text),room=W-(tx-X),p2=px;c.x.font=F(TH.monoF,px*c.s);spaced(c.x,TH.monoLs*px*c.s);var tw=c.x.measureText(t2).width/c.s;spaced(c.x,0);if(tw>room&&room>0)p2=Math.max(6,px*room/tw*.98);
      monoText(c,text,align==='left'||!align?tx:xFor(align,X,W),y-(px-p2)*.4,p2,color,align)}};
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
  function stack(c,items,bottom,X,W){items=items.filter(Boolean).map(function(it){return mvIt(c,'bloque',it)});var t=items.reduce(function(a,b){return a+b.h},0),y=bottom-t;items.forEach(function(it){it.draw(y,X,W);y+=it.h});return bottom-t}
  function stackDown(c,items,top,X,W){var y=top;items.filter(Boolean).map(function(it){return mvIt(c,'bloque',it)}).forEach(function(it){it.draw(y,X,W);y+=it.h});return y}

  /* ---------- Capas que se mueven (como en un editor gráfico) ----------
     Cada texto, el logo y el símbolo se dibujan como una capa: se mide lo que dibuja (para tocarla en la vista previa)
     y se le aplica lo que la persona movió: o = {dx, dy (en unidades), k (tamaño), hide}.
     Lo que es parte del fondo (luces, franjas, papel) no es capa y no se mueve.
     MV lo prepara render()/renderCar(): get(key) da los ajustes de esa capa, boxes guarda dónde quedó cada una. */
  var MV=null,NAT={},LAYERS=null;
  var MVNAMES={titulo:'Título',versiculo:'Versículo',fecha:'Fecha',etiqueta:'Etiqueta',frase:'Frase',texto:'Texto',linea:'Texto',bloque:'Bloque',logo:'Logo',simbolo:'Símbolo',firma:'Firma',referencia:'Referencia',dato:'Dato',anio:'Año',adorno:'Adorno',sello:'Sello',reloj:'Reloj',aviso:'Notificación',edicion:'Edición',datos:'Datos'};
  function mvName(key){return MVNAMES[String(key).replace(/#\d+$/,'')]||'Elemento'}
  function grp(x,k,rect,fn){
    if(!MV||MV.rec||!x||(MV.car&&MV.i<0)){fn();return}
    var n=MV.kc[MV.i+'|'+k]=(MV.kc[MV.i+'|'+k]||0)+1,key=k+'#'+n,o=MV.get(key)||{},s=MV.s;
    if(o.hide){MV.boxes.push({key:key,i:MV.i,b:null,hide:true});return}
    var nk=MV.nk(key),nat=NAT[nk],cx=nat?nat[0]*s:rect?(rect[0]+rect[2]/2):0,cy=nat?nat[1]*s:rect?(rect[1]+rect[3]/2):0,kk=+o.k||1;
    x.save();x.translate((+o.dx||0)*s,(+o.dy||0)*s);if(kk!==1){x.translate(cx,cy);x.scale(kk,kk);x.translate(-cx,-cy)}
    var R=MV.rec={b:null};var un=recOn(x);
    try{fn()}finally{un();MV.rec=null;x.restore()}
    if(!R.b)return;
    var b=[(R.b[0]-MV.ox)/s,R.b[1]/s,(R.b[2]-MV.ox)/s,R.b[3]/s];
    /* centro natural (sin mover) para escalar desde ahí la próxima vez */
    NAT[nk]=[(b[0]+b[2])/2-(+o.dx||0),(b[1]+b[3])/2-(+o.dy||0)];
    MV.boxes.push({key:key,i:MV.i,b:b});
  }
  /* mide lo que dibuja el contexto mientras está encendido */
  function recOn(x){
    var R=MV.rec,P=[],keep={},T=function(px,py){var m=x.getTransform?x.getTransform():null;return m?[m.a*px+m.c*py+m.e,m.b*px+m.d*py+m.f]:[px,py]};
    function add(px,py){var q=T(px,py);if(!R.b)R.b=[q[0],q[1],q[0],q[1]];else{R.b[0]=Math.min(R.b[0],q[0]);R.b[1]=Math.min(R.b[1],q[1]);R.b[2]=Math.max(R.b[2],q[0]);R.b[3]=Math.max(R.b[3],q[1])}}
    function rect(X,Y,W,H){add(X,Y);add(X+W,Y);add(X,Y+H);add(X+W,Y+H)}
    function pt(X,Y){P.push(T(X,Y))}
    function flush(){P.forEach(function(q){if(!R.b)R.b=[q[0],q[1],q[0],q[1]];else{R.b[0]=Math.min(R.b[0],q[0]);R.b[1]=Math.min(R.b[1],q[1]);R.b[2]=Math.max(R.b[2],q[0]);R.b[3]=Math.max(R.b[3],q[1])}})}
    function wrapF(name,fn){keep[name]=x[name];var orig=Object.getPrototypeOf(x)[name];x[name]=function(){fn.apply(null,arguments);return orig.apply(x,arguments)}}
    wrapF('fillText',function(t,X,Y){var m=x.measureText(String(t)),l=m.actualBoundingBoxLeft!=null?m.actualBoundingBoxLeft:0,r=m.actualBoundingBoxRight!=null?m.actualBoundingBoxRight:m.width,a=m.actualBoundingBoxAscent!=null?m.actualBoundingBoxAscent:m.width*.2,d=m.actualBoundingBoxDescent||0;rect(X-l,Y-a,l+r,a+d)});
    wrapF('strokeText',function(t,X,Y){var m=x.measureText(String(t));rect(X-(m.actualBoundingBoxLeft||0),Y-(m.actualBoundingBoxAscent||0),(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||m.width),(m.actualBoundingBoxAscent||0)+(m.actualBoundingBoxDescent||0))});
    wrapF('drawImage',function(im,a1,a2,a3,a4,a5,a6,a7,a8){if(a7!=null)rect(a5,a6,a7,a8);else if(a3!=null)rect(a1,a2,a3,a4);else rect(a1,a2,im.width||0,im.height||0)});
    wrapF('fillRect',rect);wrapF('strokeRect',rect);
    wrapF('beginPath',function(){P=[]});
    wrapF('moveTo',pt);wrapF('lineTo',pt);wrapF('rect',function(X,Y,W,H){pt(X,Y);pt(X+W,Y+H);pt(X+W,Y);pt(X,Y+H)});
    wrapF('arc',function(X,Y,r){pt(X-r,Y-r);pt(X+r,Y+r)});wrapF('ellipse',function(X,Y,rx,ry){pt(X-rx,Y-ry);pt(X+rx,Y+ry)});
    wrapF('arcTo',function(a,b,c2,d){pt(a,b);pt(c2,d)});wrapF('quadraticCurveTo',function(a,b,c2,d){pt(a,b);pt(c2,d)});wrapF('bezierCurveTo',function(a,b,c2,d,e,f){pt(a,b);pt(c2,d);pt(e,f)});
    /* fill(Path2D): los símbolos se dibujan en una caja de 100 x 100 */
    wrapF('fill',function(path){if(path&&typeof path==='object')rect(0,0,100,100);else flush()});
    wrapF('stroke',function(path){if(path&&typeof path==='object')rect(0,0,100,100);else flush()});
    return function(){Object.keys(keep).forEach(function(k){delete x[k]})};
  }
  function mvIt(c,k,it){if(!it||it._mv)return it;it._mv=1;it.k=it.k||k;var d=it.draw;it.draw=function(top,X,W){var self=it;grp(c.x,self.k,[X*c.s,top*c.s,(W||0)*c.s,(self.h||0)*c.s],function(){d.call(self,top,X,W)})};return it}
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
      area:function(f){return f==='historia'?[36,176,468,396]:f==='post'?[32,74,476,372]:f==='cuadrado'?[30,66,480,270]:[44,78,540,400]},
      draw:function(c){var a=c.area,x=c.x,s=c.s;x.strokeStyle=TH.line;x.lineWidth=Math.max(1,1.2*s);x.strokeRect(a[0]*s+.5,a[1]*s+.5,a[2]*s-1,a[3]*s-1);
        x.fillStyle=TH.acc;x.fillRect((a[0]-4)*s,(a[1]-4)*s,9*s,9*s);bars(c);topRow(c);
        if(c.fmt==='slide'){var X=a[0]+a[2]+40,W=c.u-c.sf.r-X;stack(c,[titleIt(c,c.z.title*.8,c.g.sym,W,'left'),gap(16),verseIt(c,W,'left'),gap(14),dateIt(c)],a[1]+a[3],X,W)}
        else{var W2=c.u-c.sf.l-c.sf.r;stackDown(c,[gap(c.fmt==='historia'?30:22),titleIt(c,c.z.title,c.g.sym,W2,'left'),gap(14),verseIt(c,W2,'left'),gap(12),dateIt(c)],a[1]+a[3],c.sf.l,W2)}}}
  };
  /* ---------- Diseños de póster ----------
     Sirven en los tres lenguajes de diseño (colores, letras y acentos salen de TH) y en todos los formatos:
     cada diseño mide con c.u (ancho) y c.uh (alto) y se acomoda distinto si el formato es ancho.
     slots = varias fotos (la primera es la que se encuadra); ownPhoto = el diseño dibuja la foto; noPhoto = se puede descargar sin foto. */
  function T(c,font,px,text,X,Y,color,align,ls){var x=c.x,s=c.s;x.font=F(font,px*s);spaced(x,(ls||0)*px*s);x.fillStyle=color;x.textAlign=align||'left';x.fillText(text,X*s,Y*s);x.textAlign='left';spaced(x,0)}
  function TW(c,font,px,text,ls){var x=c.x;x.font=F(font,px*c.s);spaced(x,(ls||0)*px*c.s);var w=x.measureText(text).width/c.s;spaced(x,0);return w}
  function fitPx(c,font,text,maxW,px,min,ls){var w=TW(c,font,px,text,ls);return w>maxW?Math.max(min||8,px*maxW/w*.985):px}
  function up(t){return String(t||'').toUpperCase()}
  function RD_(r){return TH.strict?0:r}
  function tilt(a){return TH.strict||TH.flat?0:a}
  function rgba(rgb,a){return 'rgba('+rgb+','+a+')'}
  function wide(c){return c.u>c.uh*1.2}
  function rrect(x,X,Y,W,H,r){r=Math.max(0,Math.min(r||0,W/2,H/2));x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
  function splitTok(t){return String(t||'').replace(/\[\s*/g,'[').replace(/\s*\]/g,']').trim().split(/\s+/).filter(Boolean)}
  function plain(t){return String(t||'').replace(/[*\/]/g,' ').replace(/\s+/g,' ').trim()}
  function lineIt(c,font,px,text,color,align,ls,maxW){if(!text||!String(text).trim())return null;
    return {h:px,draw:function(top,X,W){var mw=Math.min(W,maxW||W),p2=fitPx(c,font,text,mw,px,6,ls);T(c,font,p2,text,xFor(align,X,W),top+px*.8,color,align,ls)}}}
  function monoLine(c,text,px,color,align,maxW){return text&&String(text).trim()?lineIt(c,TH.monoF,px,TH.monoUp?up(text):text,color,align,Math.max(.14,TH.monoLs),maxW):null}
  function logoTop(c,align,Y,k){if(!c.g.logo||!c.lg||!c.lg.width)return Y;if(TH.strict)align='left';var lh=c.z.logo*(k||1),w=c.lg.width*lh/c.lg.height,X=align==='center'?c.u/2-w/2:align==='right'?c.u-c.sf.r-w:c.sf.l;c.x.drawImage(c.lg,X*c.s,Y*c.s,w*c.s,lh*c.s);return Y+lh}
  function glow(c,X,Y,R,a){var x=c.x,s=c.s,g=x.createRadialGradient(X*s,Y*s,0,X*s,Y*s,R*s);g.addColorStop(0,rgba(TH.glow,a));g.addColorStop(1,rgba(TH.glow,0));x.save();x.globalCompositeOperation='screen';x.fillStyle=g;x.fillRect(0,0,c.Wpx,c.Hpx);x.restore()}
  var NOISE=null;
  function grain(c,a){
    if(!NOISE){NOISE=document.createElement('canvas');NOISE.width=NOISE.height=220;var nx=NOISE.getContext('2d'),d=nx.createImageData(220,220),r=7;
      for(var i=0;i<d.data.length;i+=4){r=(r*16807)%2147483647;var v=r%256;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}nx.putImageData(d,0,0)}
    var x=c.x;x.save();x.globalAlpha=a;x.globalCompositeOperation='overlay';x.fillStyle=x.createPattern(NOISE,'repeat');x.fillRect(0,0,c.Wpx,c.Hpx);x.restore();
  }
  /* símbolo sobre papel claro (el de Permanecemos va en tinta) */
  function symInk(x,X,Y,size){if(TH.fj){fjDraw(x,'n',X,Y,size,size);return}if(TH!==STY.permanecemos)return symbol(x,X,Y,size);x.save();x.translate(X,Y);x.scale(size/100,size/100);x.fillStyle=TH.ink;x.fill(SYM_A,'evenodd');x.fillStyle=TH.paperAcc;x.fill(SYM_B);x.restore()}
  function paper(c){var x=c.x;x.fillStyle=TH.paper;x.fillRect(0,0,c.Wpx,c.Hpx);grain(c,.08)}
  function shadowed(c,blur,fn){var x=c.x;x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=blur*c.s;fn();x.restore()}
  /* foto i de un diseño con varias fotos (o un hueco si falta) */
  function shot(c,i,rad,shadow){
    var R=c.slots[i],x=c.x,s=c.s,im=c.shots[i];if(!R)return;
    if(shadow){x.save();x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=shadow*s;x.shadowOffsetY=shadow*.45*s;x.fillStyle=TH.ink;rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(rad||0)*s);x.fill();x.restore()}
    x.save();rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(rad||0)*s);x.clip();
    if(im){x.imageSmoothingQuality='high';x.drawImage(im,R[0]*s,R[1]*s,R[2]*s,R[3]*s)}
    else{x.fillStyle=rgba(TH.inkRGB,.14);x.fillRect(R[0]*s,R[1]*s,R[2]*s,R[3]*s);Traw(c,TH.monoF,c.z.mono,'+ FOTO',R[0]+R[2]/2,R[1]+R[3]/2+c.z.mono*.35,rgba(TH.inkRGB,.45),'center',.2)}
    x.restore();
  }
  /* *asteriscos* = acento; / = salto de renglón */
  function tokens(raw){var out=[],on=false;String(raw||'').replace(/\//g,' / ').split(/\s+/).filter(Boolean).forEach(function(w){if(w==='/'){out.push({br:true});return}
    var st=w.charAt(0)==='*';if(st){on=true;w=w.slice(1)}var en=/\*[.,;:!?»”"]*$/.test(w);if(en)w=w.replace(/\*([.,;:!?»”"]*)$/,'$1');if(w)out.push({t:w,em:on});if(en)on=false});return out}
  /* Título de póster: cada renglón crece hasta llenar el ancho (tope o.cap).
     o.em: 'font' (acento con la letra de acento), 'tag' (acento en una etiqueta inclinada), 'all' (todo con la letra de acento) */
  function bigTitle(c,o){
    var raw=o.text!=null?o.text:(S.title||''),mode=o.em||'font';if(TH.strict&&mode==='tag')mode='font';if((o.up!==false||TH.strict)&&TH.upper&&(mode!=='all'||TH.strict))raw=up(raw);
    var tk=tokens(raw);if(!tk.some(function(t){return t.t}))return null;
    if(mode==='all')tk.forEach(function(t){t.em=true});
    var emF=o.emF||TH.serif||TH.accF,emK=mode==='tag'?.4:(!o.emF&&TH.serif?(TH.serifK||1.12):1),lh=o.lh||.92,cap=o.cap,min=o.min||12;
    function segs(list){var out=[];list.forEach(function(t){var l=out[out.length-1];if(l&&l.em===t.em)l.t+=' '+t.t;else out.push({t:t.t,em:t.em})});return out}
    function segW(g,px){return g.em?TW(c,emF,px*emK,g.t,0)+(mode==='tag'?px*.36:0):TW(c,TH.disp,px,g.t,TH.dispLs)}
    function lineW(L,px){return L.reduce(function(a,g,i){return a+segW(g,px)+(i?px*.24:0)},0)}
    var groups=[],cur=[];
    if(tk.some(function(t){return t.br})){tk.forEach(function(t){if(t.br){if(cur.length)groups.push(cur);cur=[]}else cur.push(t)})}
    else{var wp=cap*(o.wrapK||.62);tk.forEach(function(t){var test=segs(cur.concat([t]));if(cur.length&&lineW(test,wp)>o.maxW){groups.push(cur);cur=[t]}else cur.push(t)})}
    if(cur.length)groups.push(cur);
    var lines=groups.map(function(g){var L=segs(g),w=lineW(L,cap);return {L:L,px:Math.max(min,w>o.maxW?cap*o.maxW/w*.985:cap)}});
    if(o.same){var m=Math.min.apply(null,lines.map(function(l){return l.px}));lines.forEach(function(l){l.px=m})}
    /* o.tildes: deja aire arriba de los renglones con tilde en mayúscula para que no toque el renglón anterior */
    lines.forEach(function(l){l.up=o.tildes&&l.L.some(function(g){return /[ÁÉÍÓÚÑÜ]/.test(g.t)})?l.px*.21:0});
    var hh=lines.reduce(function(a,l,i){return a+l.up+l.px*.76+(i<lines.length-1?l.px*(lh-.76):0)},0);
    return {h:hh,lines:lines,draw:function(top,X,W){var x=c.x,s=c.s,y=top;
      lines.forEach(function(l,i){y+=l.up;var px=l.px,base=y+px*.76,w=lineW(l.L,px),x0=o.align==='center'?X+W/2-w/2:o.align==='right'?X+W-w:X;
        l.L.forEach(function(g,j){if(j)x0+=px*.24;var gw=segW(g,px);
          if(g.em&&mode==='tag'){var ep=px*emK,bh=ep*1.35;x.save();x.translate((x0+gw/2)*s,(base-px*.42)*s);x.rotate(tilt(-.1));x.fillStyle=TH.fj?TH.hi:TH.acc;x.fillRect(-gw/2*s,-bh/2*s,gw*s,bh*s);
            x.font=F(emF,ep*s);x.fillStyle=TH.fj?TH.onHi:TH.bg;x.textAlign='center';x.fillText(g.t,0,ep*.34*s);x.textAlign='left';x.restore()}
          else if(g.em){x.font=F(emF,px*emK*s);x.fillStyle=o.emColor||TH.acc;x.textAlign='left';x.fillText(g.t,x0*s,base*s)}
          else{x.font=F(TH.disp,px*s);spaced(x,TH.dispLs*px*s);x.fillStyle=(o.colors&&o.colors[i])||o.color||TH.fg;x.textAlign='left';x.fillText(g.t,x0*s,base*s);spaced(x,0)}
          x0+=gw});
        y+=px*lh});
    }};
  }
  /* Sello con la fecha: primera palabra grande, el resto pequeño */
  function badge(c,X,Y,maxW,align){
    var tk=splitTok(S.date);if(!tk.length)return 0;var bp=c.z.big*1.3,sp=c.z.mono*1.05,rest=up(tk.slice(1).join(' '));
    bp=fitPx(c,TH.disp,tk[0],maxW-16,bp,10);var w=Math.min(maxW,Math.max(TW(c,TH.disp,bp,tk[0],0),rest?TW(c,TH.monoF,sp,rest,.12):0)+18),h=bp*.78+(rest?sp+8:0)+18,x0=align==='right'?X-w:X;
    var x=c.x,s=c.s,bc=TH.strict?TH.onHi:TH.bg;x.fillStyle=TH.strict?TH.hi:TH.acc;x.fillRect(x0*s,(Y-h)*s,w*s,h*s);
    T(c,TH.disp,bp,tk[0],x0+w/2,Y-h+9+bp*.78,bc,'center',0);if(rest)T(c,TH.monoF,fitPx(c,TH.monoF,rest,w-10,sp,6,.12),rest,x0+w/2,Y-10,bc,'center',.12);return h;
  }
  /* Papel rasgado: banda horizontal (o vertical en formatos anchos) */
  function torn(c,a,b,vert){
    if(TH.fj){var tx=c.x,ts=c.s,r=Math.min(Math.abs(b-a)*.5,vert?c.uh*.3:c.u*.3)*ts;tx.save();tx.shadowColor='rgba(0,0,0,.4)';tx.shadowBlur=18*ts;tx.fillStyle=TH.paper;tx.beginPath();
      if(vert){var X0=a*ts;tx.moveTo(X0+r,0);tx.lineTo(c.Wpx,0);tx.lineTo(c.Wpx,c.Hpx);tx.lineTo(X0,c.Hpx);tx.lineTo(X0,r);tx.arcTo(X0,0,X0+r,0,r)}
      else{var Y0=a*ts,Y1=b*ts;tx.moveTo(0,Y0);tx.lineTo(c.Wpx-r,Y0);tx.arcTo(c.Wpx,Y0,c.Wpx,Y0+r,r);tx.lineTo(c.Wpx,Y1);tx.lineTo(0,Y1)}
      tx.closePath();tx.fill();tx.restore();return}
    if(TH.strict){var xx=c.x,ss=c.s;xx.fillStyle=TH.paper;if(vert)xx.fillRect(a*ss,0,(b-a)*ss,c.Hpx);else xx.fillRect(0,a*ss,c.Wpx,(b-a)*ss);xx.fillStyle=TH.hi;if(vert)xx.fillRect(a*ss,0,4*ss,c.Hpx);else xx.fillRect(0,(a-4)*ss,c.Wpx,4*ss);return}
    var x=c.x,s=c.s,len=vert?c.uh:c.u,step=7,r=11,amp=7;function rnd(){r=(r*16807)%2147483647;return r%1000/1000}
    function edge(v,dir){var pts=[];for(var t=-step;t<=len+step;t+=step+rnd()*6)pts.push([t,v+(rnd()-.5)*amp*2+dir*rnd()*amp*.6]);return pts}
    var A=edge(a,-1),B=edge(b,1).reverse();
    function P(p){return vert?[p[1]*s,p[0]*s]:[p[0]*s,p[1]*s]}
    x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=14*s;x.beginPath();A.concat(B).forEach(function(p,i){var q=P(p);if(i)x.lineTo(q[0],q[1]);else x.moveTo(q[0],q[1])});x.closePath();x.fillStyle=TH.paper;x.fill();x.restore();
  }
  function papelLay(f){var u=FMT[f].u,uh=FMT[f].H/FMT[f].W*u,b=uh-SAFE[f].b,z=SZ[f];
    if(u>uh*1.2)return {wide:true,x0:u*.53};
    var bh=f==='cuadrado'?u*.36:u*.42,y1=b-z.big*1.1-30;return {wide:false,y0:y1-bh,y1:y1};
  }

  Object.assign(PRESETS,{
    conferencia:{name:'Conferencia',desc:'Título enorme, invitado y fecha en sello',fields:['sub','title','orador','date','hora','web','place'],g:{bars:'no',sym:false,logo:true,ref:false,sombra:.92},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),W=u-c.sf.l-c.sf.r,x=c.x,s=c.s;
        glow(c,u/2,uh*.3,Math.max(u,uh)*.55,.18+.3*c.sh);shadeT(c,c.sf.t+80,.7*c.sh);shadeB(c,uh*(wd?.78:.62),.97*c.sh);bars(c);
        logoTop(c,'center',c.sf.t);
        var o=S.orador&&S.orador.trim();
        if(o&&!wd){var px=c.z.mono*1.05;[0,1].forEach(function(r){x.save();x.translate((r?u-c.sf.r*.5:c.sf.l*.5)*s,uh*.38*s);x.rotate(r?Math.PI/2:-Math.PI/2);x.globalAlpha=.8;
          T(c,TH.monoF,fitPx(c,TH.monoF,up(o),uh*.4,px,6,.3),up(o),0,px*.35,TH.fg,'center',.3);x.restore()})}
        var bw=Math.min(W*.3,c.z.big*3.4),info=[S.hora,S.web].filter(function(t){return t&&t.trim()}).join('   |   ');
        var low=[lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.55,up(o||''),TH.fg,'center',.06,W-2*bw-16),gap(8),monoLine(c,info,c.z.mono*1.05,TH.fg,'center',W-2*bw-16),gap(6),monoLine(c,S.place,c.z.mono*.95,TH.fg2,'center',W-2*bw-16)].filter(Boolean);
        var lowH=low.reduce(function(a,b){return a+b.h},0),bh=c.z.big*1.3*.78+c.z.mono*1.05+26;
        var items=[S.sub?lineIt(c,'400 PX '+TH.bodyF,c.z.big*.7,up(S.sub),TH.fg,'center',.22,W*.8):null,gap(6),
          bigTitle(c,{maxW:W,cap:c.z.title*(wd?2.1:2.5),align:'center',colors:[TH.strict||TH.fj?TH.fg:TH.acc],lh:.95}),gap(Math.max(14,bh-lowH+6))].concat(low);
        stack(c,items,bottomOf(c),c.sf.l,W);
        badge(c,u-c.sf.r,bottomOf(c),bw,'right');
      }},
    degradado:{name:'Degradado',desc:'Color con grano, sin foto (o foto teñida)',noPhoto:true,ownPhoto:true,fields:['sub','date','title','hora','place','web'],g:{bars:'no',sym:true,logo:false,ref:false,sombra:0},
      draw:function(c){var x=c.x,s=c.s,u=c.u,uh=c.uh,G=TH.grad,Wp=c.Wpx,Hp=c.Hpx,M=Math.max(Wp,Hp),W=u-c.sf.l-c.sf.r;
        x.fillStyle=rgba(G[0],1);x.fillRect(0,0,Wp,Hp);
        function blob(fx,fy,r,col,a){var g=x.createRadialGradient(fx*Wp,fy*Hp,0,fx*Wp,fy*Hp,r*M);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,Wp,Hp)}
        blob(0,0,.8,G[2],.95);blob(.05,.1,.45,G[1],.6);blob(1,.2,.55,G[3],.9);blob(0,1,.75,G[1],.85);blob(1,1,.7,G[3],.95);blob(.62,.58,.32,G[2],.55);
        if(c.photo){x.save();x.globalCompositeOperation='luminosity';x.globalAlpha=.5;x.drawImage(c.photo,0,0,Wp,Hp);x.restore()}
        if(c.g.sym){if(TH.strict){var zz=c.z.logo*1.5*(c.ke||1);symbol(x,(u-c.sf.r-zz)*s,c.sf.t*s,zz*s)}else{x.save();x.globalAlpha=.16;var z=Math.min(u,uh)*.85;symbol(x,-z*.18*s,(uh*.18)*s,z*s);x.restore()}}
        grain(c,TH.strict?.12:.24);if(c.g.logo)logoTop(c,'center',c.sf.t);
        shadowed(c,22,function(){
          if(S.sub)monoLine(c,S.sub,c.z.mono*1.1,TH.fg,'center',W).draw(c.sf.t+(c.g.logo?c.z.logo+14:0),c.sf.l,W);
          var d=S.date&&S.date.trim(),hr=S.hora&&S.hora.trim(),items=[d?lineIt(c,'400 PX '+TH.bodyF,c.z.big*1.05,S.date,TH.fg,'center',.02,W):null,gap(d?20:0),
            bigTitle(c,{maxW:W,cap:c.z.title*(wide(c)?2.3:2.6),align:'center',same:true,lh:.9}),gap(hr?22:0),hr?lineIt(c,'400 PX '+TH.bodyF,c.z.big*1.05,S.hora,TH.fg,'center',.02,W):null];
          var hh=items.filter(Boolean).reduce(function(a,b){return a+b.h},0);stack(c,items,uh*.5+hh/2,c.sf.l,W);
          stack(c,[monoLine(c,S.place,c.z.mono*1.05,TH.fg,'center',W),gap(8),lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.1,TH.monoUp?up(S.web):S.web,TH.fg,'center',.04,W)],bottomOf(c),c.sf.l,W)});
      }},
    invitacion:{name:'Invitación',desc:'Título gigante con etiqueta y datos abajo',fields:['sub','title','verse','ref','orador','date','place','hora','web'],g:{bars:'abajo',sym:false,logo:false,ref:true,sombra:.92},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),W=u-c.sf.l-c.sf.r,x=c.x,s=c.s;
        shadeT(c,c.sf.t+130,.65*c.sh);shadeB(c,uh*(wd?.7:.6),.97*c.sh);bars(c);
        var y=logoTop(c,'left',c.sf.t);if(S.sub)monoLine(c,S.sub,c.z.mono*1.1,TH.lab,'center',W*.6).draw(c.sf.t,c.sf.l,W);
        if(c.g.ref&&S.verse&&S.verse.trim()){var vw=wd?u*.28:u*.36,vX=u-c.sf.r-vw,vp=c.z.verse*.78;
          stackDown(c,[linesIt(c,(TH.strict||TH.flat?'':'italic ')+'400 PX '+TH.bodyF,vp,vp*1.35,TH.fg,S.verse,vw,'left'),gap(6),monoIt(c,S.ref,c.z.mono*.9,TH.strict?TH.lab:TH.acc,'left')],Math.max(y,c.sf.t)+c.z.mono*2.6,vX,vw)}
        /* fila de abajo: fecha · lugar · hora */
        var dp=c.z.big*1.05,dt=splitTok(S.date),ht=splitTok(S.hora),colW=W*.25;
        function two(tk){return tk.length?[up(tk[0]),up(tk.slice(1).join(' '))]:[]}
        var D=two(dt),Hr=two(ht),pl=up(S.place||'');x.font=F(TH.disp,dp*.78*c.s);var PL=wrap(x,pl,W*.46*c.s).slice(0,2);
        var row={h:dp*1.75,draw:function(top,X,W2){[[D,'left',X],[Hr,'right',X+W2]].forEach(function(q){q[0].forEach(function(t,i){if(!t)return;var p2=fitPx(c,TH.disp,t,colW,dp*(i?.78:1),8,TH.dispLs);T(c,TH.disp,p2,t,q[2],top+dp*.8+i*dp*.95,i?TH.fg:TH.fg,q[1],TH.dispLs)})});
          PL.forEach(function(t,i){T(c,TH.disp,fitPx(c,TH.disp,t,W2*.46,dp*.78,8,0),t,X+W2/2,top+dp*.75+i*dp*.82,TH.fg,'center',0)})}};
        var o=S.orador&&S.orador.trim(),pill=o?{h:c.z.mono*2.5,draw:function(top,X,W2){var mp=c.z.mono*1.05,lab='Predica',lw=TW(c,'700 PX '+TH.bodyF,mp,lab,0)+22,nw=Math.min(W2*.6,TW(c,'500 PX '+TH.bodyF,mp,o,0)+26),hh=mp*2.3,x0=X+W2/2-(lw+nw-10)/2;
          x.fillStyle='rgba('+TH.sh+',.55)';x.strokeStyle=TH.strict?TH.line:TH.acc;x.lineWidth=1.4*s;rrect(x,(x0+lw-14)*s,top*s,(nw+14)*s,hh*s,RD_(hh/2)*s);x.fill();x.stroke();
          x.fillStyle=TH.hi;rrect(x,x0*s,top*s,lw*s,hh*s,RD_(hh/2)*s);x.fill();T(c,'700 PX '+TH.bodyF,mp,lab,x0+lw/2,top+hh/2+mp*.36,TH.onHi,'center',0);
          T(c,'500 PX '+TH.bodyF,fitPx(c,'500 PX '+TH.bodyF,o,nw-24,mp,6,0),o,x0+lw+(nw-12)/2,top+hh/2+mp*.36,TH.fg,'center',0)}}:null;
        var web=S.web&&S.web.trim()?monoIt(c,S.web,c.z.mono,TH.fg2,'center'):null;
        stack(c,[bigTitle(c,{maxW:W,cap:c.z.title*(wd?2.6:3.3),align:'center',em:'tag',lh:.86,wrapK:.5}),gap(18),pill,gap(pill?18:0),row,gap(web?12:0),web],bottomOf(c),c.sf.l,W);
      }},
    collage:{name:'Collage',desc:'Mosaico con varias fotos y título a mano',fields:['title','hora','place'],g:{bars:'no',sym:false,logo:false,ref:false,sombra:0},
      slots:function(u,uh){if(u>uh*1.2)return [[.2*u,.06*uh,.36*u,.88*uh],[-.03*u,-.04*uh,.21*u,.5*uh],[-.03*u,.48*uh,.21*u,.58*uh],[.58*u,-.04*uh,.22*u,.4*uh],[.82*u,-.04*uh,.21*u,.4*uh]];
        return [[.24*u,.17*uh,.52*u,.45*uh],[-.05*u,-.03*uh,.27*u,.27*uh],[-.05*u,.255*uh,.27*u,.33*uh],[-.05*u,.6*uh,.27*u,.45*uh],[.24*u,-.03*uh,.52*u,.18*uh],[.78*u,-.03*uh,.27*u,.38*uh],[.78*u,.365*uh,.27*u,.3*uh],[.78*u,.68*uh,.27*u,.4*uh]]},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),x=c.x,s=c.s;paper(c);
        c.slots.forEach(function(_,i){shot(c,i,i?6:12,0)});
        var st=TH.strict||TH.fj,X=wd?.58*u:(st?.25*u:.1*u),W=wd?u-c.sf.r-X:(st?.5*u:.8*u),top=wd?uh*.42:uh*(st?.645:.58);
        var t=bigTitle(c,{maxW:W,cap:c.z.title*(wd?2:2.3),align:'center',em:TH.fj?'font':'all',up:false,color:TH.ink,emColor:TH.paperAcc,lh:.95,wrapK:.7,same:st});
        if(t){var cx=X+W/2,cy=top+t.h/2;x.save();x.translate(cx*s,cy*s);x.rotate(tilt(-.07));x.translate(-cx*s,-cy*s);x.shadowColor='rgba(0,0,0,.18)';x.shadowBlur=10*s;t.draw(top,X,W);x.restore();top+=t.h}
        var iw=wd?W:.5*u,iX=wd?X:.25*u;stackDown(c,[gap(wd?26:Math.max(22,uh*.06)),lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.5,up(S.hora),TH.ink,'center',.04,iw),gap(6),lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.2,up(S.place),TH.ink,'center',.04,iw)],top,iX,iw);
      }},
    papel:{name:'Papel rasgado',desc:'Foto arriba y título sobre papel',fields:['sub','title','linea','date','hora'],g:{bars:'no',sym:false,logo:true,ref:false,sombra:.85},
      area:function(f){var L=papelLay(f),u=FMT[f].u,uh=FMT[f].H/FMT[f].W*u;return L.wide?[0,0,u*.6,uh]:[0,0,u,L.y0+(L.y1-L.y0)*.5]},
      draw:function(c){var u=c.u,uh=c.uh,L=papelLay(c.fmt),x=c.x,s=c.s,a=c.area;
        x.save();x.globalCompositeOperation='color';x.globalAlpha=.22*c.sh;x.fillStyle=rgba(TH.glow,1);x.fillRect(0,0,a[2]*s,a[3]*s);x.restore();
        glow(c,a[2]*.5,a[3]*.4,Math.max(a[2],a[3])*.6,.35*c.sh+.05);
        if(L.wide){x.fillStyle=grad(x,(a[2]-120)*s,0,a[2]*s,0,[[0,'rgba('+TH.sh+',0)'],[1,'rgba('+TH.sh+',1)']]);x.fillRect((a[2]-120)*s,0,121*s,c.Hpx)}
        else{x.fillStyle=grad(x,0,(a[3]-140)*s,0,a[3]*s,[[0,'rgba('+TH.sh+',0)'],[1,'rgba('+TH.sh+',1)']]);x.fillRect(0,(a[3]-140)*s,c.Wpx,141*s)}
        shadeT(c,c.sf.t+80,.6*c.sh);
        if(L.wide)logoTop(c,'left',c.sf.t);else logoTop(c,'center',c.sf.t);
        var X,W,y0,y1;if(L.wide){torn(c,L.x0,u+20,true);X=L.x0+30;W=u-c.sf.r-X;y0=0;y1=uh}else{torn(c,L.y0,L.y1,false);X=c.sf.l;W=u-c.sf.l-c.sf.r;y0=L.y0;y1=L.y1}
        var dl=[S.date,S.hora].filter(function(t){return t&&t.trim()}).join('   ');
        function build(cap){var it=[S.sub?lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.4,up(S.sub),TH.ink,'center',.2,W):null,gap(S.sub?10:0),
          bigTitle(c,{maxW:W,cap:cap,align:'center',color:TH.paperAcc,emColor:TH.ink,same:true,lh:.9}),gap(12),
          S.linea?lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.25,up(S.linea),TH.ink,'center',.16,W):null];
          if(L.wide)it=it.concat([gap(30),dl?lineIt(c,TH.disp,c.z.big*.8,up(dl),TH.ink,'center',.02,W):null]);return it}
        function hOf(it){return it.filter(Boolean).reduce(function(p,b){return p+b.h},0)}
        /* el texto siempre cabe dentro del papel */
        var cap=c.z.title*(L.wide?2.2:2.9),items=build(cap),hh=hOf(items),room=(y1-y0)-(L.wide?2*c.sf.t+40:48),tH=items[2]?items[2].h:0;
        if(hh>room&&tH){cap*=Math.max(.3,(room-(hh-tH))/tH);items=build(cap);hh=hOf(items)}stack(c,items,(y0+y1)/2+hh/2,X,W);
        if(!L.wide&&dl){var by=bottomOf(c);lineIt(c,TH.disp,c.z.big*.95,up(dl),TH.fg,'center',.03,W).draw(by-c.z.big*.95,X,W)}
      }},
    fantasma:{name:'Letras gigantes',desc:'Título fantasma, orador y horario',fields:['title','orador','date','sub','place','hora','web'],g:{bars:'no',sym:false,logo:true,ref:false,sombra:.9},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),W=u-c.sf.l-c.sf.r,x=c.x,s=c.s;
        glow(c,u*.8,uh*.2,u*.6,.12+.1*c.sh);shadeT(c,c.sf.t+100,.7*c.sh);shadeB(c,uh*(wd?.72:.6),.97*c.sh);bars(c);
        logoTop(c,'center',c.sf.t);
        var gt=TH.upper?up(plain(S.title)):plain(S.title);
        if(gt){var gp=fitPx(c,TH.disp,gt,u*1.04,Math.min(uh*.3,u*.4),10,TH.dispLs);x.save();x.globalAlpha=c.cut?.85:.15;T(c,TH.disp,gp,gt,u/2,uh*(wd?.36:.3)+gp*.38,c.cut?TH.hi:TH.fg,'center',TH.dispLs);x.restore()}
        /* con recorte: la persona queda delante de las letras gigantes */
        if(c.cut&&personAt(c,c.area,c.photo,c.cut,c.g.cutLine?10:0,c.mk))shadeB(c,uh*(wd?.5:.4),.9*c.sh);
        var mp=c.z.mono,o=S.orador&&S.orador.trim(),emF=TH.strict?'700 PX '+TH.bodyF:(TH.serif||TH.accF);
        var label=S.date&&S.date.trim()?{h:mp*2.4+(S.sub?mp*1.4:0),draw:function(top,X){var t=TH.monoUp?up(S.date):S.date,w=TW(c,TH.monoF,mp,t,.14)+14;x.strokeStyle=TH.fg;x.lineWidth=1.2*s;x.strokeRect(X*s,top*s,w*s,mp*1.9*s);T(c,TH.monoF,mp,t,X+7,top+mp*1.32,TH.fg,'left',.14);
          if(S.sub)T(c,TH.monoF,mp*.9,TH.monoUp?up(S.sub):S.sub,X,top+mp*3.4,TH.lab,'left',.14)}}:null;
        var orad=o?lineIt(c,emF,c.z.big*(TH.serif&&!TH.serifK?1.4:1.1),o,TH.strict?TH.fg:TH.acc,'right',0,W*.8):null;
        var tt=S.title&&plain(S.title)?(function(){var t=TH.upper?up(plain(S.title)):plain(S.title),bw=W*.92,tp=fitPx(c,TH.disp,t,bw-40,c.z.title*1.6,10,TH.dispLs),bh=tp*1.55;
          return {h:bh,draw:function(top,X,W2){var x0=X+(W2-bw)/2,sk=TH.strict||TH.flat?0:bh*.28;x.strokeStyle=TH.fg;x.lineWidth=1.6*s;x.beginPath();x.moveTo((x0+sk)*s,top*s);x.lineTo((x0+bw)*s,top*s);x.lineTo((x0+bw-sk)*s,(top+bh)*s);x.lineTo(x0*s,(top+bh)*s);x.closePath();x.fillStyle='rgba('+TH.sh+',.35)';x.fill();x.stroke();
            T(c,TH.disp,tp,t,X+W2/2,top+bh/2+tp*.37,TH.fg,'center',TH.dispLs)}}})():null;
        var hp=c.z.big*1.05,pl=S.place||'';x.font='700 '+mp*1.35*s+'px '+TH.bodyF;var PL=wrap(x,pl,W*.42*s).slice(0,2);
        var row={h:Math.max(hp*.8,PL.length*mp*1.6),draw:function(top,X,W2){PL.forEach(function(t,i){T(c,'700 PX '+TH.bodyF,mp*1.35,t,X,top+mp*1.2+i*mp*1.6,TH.fg,'left',0)});
          if(S.hora&&S.hora.trim()){var t=up(S.hora);T(c,TH.disp,fitPx(c,TH.disp,t,W2*.54,hp,8,TH.dispLs),t,X+W2,top+hp*.8,TH.fg,'right',TH.dispLs)}}};
        var web=S.web&&S.web.trim()?{h:mp*3.2,draw:function(top,X,W2){var cx=X+W2/2,q=mp*.7;x.fillStyle=TH.fg2;x.fillRect((cx-q*3)*s,top*s,q*s,q*s);x.fillRect((cx-q*1.2)*s,top*s,q*2*s,q*s);x.beginPath();x.arc((cx+q*2.6)*s,(top+q/2)*s,q/2*s,0,7);x.fill();
          T(c,TH.monoF,mp,S.web,cx,top+q+mp*1.6,TH.fg2,'center',.12)}}:null;
        stack(c,[label,gap(label?10:0),orad,gap(orad?8:0),tt,gap(18),row,gap(web?16:0),web],bottomOf(c),c.sf.l,W);
      }},
    escalonado:{name:'Fotos escalonadas',desc:'Tres fotos sobre una forma grande',fields:['title','date','hora','place'],g:{bars:'no',sym:true,logo:false,ref:false,sombra:0},
      slots:function(u,uh){if(u>uh*1.2)return [[.26*u,.24*uh,.26*u,.5*uh],[.05*u,.08*uh,.25*u,.44*uh],[.47*u,.44*uh,.24*u,.46*uh]];
        return [[.25*u,.33*uh,.5*u,.29*uh],[.07*u,.1*uh,.43*u,.27*uh],[.5*u,.55*uh,.43*u,.27*uh]]},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),x=c.x,s=c.s;paper(c);
        var cx=wd?.38*u:.5*u,cy=wd?.5*uh:.46*uh,m=Math.min(u,uh),len=Math.max(u,uh)*.62;
        if(TH.strict){var sw=Math.max(3,m*.022),gH=x.createLinearGradient(0,uh*.12*s,0,uh*.84*s);gH.addColorStop(0,rgba(TH.grad[1],0));gH.addColorStop(.55,rgba(TH.grad[1],.9));gH.addColorStop(1,rgba(TH.grad[1],0));x.fillStyle=gH;for(var bx=0;bx<u;bx+=sw*2.2)x.fillRect(bx*s,uh*.12*s,sw*s,uh*.72*s)}
        else{x.save();x.strokeStyle=TH.fj?'#DDDDDD':TH.acc;x.globalAlpha=.92;x.lineCap='round';x.lineWidth=m*.2*s;[0,1,2,3].forEach(function(i){var a=i*Math.PI/4+.3;x.beginPath();x.moveTo((cx-Math.cos(a)*len)*s,(cy-Math.sin(a)*len)*s);x.lineTo((cx+Math.cos(a)*len)*s,(cy+Math.sin(a)*len)*s);x.stroke()});x.restore()}
        [1,0,2].forEach(function(i){shot(c,i,0,18)});
        /* marca arriba a la derecha */
        var bw=wd?u*.22:u*.4,t=bigTitle(c,{maxW:bw,cap:c.z.mono*2,align:'right',color:TH.paperAcc,emColor:TH.paperAcc,lh:1,wrapK:1});
        if(t){var sz=c.g.sym?c.z.mono*2.4:0;t.draw(c.sf.t,u-c.sf.r-bw,bw);if(sz){var tw=t.lines.length?Math.max.apply(null,t.lines.map(function(l){return TW(c,TH.disp,l.px,l.L.map(function(g){return g.t}).join(' '),TH.dispLs)})):0;
          symInk(x,(u-c.sf.r-tw-sz-8)*s,(c.sf.t+t.h/2-sz/2)*s,sz*s)}}
        var X=wd?.74*u:c.sf.l,W=wd?u-c.sf.r-X:u*.42,dp=c.z.big*1.25;
        stack(c,[lineIt(c,TH.disp,dp,up(S.date),TH.paperAcc,'left',TH.dispLs,W),gap(4),lineIt(c,TH.disp,dp*.85,up(S.hora),TH.paperAcc,'left',TH.dispLs,W),gap(10),
          linesIt(c,'700 PX '+TH.bodyF,c.z.mono*1.25,c.z.mono*1.6,TH.ink,up(S.place),W,'left',.04)],bottomOf(c),X,W);
      }}
  });
  /* ---------- Diseños de campaña (los posts de Permanecemos hechos a mano, ahora como plantillas) ---------- */
  function agendaOf(){return String(S.agenda||'').split('\n').map(function(l){var p=l.split('|').map(function(t){return t.trim()});return {d:p[0]||'',t:p[1]||'',h:p[2]||''}}).filter(function(r){return r.d||r.t})}
  function inkOf(){return TH.strict?TH.bg:TH.onHi}
  function bigSym(c,X,Y,size,ink){var x=c.x,s=c.s;if(TH.fj){fjDraw(x,ink===TH.ink?'n':'w',X*s,Y*s,size*s,size*s);return}if(TH===STY.permanecemos){x.save();x.translate(X*s,Y*s);x.scale(size*s/100,size*s/100);x.fillStyle=ink;x.fill(SYM_A,'evenodd');x.fillStyle=TH.acc;x.fill(SYM_B);x.restore()}else{x.save();x.globalAlpha=.5;symbol(x,X*s,Y*s,size*s);x.restore()}}
  /* firma de abajo: símbolo + título en pequeño */
  function sigIt(c,align){if(!c.g.sym)return null;var t=up(plain(S.firma||'')||'');var px=c.z.mono*1.15,sz=px*1.8;
    var tw0=t?TW(c,TH.disp,px,t,0)+10:0;return {h:sz,w:sz+tw0,draw:function(top,X,W){var tw=tw0,x0=align==='right'?X+W-sz-tw:X;symbol(c.x,x0*c.s,top*c.s,sz*c.s);if(t)T(c,TH.disp,px,t,x0+sz+10,top+sz/2+px*.38,TH.fg,'left',0)}}}
  Object.assign(PRESETS,{
    invitados:{name:'Invitados',desc:'Póster de cine con dos personas recortadas',fields:['sub','title','rol1','orador','rol2','orador2','linea','date','hora','firma'],g:{bars:'abajo',sym:true,logo:true,ref:true,sombra:.95,cut:'delante'},
      /* foto 1 = invitado 1, adelante a la izquierda; foto 2 = invitado 2, atrás a la derecha */
      slots:function(u,uh){if(u>uh*1.2)return [[.5*u,.3*uh,.34*u,.74*uh],[.68*u,.02*uh,.4*u,1*uh]];
        if(uh>u*1.6)return [[-.04*u,.25*uh,.62*u,.4*uh],[.3*u,.12*uh,.76*u,.56*uh]];
        return [[-.03*u,.26*uh,.56*u,.48*uh],[.38*u,.1*uh,.68*u,.72*uh]]},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),x=c.x,s=c.s,W=u-c.sf.l-c.sf.r;
        glow(c,wd?u*.7:u*.62,uh*.36,Math.max(u,uh)*.5,.5);glow(c,wd?u*.72:u*.7,uh*.25,Math.min(u,uh)*.35,.35);
        /* las personas van detrás del título (como en un póster); sin recorte, las fotos se funden con el fondo */
        [1,0].forEach(function(i){var R=c.slots[i];if(!R)return;
          if(c.cuts&&c.cuts[i]&&c.shots[i])personAt(c,R,c.shots[i],c.cuts[i],0,c.mk);
          else if(c.shots[i]){var im=c.shots[i],t=document.createElement('canvas');t.width=Math.round(R[2]*s);t.height=Math.round(R[3]*s);var tx=t.getContext('2d');tx.drawImage(im,0,0,t.width,t.height);
            tx.globalCompositeOperation='destination-in';var g=tx.createRadialGradient(t.width/2,t.height*.4,0,t.width/2,t.height*.4,Math.max(t.width,t.height)*.6);g.addColorStop(0,'#000');g.addColorStop(.6,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');tx.fillStyle=g;tx.fillRect(0,0,t.width,t.height);x.drawImage(t,R[0]*s,R[1]*s)}
          else shot(c,i,0,0)});
        shadeB(c,uh*(wd?.62:.6),.97*c.sh);if(wd){x.fillStyle=grad(x,0,0,u*.62*s,0,[[0,'rgba('+TH.sh+','+(.9*c.sh)+')'],[.6,'rgba('+TH.sh+','+(.6*c.sh)+')'],[1,'rgba('+TH.sh+',0)']]);x.fillRect(0,0,u*.62*s,c.Hpx)}
        bars(c);var y=topRow(c);
        var bw=wd?u*.4:W*.5,bill=[];[[S.rol1,S.orador],[S.rol2,S.orador2]].forEach(function(q,i){if(!q[1]||!q[1].trim())return;
          var nm=up(q[1]).split(' '),half=Math.ceil(nm.length/2),l1=nm.length>2?nm.slice(0,half).join(' '):nm[0],l2=nm.length>2?nm.slice(half).join(' '):nm.slice(1).join(' ');
          bill.push(gap(i&&bill.length?c.z.big*.7:0),monoLine(c,up(q[0]),c.z.mono*.95,TH.lab,'left',bw),gap(6),lineIt(c,TH.disp,c.z.big*.82,l1,TH.fg,'left',TH.dispLs,bw),l2?gap(c.z.big*.08):null,l2?lineIt(c,TH.disp,c.z.big*.82,l2,TH.fg,'left',TH.dispLs,bw):null)});
        stackDown(c,[gap(wd?c.z.big*.9:c.z.big*1.1)].concat(bill),y,c.sf.l,bw);
        var tw=wd?u*.5:W,when=[S.date,S.hora].filter(function(t){return t&&t.trim()}).join(' · ');
        var foot=when||c.g.sym?{h:c.z.big*.9,draw:function(top,X,W2){var sg=sigIt(c,'right'),sw=sg?sg.w+24:0;if(when)T(c,TH.disp,fitPx(c,TH.disp,up(when),W2-sw,c.z.big*.78,8,0),up(when),X,top+c.z.big*.7,TH.fg,'left',0);if(sg)sg.draw(top+c.z.big*.9/2-sg.h/2,X,W2)}}:null;
        var cred=S.linea&&S.linea.trim()?{h:c.z.mono*1.9,draw:function(top,X,W2){x.fillStyle=rgba('244,248,238',.25);x.fillRect(X*s,top*s,W2*s,Math.max(1,.6*s));monoLine(c,up(S.linea),c.z.mono*.78,TH.fg2,'left',W2).draw(top+c.z.mono*.75,X,W2)}}:null;
        stack(c,[monoLine(c,up(S.sub),c.z.mono,TH.lab,'left',tw),gap(10),bigTitle(c,{maxW:tw,cap:c.z.title*(wd?2:2.2),align:'left',lh:.86,emColor:TH.strict?TH.lab:TH.acc}),gap(16),cred,gap(cred?12:0),foot],bottomOf(c),c.sf.l,wd?tw:W);
      }},
    programa:{name:'Programa',desc:'Foto, título y la agenda de la semana en cuadrícula',fields:['title','linea','date','agenda','firma'],g:{bars:'abajo',sym:true,logo:true,ref:true,sombra:.9},
      area:function(f){var u=FMT[f].u,uh=FMT[f].H/FMT[f].W*u;return u>uh*1.2?[0,0,u*.46,uh]:[0,0,u,uh*(f==='historia'?.5:.48)]},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),x=c.x,s=c.s,a=c.area;
        if(wd){x.fillStyle=grad(x,(a[2]-140)*s,0,a[2]*s,0,[[0,'rgba('+TH.sh+',0)'],[1,'rgba('+TH.sh+',1)']]);x.fillRect((a[2]-140)*s,0,141*s,c.Hpx);shadeT(c,c.sf.t+80,.7*c.sh)}
        else{x.fillStyle=grad(x,0,(a[3]*.45)*s,0,a[3]*s,[[0,'rgba('+TH.sh+',0)'],[1,'rgba('+TH.sh+',1)']]);x.fillRect(0,a[3]*.45*s,c.Wpx,a[3]*.55*s+1);shadeT(c,c.sf.t+80,.75*c.sh)}
        bars(c);topRow(c);
        var X=wd?a[2]+20:c.sf.l,W=wd?u-c.sf.r-X:u-c.sf.l-c.sf.r,rows=agendaOf(),cw=W/2,mp=c.z.mono,tp=c.z.big*.78;
        /* cuadrícula de 2 columnas; cada celda: día, nombre y hora */
        function tpOf(r){var tt=TH.upper?up(r.t):r.t,lw=tt.split(/\s+/).reduce(function(a,w){return Math.max(a,TW(c,TH.disp,tp,w,0))},0);return lw>cw-22?tp*(cw-22)/lw*.97:tp}
        function cellH(r){var p2=tpOf(r);x.font=F(TH.disp,p2*s);var L=wrap(x,TH.upper?up(r.t):r.t,(cw-22)*s);return mp+8+L.length*p2*.95+(r.h?6+mp*1.25:0)+30}
        var RH=[];for(var i=0;i<rows.length;i+=2)RH.push(Math.max(cellH(rows[i]),rows[i+1]?cellH(rows[i+1]):0));
        var gridH=RH.reduce(function(p,b){return p+b},0),line=TH.fg;
        var grid=rows.length?{h:gridH,draw:function(top,X2,W2){var y0=top;x.fillStyle='rgba('+TH.sh+',.5)';x.fillRect(X2*s,top*s,W2*s,gridH*s);x.fillStyle=line;x.fillRect(X2*s,top*s,W2*s,Math.max(1,1.1*s));
          RH.forEach(function(hh,ri){[0,1].forEach(function(ci){var r=rows[ri*2+ci];if(!r)return;var cx=X2+ci*cw+(ci?14:0),ww=cw-22;
            monoLine(c,up(r.d),mp*.95,TH.lab,'left',ww).draw(y0+14,cx,ww);var tt=TH.upper?up(r.t):r.t,p2=tpOf(r);x.font=F(TH.disp,p2*s);var L=wrap(x,tt,ww*s);
            L.forEach(function(l,li){T(c,TH.disp,p2,l,cx,y0+14+mp+8+p2*.78+li*p2*.95,TH.fg,'left',0)});
            if(r.h)T(c,'400 PX '+TH.bodyF,mp*1.15,r.h,cx,y0+14+mp+8+L.length*p2*.95+6+mp,rgba('244,248,238',.85),'left',0)});
            if(rows[ri*2+1]){x.fillStyle=line;x.fillRect((X2+cw)*s,y0*s,Math.max(1,1.1*s),hh*s)}
            y0+=hh;x.fillStyle=line;x.fillRect(X2*s,y0*s,W2*s,Math.max(1,1.1*s))})}}:null;
        var tag=S.date&&S.date.trim()?{h:mp*2.6,draw:function(top,X2,W2){var t='[ '+up(S.date.replace(/^\[\s*|\s*\]$/g,''))+' ]',w=TW(c,TH.monoF,mp*1.3,t,.14)+30,x0=wd?X2:X2+W2/2-w/2;x.fillStyle=TH.fg;x.fillRect(x0*s,top*s,w*s,mp*2.6*s);T(c,TH.monoF,mp*1.3,t,x0+15,top+mp*1.75,TH.bg,'left',.14)}}:null;
        var al=wd?'left':'center',head=[c.g.sym&&!wd?symIt(c,c.z.title*1.35):null,gap(c.g.sym&&!wd?14:0),bigTitle(c,{maxW:W,cap:c.z.title*(wd?1.2:1.4),align:al,lh:.9,emColor:TH.strict?TH.lab:TH.acc}),gap(10),monoLine(c,up(S.linea),mp*.95,TH.fg,al,W),gap(14),tag];
        var bot=bottomOf(c);if(grid){grid.draw(bot-gridH,X,W);bot-=gridH+(wd?28:22)}
        stack(c,head,bot,X,W);
      }},
    aniversario:{name:'Aniversario',desc:'Número gigante, título y el versículo',noPhoto:true,ownPhoto:true,fields:['num','numsub','title','sub','verse','ref','firma'],g:{bars:'abajo',sym:true,logo:true,ref:true,sombra:0},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),x=c.x,s=c.s,W=u-c.sf.l-c.sf.r;
        if(c.photo){x.save();x.globalAlpha=.16;x.drawImage(c.photo,0,0,c.Wpx,c.Hpx);x.restore()}
        glow(c,wd?u*.2:u*.3,uh*.35,Math.max(u,uh)*.55,.55);grain(c,.06);bars(c);topRow(c);
        var col=TH.strict?TH.lab:TH.acc,lw=wd?u*.38:W,n=String(S.num||'').trim();
        var head=[n?lineIt(c,TH.disp,Math.min(c.z.title*(wd?4.6:4.4),uh*.3),n,col,'left',-.04,lw):null,gap(n?8:0),S.numsub?lineIt(c,TH.disp,c.z.big*1.05,up(S.numsub),col,'left',0,lw):null,gap(22),
          bigTitle(c,{maxW:lw,cap:c.z.title*(wd?1.3:1.25),align:'left',lh:.9,emColor:TH.strict?TH.lab:TH.acc}),gap(10),monoLine(c,up(S.sub),c.z.mono*1.05,'rgba(244,248,238,.85)','left',lw)];
        var vp=c.z.verse*(wd?1.25:1.15),vw=wd?u-c.sf.r-(c.sf.l+lw+60)-24:W-24;
        var vt=linesIt(c,'400 PX '+TH.bodyF,vp,vp*1.42,TH.fg,S.verse,vw,'left');
        var verse=vt?{h:vt.h+c.z.mono*2.4+16,draw:function(top,X,W2){x.fillStyle=TH.strict?TH.hi:TH.acc;x.fillRect(X*s,top*s,2.5*s,(vt.h+c.z.mono*2.4+16)*s);monoLine(c,S.ref,c.z.mono*.9,TH.lab,'left',W2-24).draw(top+8,X+20,W2-24);vt.draw(top+c.z.mono*2.2+8,X+20,W2-24)}}:null;
        var foot=sigIt(c,'right'),fb=bottomOf(c);if(foot)foot.draw(fb-foot.h,c.sf.l,W);
        var room=fb-(foot?foot.h+20:0),top0=c.sf.t+c.z.logo;
        if(wd){var hh=head.filter(Boolean).reduce(function(p,b){return p+b.h},0);stackDown(c,head,top0+(room-top0-hh)/2,c.sf.l,lw);if(verse)stackDown(c,[verse],top0+(room-top0-verse.h)/2,c.sf.l+lw+60,u-c.sf.r-(c.sf.l+lw+60))}
        else{var all=head.concat([gap(30),verse]),h2=all.filter(Boolean).reduce(function(p,b){return p+b.h},0);stackDown(c,all,top0+(room-top0-h2)/2,c.sf.l,W)}
      }},
    simbolo:{name:'Símbolo gigante',desc:'Fondo de color con el símbolo enorme',noPhoto:true,ownPhoto:true,fields:['sub','linea','title','firma','date','hora','place'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:0},
      draw:function(c){var u=c.u,uh=c.uh,wd=wide(c),x=c.x,s=c.s,W=u-c.sf.l-c.sf.r,ink=inkOf();
        x.fillStyle=TH.hi;x.fillRect(0,0,c.Wpx,c.Hpx);grain(c,.05);
        if(c.g.sym){var z=wd?uh*.95:TH.fj?Math.min(u*.6,uh*.42):u*.6;bigSym(c,u-z*(wd?.86:.82),wd?uh*.02:uh*.06,z,ink)}
        var y=logoTop(c,'left',c.sf.t);
        if(S.sub)linesIt(c,TH.monoF,c.z.mono*.95,c.z.mono*1.5,ink,up(S.sub),wd?u*.3:u*.32,'left',.14).draw(y+18,c.sf.l,u*.32);
        var mp=c.z.mono,when=[S.date,S.hora].filter(function(t){return t&&t.trim()}).join(' · '),tw=wd?u*.5:W;
        var whenW=when?TW(c,TH.monoF,mp*1.15,up(when),.14)+28:0,pl=S.place&&S.place.trim()?up(S.place):'',plW=pl?TW(c,TH.monoF,mp,pl,.14):0,rw=wd?tw:W,two=pl&&when&&whenW+plW+24>rw;
        var row={h:mp*2.8+(two?mp*2:0),draw:function(top,X,W2){x.fillStyle=ink;x.fillRect(X*s,(top-12)*s,W2*s,Math.max(1,1.2*s));
          if(when){var t=up(when),wp=fitPx(c,TH.monoF,t,W2-28,mp*1.15,6,.14),w=Math.min(W2,whenW);x.fillStyle=ink;x.fillRect(X*s,(top+6)*s,w*s,mp*2.4*s);T(c,TH.monoF,wp,t,X+14,top+6+mp*1.6,TH.strict?TH.fg:TH.hi,'left',.14)}
          if(pl){if(two)T(c,TH.monoF,fitPx(c,TH.monoF,pl,W2,mp,6,.14),pl,X,top+6+mp*4.3,ink,'left',.14);else T(c,TH.monoF,mp,pl,X+W2,top+6+mp*1.6,ink,'right',.14)}}};
        var firma=plain(S.firma||'');
        stack(c,[monoLine(c,up(S.linea),mp*.95,ink,'left',tw),gap(12),bigTitle(c,{maxW:tw,cap:c.z.title*(wd?2.2:2.5),align:'left',lh:.88,color:TH.strict?TH.fg:TH.onHi,emColor:ink}),gap(12),
          firma?lineIt(c,TH.disp,c.z.big*.85,up(firma),ink,'left',0,tw):null,gap(30),row],bottomOf(c),c.sf.l,wd?tw:W);
      }}
  });
  /* ---------- Diseños de tendencia (dic 2026) ----------
     Bento: cuadrícula modular de bloques de distinto tamaño (foto, título, fecha, símbolo, hora y versículo).
     Boleto: la invitación como un pase de entrada con talón perforado, datos en tabla y código de barras. */
  function box(c,R,fill,line,rad){var x=c.x,s=c.s;rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(rad||0)*s);if(fill){x.fillStyle=fill;x.fill()}if(line){x.strokeStyle=line;x.lineWidth=Math.max(1,1.1*s);x.stroke()}}
  function fitTitle(c,o,maxH){var t=bigTitle(c,o),k=0;while(t&&t.h>maxH&&k++<16){o.cap*=.9;t=bigTitle(c,o)}return t}
  function fitLines(c,font,px,lhK,color,text,maxW,maxH,align){var b=null,k=0;do{b=linesIt(c,font,px,px*lhK,color,text,maxW,align||'left');px*=.92}while(b&&b.h>maxH&&k++<16);return b}
  function coverIm(c,im,R,rad){if(!im)return;var x=c.x,s=c.s,iw=im.width,ih=im.height,r=Math.max(R[2]/iw,R[3]/ih);x.save();rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(rad||0)*s);x.clip();x.imageSmoothingQuality='high';x.drawImage(im,(R[0]+R[2]/2-iw*r/2)*s,(R[1]+R[3]/2-ih*r/2)*s,iw*r*s,ih*r*s);x.restore()}
  function Traw(){var m=MV;MV=null;try{T.apply(null,arguments)}finally{MV=m}}
  function noPh(c,R,col){Traw(c,TH.monoF,c.z.mono,'+ FOTO',R[0]+R[2]/2,R[1]+R[3]/2+c.z.mono*.35,col,'center',.2)}
  /* fecha partida: el número (o la primera palabra) en grande y lo demás en pequeño */
  function dayParts(){var tk=splitTok(S.date).map(up);if(!tk.length)return null;var i=-1;tk.forEach(function(t,j){if(i<0&&/\d/.test(t))i=j});if(i<0)i=0;return {big:tk[i],rest:tk.filter(function(_,j){return j!==i}).join(' ')}}
  function topOf(f,k){return SAFE[f].t+SZ[f].logo*(k||1)*kOf().e+(f==='historia'?18:12)}
  function bentoLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f],g=f==='slide'?10:8,X0=sf.l,Y0=topOf(f),W=u-sf.l-sf.r,H=uh-sf.b-Y0,L={g:g};
    if(u>uh*1.2){var pw=W*.38,rx=X0+pw+g,rw=W-pw-g,cw=(rw-2*g)/3,r0=(H-g)*.52,r1=H-g-r0;
      L.photo=[X0,Y0,pw,H];L.title=[rx,Y0,2*cw+g,r0];L.sym=[rx+2*cw+2*g,Y0,cw,r0];L.date=[rx,Y0+r0+g,cw,r1];L.info=[rx+cw+g,Y0+r0+g,cw,r1];L.verse=[rx+2*cw+2*g,Y0+r0+g,cw,r1]}
    else{var cw2=(W-2*g)/3,hA=(H-2*g)*(f==='historia'?.46:.4),hB=(H-2*g)*.32,hC=H-2*g-hA-hB,ha=(hA-g)/2,iw=(W-g)*.42;
      L.photo=[X0,Y0,2*cw2+g,hA];L.date=[X0+2*cw2+2*g,Y0,cw2,ha];L.sym=[X0+2*cw2+2*g,Y0+ha+g,cw2,ha];L.title=[X0,Y0+hA+g,W,hB];L.info=[X0,Y0+hA+hB+2*g,iw,hC];L.verse=[X0+iw+g,Y0+hA+hB+2*g,W-iw-g,hC]}
    return L}
  function boletoLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f],X0=sf.l,Y0=topOf(f)+4,W=u-sf.l-sf.r,H=uh-sf.b-Y0,v=H>W*1.12,L={v:v,T:[X0,Y0,W,H]};
    if(v){var ph=H*(f==='historia'?.5:.44);L.photo=[X0,Y0,W,ph];L.stub=[X0,Y0+ph,W,H-ph]}
    else{var pw=W*(f==='slide'?.5:.44);L.photo=[X0,Y0,pw,H];L.stub=[X0+pw,Y0,W-pw,H]}
    return L}
  Object.assign(PRESETS,{
    bento:{name:'Bento',desc:'Cuadrícula de bloques: foto, título, fecha y versículo',ownPhoto:true,fields:['sub','title','linea','date','hora','place','verse','ref','firma'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:0},
      area:function(f){return bentoLay(f).photo},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=bentoLay(c.fmt),rad=c.fmt==='slide'?16:14,p=c.fmt==='slide'?16:14,mp=c.z.mono,em=TH.strict?TH.lab:TH.acc;
        glow(c,u*.85,uh*.12,Math.max(u,uh)*.6,.3);grain(c,.05);logoTop(c,'left',c.sf.t);
        /* foto */
        var P=L.photo;if(c.photo)coverIm(c,c.photo,P,rad);else{box(c,P,rgba(TH.glow,.14),TH.line,rad);noPh(c,P,TH.fg2)}
        if(S.sub&&S.sub.trim()){var st=up(S.sub),sp=mp*.9,sw=Math.min(P[2]-2*p,TW(c,TH.monoF,sp,st,.14)+20),sh=sp*2.2;box(c,[P[0]+p*.7,P[1]+p*.7,sw,sh],TH.bg,null,sh/2);T(c,TH.monoF,fitPx(c,TH.monoF,st,sw-20,sp,6,.14),st,P[0]+p*.7+10,P[1]+p*.7+sh/2+sp*.36,TH.fg,'left',.14)}
        /* título sobre papel */
        var R=L.title;box(c,R,TH.paper,null,rad);
        var ln=S.linea&&S.linea.trim()?up(S.linea):'',lnH=ln?mp*2:0;if(ln)T(c,TH.monoF,fitPx(c,TH.monoF,ln,R[2]-2*p,mp*.9,6,.14),ln,R[0]+p,R[1]+p+mp*.8,rgba(TH.inkRGB,.75),'left',.14);
        var t=fitTitle(c,{maxW:R[2]-2*p,cap:c.z.title*(wide(c)?1.5:1.7),align:'left',lh:.9,color:TH.ink,emColor:TH.paperAcc},R[3]-2*p-lnH);if(t)t.draw(R[1]+R[3]-p-t.h,R[0]+p,R[2]-2*p);
        /* fecha en el color del lenguaje */
        R=L.date;box(c,R,TH.hi,null,rad);var dp=dayParts(),on=TH.onHi;
        if(dp){var rp=mp*.9;if(dp.rest)T(c,TH.monoF,fitPx(c,TH.monoF,dp.rest,R[2]-2*p,rp,6,.14),dp.rest,R[0]+p,R[1]+p+rp*.8,on,'left',.14);
          var bp=fitPx(c,TH.disp,dp.big,R[2]-2*p,Math.min(R[3]-2*p-(dp.rest?rp*1.6:0),c.z.title*2.2)/.78,10,TH.dispLs);T(c,TH.disp,bp,dp.big,R[0]+p,R[1]+R[3]-p,on,'left',TH.dispLs)}
        /* símbolo (en Permanecemos es el único amarillo de la pieza) */
        R=L.sym;box(c,R,rgba(TH.glow,.12),TH.line,rad);var fm=up(plain(S.firma||'')),fh=fm?mp*1.8:0;
        if(c.g.sym){var sz=Math.min(R[2],R[3]-fh)*.52;symbol(x,(R[0]+R[2]/2-sz/2)*s,(R[1]+(R[3]-fh)/2-sz/2)*s,sz*s)}
        if(fm)T(c,TH.monoF,fitPx(c,TH.monoF,fm,R[2]-2*p,mp*.85,6,.14),fm,R[0]+R[2]/2,R[1]+R[3]-p*.9,TH.fg2,'center',.14);
        /* hora y lugar */
        R=L.info;box(c,R,rgba(TH.sh,.6),TH.line,rad);var hr=up(S.hora||'').trim(),hp=c.z.big*1.1,y=R[1]+p;
        if(hr){hp=fitPx(c,TH.disp,hr,R[2]-2*p,Math.min(hp,(R[3]-2*p)*.45),8,TH.dispLs);T(c,TH.disp,hp,hr,R[0]+p,y+hp*.78,TH.fg,'left',TH.dispLs);y+=hp*.78+10}
        var pl=fitLines(c,TH.monoF,mp*.95,1.45,TH.fg2,up(S.place||''),R[2]-2*p,R[1]+R[3]-p-y);if(pl)pl.draw(R[1]+R[3]-p-pl.h,R[0]+p,R[2]-2*p);
        /* versículo */
        R=L.verse;box(c,R,rgba(TH.glow,.2),null,rad);var rf=S.ref&&S.ref.trim()?mp*1.9:0;
        var vb=fitLines(c,'500 PX '+TH.bodyF,c.z.verse*1.05,1.32,TH.fg,S.verse,R[2]-2*p,R[3]-2*p-rf);if(vb)vb.draw(R[1]+p,R[0]+p,R[2]-2*p);
        if(rf)monoLine(c,S.ref,mp*.9,em,'left',R[2]-2*p).draw(R[1]+R[3]-p-mp*.9,R[0]+p,R[2]-2*p);
      }},
    boleto:{name:'Boleto',desc:'Pase de entrada con talón perforado y datos en tabla',ownPhoto:true,fields:['sub','title','linea','date','hora','place','firma'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.6},
      area:function(f){return boletoLay(f).photo},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=boletoLay(c.fmt),rad=18,mp=c.z.mono,ink=TH.ink,acc=TH.paperAcc;
        /* fondo: la misma foto, desenfocada y oscura */
        if(c.photo){x.save();try{x.filter='blur('+Math.round(24*s)+'px)'}catch(e){}coverIm(c,c.photo,[-30,-30,u+60,uh+60],0);x.restore();veil(c,.25+.5*c.sh)}
        glow(c,u*.5,L.T[1]+L.T[3]*.4,Math.max(u,uh)*.55,.35);grain(c,.06);logoTop(c,'left',c.sf.t);
        /* el boleto se dibuja en su propia capa para poder perforarlo */
        var lc=document.createElement('canvas');lc.width=c.Wpx;lc.height=c.Hpx;var lx=lc.getContext('2d'),k=Object.assign({},c,{x:lx}),Tk=L.T,P=L.photo,B=L.stub;
        lx.save();rrect(lx,Tk[0]*s,Tk[1]*s,Tk[2]*s,Tk[3]*s,RD_(rad)*s);lx.clip();
        lx.fillStyle=TH.paper;lx.fillRect(Tk[0]*s,Tk[1]*s,Tk[2]*s,Tk[3]*s);grain(k,.07);
        if(c.photo)coverIm(k,c.photo,P,0);else{lx.fillStyle=TH.bg;lx.fillRect(P[0]*s,P[1]*s,P[2]*s,P[3]*s);box(k,P,rgba(TH.glow,.16),null,0);noPh(k,P,TH.fg2)}
        /* sello sobre la foto */
        var pad=L.v?20:18;if(S.sub&&S.sub.trim()){var st=up(S.sub),sp=mp*.9,sw=Math.min(P[2]-2*pad-(c.g.sym?40:0),TW(c,TH.monoF,sp,st,.14)+22),sh=sp*2.3;
          lx.fillStyle=TH.hi;lx.fillRect((P[0]+pad)*s,(P[1]+pad)*s,sw*s,sh*s);T(k,TH.monoF,fitPx(c,TH.monoF,st,sw-22,sp,6,.14),st,P[0]+pad+11,P[1]+pad+sh/2+sp*.36,TH.onHi,'left',.14)}
        if(c.g.sym){var sz=Math.min(P[2],P[3])*.13;symbol(lx,(P[0]+P[2]-pad-sz)*s,(P[1]+pad)*s,sz*s)}
        /* talón */
        var X=B[0]+pad+(L.v?0:10),W=B[2]-2*pad-(L.v?0:10),top=B[1]+pad+(L.v?8:0),bot=B[1]+B[3]-pad;
        var bh=Math.max(26,Math.min(44,B[3]*.12)),fm=up(plain(S.firma||'')),bar={h:bh,draw:function(t0,X2,W2){var bw=fm?W2*.58:W2,r=11,xx=X2;lx.fillStyle=ink;
            while(xx<X2+bw){r=(r*16807)%2147483647;var w=(1+r%4)*.9;r=(r*16807)%2147483647;if(xx+w<=X2+bw)lx.fillRect(xx*s,t0*s,w*s,bh*s);xx+=w+1+(r%3)*.9}
            if(fm)T(k,TH.monoF,fitPx(c,TH.monoF,fm,W2-bw-12,mp*.85,6,.14),fm,X2+W2,t0+bh-2,ink,'right',.14)}};
        var cells=[['FECHA',S.date],['HORA',S.hora],['LUGAR',S.place]].filter(function(q){return q[1]&&q[1].trim()}).map(function(q){return [q[0],up(q[1].replace(/^\[\s*|\s*\]$/g,''))]});
        var cols=W>=330?cells.length:Math.min(2,cells.length),vp=c.z.big*.62,lp=mp*.8,rowH=lp+8+vp*1.05+12,rows=cols?Math.ceil(cells.length/cols):0;
        var table={h:rows*rowH,draw:function(t0,X2,W2){cells.forEach(function(q,i){var r=Math.floor(i/cols),cI=i%cols,last=r===rows-1&&cells.length%cols,n=last?cells.length%cols:cols,cw=W2/n,cx=X2+cI*cw,y0=t0+r*rowH;
            lx.fillStyle=rgba(TH.inkRGB,.25);lx.fillRect(X2*s,y0*s,W2*s,Math.max(1,s));if(cI)lx.fillRect((cx-8)*s,(y0+6)*s,Math.max(1,s),(rowH-12)*s);
            T(k,TH.monoF,lp,q[0],cx,y0+8+lp*.8,acc,'left',.16);var vv=fitPx(c,'700 PX '+TH.bodyF,q[1],cw-16,vp,6,0);T(k,'700 PX '+TH.bodyF,vv,q[1],cx,y0+8+lp+6+vp*.8,ink,'left',0)})}};
        var lineaB=S.linea&&S.linea.trim()?lineIt(k,TH.monoF,mp*.9,up(S.linea),rgba(TH.inkRGB,.75),'left',.14,W):null;
        var lowH=table.h+(rows?14:0)+bh,room=bot-top-lowH-(lineaB?lineaB.h+12:0)-14;
        var tt=fitTitle(k,{maxW:W,cap:c.z.title*(L.v?1.9:1.6),align:'left',lh:.9,color:ink,emColor:acc},room);
        /* título y línea al centro del espacio libre del talón */
        var blk=[tt,gap(lineaB?12:0),lineaB],bH=blk.filter(Boolean).reduce(function(a,b){return a+b.h},0);stackDown(k,blk,top+Math.max(0,(room-bH)/2),X,W);
        if(rows)table.draw(bot-bh-14-table.h,X,W);bar.draw(bot-bh,X,W);
        lx.restore();
        /* perforación: muescas y línea punteada */
        lx.save();lx.globalCompositeOperation='destination-out';var nr=L.v?14:12;lx.beginPath();
        if(L.v){lx.arc(Tk[0]*s,B[1]*s,nr*s,0,7);lx.arc((Tk[0]+Tk[2])*s,B[1]*s,nr*s,0,7)}else{lx.arc(B[0]*s,Tk[1]*s,nr*s,0,7);lx.moveTo(B[0]*s,(Tk[1]+Tk[3])*s);lx.arc(B[0]*s,(Tk[1]+Tk[3])*s,nr*s,0,7)}lx.fill();lx.restore();
        lx.save();lx.strokeStyle=rgba(TH.inkRGB,.45);lx.lineWidth=Math.max(1,1.4*s);lx.setLineDash([5*s,5*s]);lx.beginPath();
        if(L.v){lx.moveTo((Tk[0]+nr+6)*s,B[1]*s);lx.lineTo((Tk[0]+Tk[2]-nr-6)*s,B[1]*s)}else{lx.moveTo(B[0]*s,(Tk[1]+nr+6)*s);lx.lineTo(B[0]*s,(Tk[1]+Tk[3]-nr-6)*s)}lx.stroke();lx.restore();
        x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=30*s;x.shadowOffsetY=10*s;x.drawImage(lc,0,0);x.restore();
      }}
  });

  /* ---------- Navidad y fin de año (dic 2026) ----------
     Tendencias de la temporada: luz de velas con bokeh cálido, impresión riso (tramas de puntos y dos tintas un poco corridas),
     cuenta regresiva con el año gigante y confeti, y tarjeta postal hecha a mano (polaroid, sello y estrellas).
     Igual que los demás: colores y letras salen del lenguaje elegido (TH) y se acomodan a cualquier formato. */
  function rnd(seed){var r=seed||7;return function(){r=(r*16807)%2147483647;return (r%10000)/10000}}
  function starPath(x,cx,cy,R,r,n){n=n||8;x.beginPath();for(var i=0;i<n*2;i++){var a=-Math.PI/2+i*Math.PI/n,rr=i%2?r:R;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.closePath()}
  function dots(col,step,rad){var c=document.createElement('canvas');c.width=c.height=Math.max(2,Math.round(step));var x=c.getContext('2d');x.fillStyle=col;x.beginPath();x.arc(step/2,step/2,Math.max(.6,rad),0,7);x.fill();return c}
  function whenOf(){return [S.date,S.hora].filter(function(t){return t&&String(t).trim()}).join(' · ')}
  function ruleIt(c,w){return {k:'adorno',h:14,draw:function(top,X,W){var x=c.x,s=c.s,cx=X+W/2,y=top+7;x.fillStyle=rgba(TH.glow,.7);x.fillRect((cx-w/2)*s,y*s,(w/2-12)*s,Math.max(1,s));x.fillRect((cx+12)*s,y*s,(w/2-12)*s,Math.max(1,s));
    x.fillStyle=TH.strict?TH.lab:TH.acc;if(TH.strict)x.fillRect((cx-4)*s,(y-4)*s,8*s,8*s);else{starPath(x,cx*s,y*s,7*s,2.6*s,4);x.fill()}}}}
  function risoLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f];if(u>uh*1.2)return {w:true,photo:[0,0,u*.46,uh]};return {w:false,photo:[0,0,u,uh*(f==='historia'?.5:.47)]}}
  function postalLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f],Y0=topOf(f)+6,W=u-sf.l-sf.r;
    if(u>uh*1.2){var pw=Math.min(uh*.62,W*.4);return {w:true,photo:[sf.l+18,Y0+10,pw,pw*1.08]}}
    var pw2=W*(f==='historia'?.7:.56);return {w:false,photo:[sf.l+(W-pw2)/2,Y0+(f==='historia'?24:8),pw2,pw2*(f==='historia'?1.02:.8)]}}
  Object.assign(PRESETS,{
    velas:{name:'Luz de velas',desc:'Nochebuena: foto cálida con luces desenfocadas',cat:'navidad',fields:['sub','title','date','hora','place'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.9},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,W=u-c.sf.l-c.sf.r,wd=wide(c),R=rnd(11),i;
        veil(c,.28+.3*c.sh);shadeB(c,uh*.62,.96*c.sh);shadeT(c,c.sf.t+110,.7*c.sh);
        /* luces desenfocadas (bokeh) */
        x.save();x.globalCompositeOperation='screen';
        for(i=0;i<30;i++){var bx=R()*u,by=uh*(.08+R()*.62),br=(6+R()*R()*36)*(wd?1.1:1),a=.18+R()*.42,g=x.createRadialGradient(bx*s,by*s,0,bx*s,by*s,br*s);
          g.addColorStop(0,rgba(TH.glow,a));g.addColorStop(.55,rgba(TH.glow,a*.55));g.addColorStop(1,rgba(TH.glow,0));x.fillStyle=g;x.beginPath();x.arc(bx*s,by*s,br*s,0,7);x.fill()}
        x.restore();glow(c,u*.5,uh*.7,Math.max(u,uh)*.5,.32);grain(c,.05);
        logoTop(c,'center',c.sf.t);
        var mw=wd?u*.6:W,mp=c.z.mono,pl=S.place&&S.place.trim()?up(S.place):'';
        stack(c,[monoLine(c,up(S.sub),mp,TH.fg2,'center',mw),gap(14),bigTitle(c,{maxW:mw,cap:c.z.title*(wd?1.5:1.65),align:'center',lh:.92}),gap(18),ruleIt(c,Math.min(mw,220)),gap(16),
          monoLine(c,up(whenOf()),mp*1.1,TH.strict?TH.lab:TH.acc,'center',mw),gap(8),pl?monoLine(c,pl,mp*.95,TH.fg2,'center',mw):null],bottomOf(c),c.sf.l+(W-mw)/2,mw);
      }},
    riso:{name:'Estrella riso',desc:'Impresión de dos tintas con tramas de puntos',cat:'navidad',ownPhoto:true,fields:['sub','title','linea','date','hora','place'],g:{bars:'no',sym:false,logo:true,ref:false,sombra:.3},
      area:function(f){return risoLay(f).photo},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=risoLay(c.fmt),P=L.photo,mp=c.z.mono;
        paper(c);
        /* foto en una tinta: gris y multiplicada sobre el color del lenguaje, con trama */
        x.save();x.beginPath();x.rect(P[0]*s,P[1]*s,P[2]*s,P[3]*s);x.clip();x.fillStyle=TH.hi;x.fillRect(P[0]*s,P[1]*s,P[2]*s,P[3]*s);
        if(c.photo){x.globalCompositeOperation='multiply';try{x.filter='grayscale(1) contrast(1.35) brightness(1.08)'}catch(e){}x.drawImage(c.photo,P[0]*s,P[1]*s,P[2]*s,P[3]*s);try{x.filter='none'}catch(e){}}
        x.globalCompositeOperation='source-over';x.globalAlpha=.22;x.fillStyle=x.createPattern(dots(TH.ink,7*s,1.4*s),'repeat');x.fillRect(P[0]*s,P[1]*s,P[2]*s,P[3]*s);x.restore();
        /* orilla de la foto cortada en zigzag (como papel) */
        if(!L.w&&!TH.strict){x.fillStyle=TH.paper;x.beginPath();var y0=P[1]+P[3],st=14;x.moveTo(0,(y0+2)*s);for(var zx=0;zx<=u+st;zx+=st)x.lineTo(zx*s,(y0-((zx/st)%2?7:0))*s);x.lineTo(u*s,(y0+20)*s);x.lineTo(0,(y0+20)*s);x.closePath();x.fill()}
        /* la estrella: dos tintas un poco corridas, con trama */
        var cx=L.w?P[2]:u*.74,cy=L.w?uh*.2:P[1]+P[3],Rr=L.w?uh*.15:u*.2;
        x.save();x.globalCompositeOperation='multiply';x.fillStyle=TH.paperAcc;starPath(x,(cx+5)*s,(cy+4)*s,Rr*s,Rr*.36*s,8);x.fill();
        x.fillStyle=x.createPattern(dots(TH.hi,6*s,2.2*s),'repeat');starPath(x,cx*s,cy*s,Rr*s,Rr*.36*s,8);x.fill();x.restore();
        grain(c,.1);logoTop(c,'left',c.sf.t);
        var X=L.w?P[0]+P[2]+44:c.sf.l,W=L.w?u-c.sf.r-X:u-c.sf.l-c.sf.r,top=L.w?uh*.4:P[1]+P[3]+Rr*1.05,ink=TH.ink;
        var pl=S.place&&S.place.trim()?up(S.place):'';
        var items=[monoLine(c,up(S.sub),mp,TH.paperAcc,'left',W),gap(10),bigTitle(c,{maxW:W,cap:c.z.title*(L.w?1.5:1.55),align:'left',lh:.9,color:ink,emColor:TH.paperAcc}),gap(8),monoLine(c,up(S.linea),mp*.95,rgba(TH.inkRGB,.75),'left',W)];
        var hh=items.filter(Boolean).reduce(function(a,b){return a+b.h},0),bot=uh-c.sf.b;
        stackDown(c,items,Math.min(top,bot-hh-mp*4.4),X,W);
        var row={k:'fecha',h:mp*2.6,draw:function(t0,X2,W2){var w=up(whenOf()),wp=w?fitPx(c,TH.monoF,w,W2*.62,mp*1.05,6,.14):0;x.fillStyle=ink;x.fillRect(X2*s,t0*s,W2*s,Math.max(1,1.2*s));
          if(w)T(c,TH.monoF,wp,w,X2,t0+mp*1.9,ink,'left',.14);if(pl)T(c,TH.monoF,fitPx(c,TH.monoF,pl,W2*.36,mp*.9,6,.14),pl,X2+W2,t0+mp*1.9,rgba(TH.inkRGB,.75),'right',.14)}};
        stack(c,[row],bot,X,W);
      }},
    anonuevo:{name:'Año nuevo',desc:'Fin de año: el año gigante con confeti',cat:'navidad',fields:['sub','title','anio','date','hora','place'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.95},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,W=u-c.sf.l-c.sf.r,wd=wide(c),R=rnd(5),i,mp=c.z.mono,acc=TH.strict?TH.lab:TH.acc;
        veil(c,.42+.35*c.sh);shadeB(c,uh*.5,.9*c.sh);glow(c,u*.5,uh*.45,Math.max(u,uh)*.55,.4);
        /* confeti: cuadritos y tiras del color del lenguaje y blanco */
        var cols=[acc,TH.fg,rgba(TH.glow,.9)];x.save();
        for(i=0;i<70;i++){var cx=R()*u,cy=R()*uh,sz=2+R()*6,a=tilt(R()*6.28);if(Math.abs(cx-u/2)<u*.3&&Math.abs(cy-uh*.45)<uh*.12&&!wd)continue;
          x.globalAlpha=.35+R()*.6;x.fillStyle=cols[i%3];x.save();x.translate(cx*s,cy*s);x.rotate(a);x.fillRect(-sz*s/2,-sz*.45*s/2,sz*s,(i%4?sz*.45:sz)*s);x.restore()}
        x.restore();grain(c,.05);
        logoTop(c,'center',c.sf.t);
        var yr=String(S.anio||'').trim()||String(new Date().getFullYear()+1),yp=fitPx(c,TH.disp,yr,wd?u*.56:W,Math.min(uh*.3,c.z.title*6),20,-.03);
        var year={k:'anio',h:yp*.76,draw:function(top,X,W2){var xx=X+W2/2,b=(top+yp*.76)*s;x.save();x.font=F(TH.disp,yp*s);spaced(x,-.03*yp*s);x.textAlign='center';
          x.shadowColor=rgba(TH.glow,.8);x.shadowBlur=40*s;x.fillStyle=acc;x.fillText(yr,xx*s,b);x.shadowBlur=0;
          x.lineWidth=Math.max(1,1.4*s);x.strokeStyle=rgba('255,255,255',.55);x.strokeText(yr,xx*s,b);spaced(x,0);x.restore()}};
        var mw=wd?u*.62:W,pl=S.place&&S.place.trim()?up(S.place):'';
        var all=[monoLine(c,up(S.sub),mp,TH.fg2,'center',mw),gap(16),year,gap(22),bigTitle(c,{maxW:mw,cap:c.z.title*(wd?1.15:1.3),align:'center',lh:.92}),gap(20),ruleIt(c,Math.min(mw,240)),gap(14),
          monoLine(c,up(whenOf()),mp*1.1,acc,'center',mw),gap(8),pl?monoLine(c,pl,mp*.95,TH.fg2,'center',mw):null];
        var hh=all.filter(Boolean).reduce(function(a,b){return a+b.h},0),t0=c.sf.t+c.z.logo,room=bottomOf(c)-t0;
        stackDown(c,all,t0+Math.max(10,(room-hh)/2),c.sf.l+(W-mw)/2,mw);
      }},
    postal:{name:'Postal navideña',desc:'Foto de polaroid, sello con la fecha y estrellas',cat:'navidad',ownPhoto:true,fields:['sub','title','date','hora','place','firma'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.3},
      area:function(f){return postalLay(f).photo},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=postalLay(c.fmt),P=L.photo,mp=c.z.mono,ink=TH.ink,R=rnd(3),i;
        paper(c);
        /* estrellitas */
        x.save();x.fillStyle=TH.paperAcc;for(i=0;i<16;i++){var sx=R()*u,sy=R()*uh,sr=3+R()*7;x.globalAlpha=.25+R()*.5;if(TH.strict)x.fillRect((sx-sr/3)*s,(sy-sr/3)*s,sr*.66*s,sr*.66*s);else{starPath(x,sx*s,sy*s,sr*s,sr*.38*s,4);x.fill()}}x.restore();
        /* logo sobre una pastilla oscura para que se vea en el papel */
        if(c.g.logo&&c.lg&&c.lg.width){var lh=c.z.logo,lw=c.lg.width*lh/c.lg.height;x.fillStyle=TH.bg;rrect(x,(c.sf.l-10)*s,(c.sf.t-8)*s,(lw+20)*s,(lh+16)*s,RD_(10)*s);x.fill();logoTop(c,'left',c.sf.t)}
        /* polaroid inclinada */
        var a=tilt(-.045),b=14,cx=P[0]+P[2]/2,cy=P[1]+P[3]/2;
        x.save();x.translate(cx*s,cy*s);x.rotate(a);x.translate(-cx*s,-cy*s);
        x.shadowColor='rgba(0,0,0,.28)';x.shadowBlur=22*s;x.shadowOffsetY=8*s;x.fillStyle='#FFFFFF';x.fillRect((P[0]-b)*s,(P[1]-b)*s,(P[2]+2*b)*s,(P[3]+b*4.2)*s);x.shadowColor='transparent';
        if(c.photo)x.drawImage(c.photo,P[0]*s,P[1]*s,P[2]*s,P[3]*s);else{x.fillStyle=rgba(TH.inkRGB,.12);x.fillRect(P[0]*s,P[1]*s,P[2]*s,P[3]*s);Traw(c,TH.monoF,mp,'+ FOTO',cx,cy+mp*.35,rgba(TH.inkRGB,.45),'center',.2)}
        var fm=plain(S.firma||'');if(fm)T(c,TH.serif||TH.disp,mp*1.9,fm,cx,P[1]+P[3]+b*2.6,ink,'center',0);
        /* cinta */
        if(!TH.strict){x.fillStyle=rgba(TH.glow,.45);x.save();x.translate(cx*s,(P[1]-b)*s);x.rotate(.06);x.fillRect(-36*s,-10*s,72*s,20*s);x.restore()}
        x.restore();
        /* sello con la fecha */
        var dp=dayParts(),sr2=L.w?uh*.14:u*.13,sx2=L.w?P[0]+P[2]+b+sr2*.2:P[0]+P[2]+b-sr2*.4,sy2=P[1]+sr2*.35;
        if(dp)grp(x,'sello',[(sx2-sr2)*s,(sy2-sr2)*s,sr2*2*s,sr2*2*s],function(){x.save();x.translate(sx2*s,sy2*s);x.rotate(tilt(.12));x.fillStyle=TH.hi;x.beginPath();if(TH.strict)x.rect(-sr2*s,-sr2*s,sr2*2*s,sr2*2*s);else x.arc(0,0,sr2*s,0,7);x.fill();
          x.strokeStyle=TH.onHi;x.lineWidth=Math.max(1,1.2*s);x.setLineDash([3*s,3*s]);x.beginPath();if(TH.strict)x.rect(-sr2*.84*s,-sr2*.84*s,sr2*1.68*s,sr2*1.68*s);else x.arc(0,0,sr2*.84*s,0,7);x.stroke();x.setLineDash([]);
          var bp=fitPx(c,TH.disp,dp.big,sr2*1.3,sr2*.9,8,0);T(c,TH.disp,bp,dp.big,0,bp*.3,TH.onHi,'center',0);if(dp.rest)T(c,TH.monoF,fitPx(c,TH.monoF,dp.rest,sr2*1.4,mp*.8,5,.12),dp.rest,0,bp*.3+mp*1.5,TH.onHi,'center',.12);x.restore()});
        /* texto */
        var X=L.w?P[0]+P[2]+60:c.sf.l,W=L.w?u-c.sf.r-X:u-c.sf.l-c.sf.r,al=L.w?'left':'center',pl=S.place&&S.place.trim()?up(S.place):'',hr=String(S.hora||'').trim();
        var items=[monoLine(c,up(S.sub),mp,TH.paperAcc,al,W),gap(10),bigTitle(c,{maxW:W,cap:c.z.title*(L.w?1.4:1.3),align:al,lh:.9,color:ink,emColor:TH.paperAcc,em:'font'}),gap(14),
          monoLine(c,up([hr,pl].filter(Boolean).join(' · ')),mp*1.02,rgba(TH.inkRGB,.8),al,W)];
        if(L.w){var hh=items.filter(Boolean).reduce(function(a2,b2){return a2+b2.h},0);stackDown(c,items,Math.max(sy2+sr2+20,(uh-hh)/2),X,W)}
        else{var hh2=items.filter(Boolean).reduce(function(a2,b2){return a2+b2.h},0),below=P[1]+P[3]+b*4.2+(c.fmt==='historia'?34:22);stackDown(c,items,Math.min(below,uh-c.sf.b-hh2),X,W)}
      }}
  });
  /* ---------- Tendencias (dic 2026, segunda tanda) ----------
     Portada de revista: el título como cabecera enorme arriba, la línea de edición y los «titulares» de portada abajo (tendencia editorial / zine).
     Pantalla de bloqueo: la hora del culto como el reloj del celular y notificaciones de vidrio con el evento, el versículo y un recordatorio
     (tendencia de posts que imitan la interfaz del teléfono). Colores y letras salen del lenguaje (TH); en Permanecemos el acento es Destello. */
  function clockParts(){var t=String(S.hora||'').trim(),m=t.match(/^(\d{1,2}(?:[:.]\d{2})?)\s*(.*)$/);return m?{big:m[1].replace('.',':'),rest:up(m[2])}:t?{big:up(t),rest:''}:null}
  function glassCard(c,R,rad){var x=c.x,s=c.s;x.save();rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(rad)*s);x.clip();
    if(c.photo){try{x.filter='blur('+Math.round(16*s)+'px)'}catch(e){}x.drawImage(c.photo,c.area[0]*s,c.area[1]*s,c.area[2]*s,c.area[3]*s);try{x.filter='none'}catch(e){}}
    x.fillStyle=rgba(TH.sh,c.photo?.52:.8);x.fillRect(R[0]*s,R[1]*s,R[2]*s,R[3]*s);x.fillStyle='rgba(255,255,255,.08)';x.fillRect(R[0]*s,R[1]*s,R[2]*s,R[3]*s);x.restore();
    rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(rad)*s);x.strokeStyle=TH.strict?TH.line:'rgba(255,255,255,.2)';x.lineWidth=Math.max(1,s);x.stroke()}
  /* una notificación: o = {app, when, title, body, dot, sym}; W = ancho del cuadro */
  function notiIt(c,o,W){var x=c.x,s=c.s,wd=wide(c),p=wd?14:c.fmt==='historia'?16:13,mp=c.z.mono,ic=Math.round(mp*2.5),tw=W-2*p,rad=c.fmt==='historia'?22:18;
    var tp=c.z.verse*(wd?1.12:1.2),bp=c.z.verse*(wd?.95:1);
    var tb=o.title?linesIt(c,'700 PX '+TH.bodyF,tp,tp*1.18,TH.fg,o.title,tw,'left'):null,bb=o.body?linesIt(c,'400 PX '+TH.bodyF,bp,bp*1.36,TH.fg2,o.body,tw,'left'):null;
    var h=p+ic+(tb||bb?10:0)+(tb?tb.h:0)+(tb&&bb?6:0)+(bb?bb.h:0)+p;
    return {k:'aviso',h:h,draw:function(top,X,W2){var R=[X,top,W2,h];glassCard(c,R,rad);
      var iy=top+p;x.fillStyle=TH.bg;rrect(x,(X+p)*s,iy*s,ic*s,ic*s,RD_(ic*.24)*s);x.fill();
      if(o.sym)symbol(x,(X+p+ic*.18)*s,(iy+ic*.18)*s,ic*.64*s);else{x.fillStyle=TH.strict?TH.lab:TH.acc;x.fillRect((X+p+ic*.34)*s,(iy+ic*.34)*s,ic*.32*s,ic*.32*s)}
      var mid=iy+ic/2+mp*.36,ww=o.when?TW(c,TH.monoF,mp*.9,o.when,.14):0;
      if(o.app)Traw(c,TH.monoF,fitPx(c,TH.monoF,o.app,W2-2*p-ic-ww-34,mp*.95,6,.14),o.app,X+p+ic+10,mid,TH.fg,'left',.14);
      if(o.when)Traw(c,TH.monoF,mp*.9,o.when,X+W2-p,mid,TH.fg2,'right',.14);
      if(o.dot){x.fillStyle=TH.strict?TH.lab:TH.acc;x.beginPath();if(TH.strict)x.rect((X+W2-p-ww-16)*s,(mid-mp*.62)*s,7*s,7*s);else x.arc((X+W2-p-ww-12)*s,(mid-mp*.3)*s,3.6*s,0,7);x.fill()}
      var y=iy+ic+10;if(tb){tb.draw(y,X+p,W2-2*p);y+=tb.h+6}if(bb)bb.draw(y,X+p,W2-2*p)}}}
  Object.assign(PRESETS,{
    revista:{name:'Portada de revista',desc:'El título como cabecera enorme y titulares de portada',cat:'tendencia',fields:['title','sub','linea','orador','date','hora','place','verse','ref'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.85},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,W=u-c.sf.l-c.sf.r,wd=wide(c),mp=c.z.mono,em=TH.strict?TH.lab:TH.acc,X=c.sf.l;
        shadeT(c,uh*(wd?.5:.4),.85*c.sh);shadeB(c,uh*(wd?.6:.5),.92*c.sh);grain(c,.05);
        var y=logoTop(c,'left',c.sf.t)+(c.fmt==='historia'?14:8);
        /* cabecera: el título llena el ancho */
        var mt=fitTitle(c,{maxW:W,cap:c.z.title*(wd?3:3.4),align:'left',lh:.86,emColor:em},uh*(wd?.32:.25));
        /* línea de edición bajo la cabecera */
        var dt=up(S.date||'').trim(),sb=up(S.sub||'').trim();
        var issue=dt||sb?{k:'edicion',h:mp*2.2,draw:function(top,X2,W2){x.fillStyle=TH.fg;x.fillRect(X2*s,top*s,W2*s,Math.max(1,1.2*s));
          var dw=dt?TW(c,TH.monoF,mp*.95,dt,.14):0;if(sb)Traw(c,TH.monoF,fitPx(c,TH.monoF,sb,W2-dw-20,mp*.95,6,.14),sb,X2,top+mp*1.55,TH.fg,'left',.14);
          if(dt)Traw(c,TH.monoF,fitPx(c,TH.monoF,dt,W2*.6,mp*.95,6,.14),dt,X2+W2,top+mp*1.55,em,'right',.14)}}:null;
        var yIss=stackDown(c,[mt,gap(mt?10+mt.lines[mt.lines.length-1].px*.2:0),issue],y,X,W);
        /* titulares de portada abajo a la izquierda */
        var cw=wd?W*.46:W*(c.fmt==='historia'?.86:.74),pl=up(S.place||'').trim(),wh=up(whenOf());
        var or=S.orador&&S.orador.trim()?fitTitle(c,{text:S.orador,maxW:cw,cap:c.z.big*(wd?1.15:1.25),align:'left',lh:.95,up:false},uh*.14):null;
        var vb=S.verse&&S.verse.trim()?fitLines(c,'500 PX '+TH.bodyF,c.z.verse,1.38,TH.body,S.verse,cw,uh*(c.fmt==='cuadrado'?.1:.15)):null;
        var info={k:'datos',h:mp*2.4,draw:function(top,X2,W2){x.fillStyle=TH.fg;x.fillRect(X2*s,top*s,W2*s,Math.max(1,1.2*s));
          var ww=wh?Math.min(TW(c,TH.monoF,mp,wh,.14),W2*.6):0;if(wh)Traw(c,TH.monoF,fitPx(c,TH.monoF,wh,W2*.6,mp,6,.14),wh,X2,top+mp*1.7,TH.fg,'left',.14);
          if(pl)Traw(c,TH.monoF,fitPx(c,TH.monoF,pl,W2-ww-20,mp*.9,6,.14),pl,X2+W2,top+mp*1.7,TH.fg2,'right',.14)}};
        var cover=[monoLine(c,up(S.linea),mp,em,'left',cw),gap(8),or,gap(or?14:0),vb,gap(vb?8:0),vb?monoLine(c,S.ref,mp*.9,TH.fg2,'left',cw):null];
        var bot=bottomOf(c)-info.h-16,hOf=function(L){return L.filter(Boolean).reduce(function(a,q){return a+q.h},0)};
        if(bot-hOf(cover)<yIss+24)cover=cover.slice(0,4);stack(c,cover,bot,X,cw);stack(c,[info],bottomOf(c),X,W);
        /* el símbolo como sello de portada, abajo a la derecha */
        if(c.g.sym){var sz=wd?52:c.fmt==='historia'?58:44,sx=X+W-sz,sy=bot-sz;if(cw<W-sz-16)grp(x,'simbolo',[sx*s,sy*s,sz*s,sz*s],function(){symbol(x,sx*s,sy*s,sz*s)})}
      }},
    aviso:{name:'Pantalla de bloqueo',desc:'La hora como reloj del celular y notificaciones del evento',cat:'tendencia',fields:['sub','title','date','hora','place','linea','verse','ref'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.7},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,W=u-c.sf.l-c.sf.r,wd=wide(c),mp=c.z.mono,X=c.sf.l;
        veil(c,.16*c.sh);shadeT(c,uh*.45,.6*c.sh);shadeB(c,uh*.6,.8*c.sh);
        if(!c.photo)glow(c,u*.5,uh*.35,Math.max(u,uh)*.6,.45);grain(c,.05);
        var y0=logoTop(c,'left',c.sf.t);
        /* reloj */
        var cp=clockParts(),dt=String(S.date||'').trim(),lw=wd?W*.44:W;
        var cap=wd?c.z.title*3.4:c.fmt==='historia'?c.z.title*4.3:c.fmt==='post'?c.z.title*3.3:c.z.title*2.6;
        var clock=cp?(function(){var rw=cp.rest?TW(c,TH.monoF,mp*1.1,cp.rest,.14)+10:0,px=fitPx(c,TH.disp,cp.big,lw-rw-6,cap,20,TH.dispLs);
          return {k:'reloj',h:px*.74,draw:function(top,X2,W2){var bw=TW(c,TH.disp,px,cp.big,TH.dispLs),al=wd?'left':'center',x0=wd?X2:X2+W2/2-(bw+rw)/2;
            T(c,TH.disp,px,cp.big,x0,top+px*.74,TH.fg,'left',TH.dispLs);if(cp.rest)T(c,TH.monoF,mp*1.1,cp.rest,x0+bw+10,top+mp*1.2,TH.fg2,'left',.14)}}})():null;
        var head=[monoLine(c,up(dt),mp*1.05,TH.fg2,wd?'left':'center',lw),gap(dt?10:0),clock];
        /* notificaciones, por prioridad: se quitan las que no caben */
        var nw=wd?W*.5:W,wh=[S.date,S.hora].filter(function(t){return t&&String(t).trim()}).join(' · '),pl=String(S.place||'').trim();
        var list=[notiIt(c,{app:up(S.sub)||'TABER',when:'AHORA',title:plain(S.title),body:[wh,pl].filter(Boolean).join(' · '),dot:true,sym:c.g.sym},nw),
          S.verse&&S.verse.trim()?notiIt(c,{app:'VERSÍCULO',when:up(S.ref||''),body:S.verse,sym:false},nw):null,
          S.linea&&S.linea.trim()?notiIt(c,{app:'RECORDATORIO',when:'HOY',title:S.linea,sym:false},nw):null].filter(Boolean);
        var hh=head.filter(Boolean).reduce(function(a,b){return a+b.h},0),top0=y0+(c.fmt==='historia'?40:wd?0:14),bot=bottomOf(c);
        var room=wd?bot-top0:bot-(top0+hh)-22,used=[],tot=0;list.forEach(function(n,i){var add=n.h+(used.length?10:0);if(i===0||tot+add<=room){used.push(n);tot+=add}});
        var items=[];used.forEach(function(n,i){if(i)items.push(gap(10));items.push(n)});
        if(wd){stackDown(c,head,top0+(bot-top0-hh)/2,X,lw);stackDown(c,items,top0+Math.max(0,(bot-top0-tot)/2),X+W-nw,nw)}
        else{stackDown(c,head,top0,X,W);stack(c,items,bot,X,W)}
      }}
  });
  /* ---------- Tendencias (dic 2026, tercera tanda) ----------
     Foto en las letras: el título gigante hace de ventana y la foto solo se ve dentro de las letras (tipografía sobredimensionada + foto).
     Hoja de contactos: tiras de película con cuadros numerados y uno marcado (nostalgia analógica); el hueco 0 es el cuadro marcado.
     Foto en franjas: una sola foto partida en franjas verticales a distinta altura; la última lleva la fecha. */
  function sumH(L){return L.filter(Boolean).reduce(function(a,b){return a+b.h},0)}
  function bare(t){return String(t||'').replace(/^\s*\[\s*|\s*\]\s*$/g,'').trim()}
  /* dato en mono: si es un poco largo se achica; si es muy largo se parte en renglones en vez de quedar diminuto */
  function monoFit(c,text,px,col,W){text=String(text||'').trim();if(!text)return null;if(TW(c,TH.monoF,px,text,Math.max(.14,TH.monoLs))<=W*1.18)return monoLine(c,text,px,col,'left',W);
    return linesIt(c,TH.monoF,px*.88,px*1.3,col,text,W,'left',.08)}
  /* logo de la iglesia (blanco) sobre papel: va en una pastilla oscura */
  function logoPill(c){if(!c.g.logo||!c.lg||!c.lg.width)return c.sf.t;var x=c.x,s=c.s,lh=c.z.logo,lw=c.lg.width*lh/c.lg.height;
    grp(x,'logo',null,function(){x.fillStyle=TH.bg;rrect(x,c.sf.l*s,(c.sf.t-4)*s,(lw+20)*s,(lh+14)*s,RD_(10)*s);x.fill();x.drawImage(c.lg,(c.sf.l+10)*s,(c.sf.t+3)*s,lw*s,lh*s)});return c.sf.t+lh+10}
  /* parte una palabra larga en pedazos de hasta n letras, siempre entre sílabas (consonante + vocal) */
  function chop(w,n){var L=w.replace(/[^A-ZÁÉÍÓÚÜÑ]/gi,'').length;if(L<=n||L<7)return w;
    var cuts=[],V=/[AEIOUÁÉÍÓÚÜ]/i,parts=Math.ceil(L/n),out=[],from=0,i;
    for(i=2;i<w.length-1;i++){if(V.test(w[i])||!V.test(w[i+1])&&!(/[LR]/i.test(w[i+1])&&/[BCDFGPT]/i.test(w[i])&&V.test(w[i+2]||'')))continue;
      if(/^(CH|LL|RR|[BCFGP]L|[BCDFGPT]R)$/i.test(w[i-1]+w[i]))continue;cuts.push(i)}
    for(var k=1;k<parts;k++){var goal=w.length*k/parts,best=-1;cuts.forEach(function(q){if(q>from+1&&(best<0||Math.abs(q-goal)<Math.abs(best-goal)))best=q});if(best>from){out.push(w.slice(from,best));from=best}}
    out.push(w.slice(from));return out.join('/')}
  /* acomodo del título que más llena el cuadro: prueba con las palabras enteras y partidas */
  function fillTitle(c,o,maxH){
    var raw=up(S.title||'').trim(),best=null,bs=0;if(!plain(raw))return null;
    function make(t){var q=Object.assign({},o,{text:t,cap:maxH/.76,min:6,lh:.88,tildes:true,emF:TH.disp}),b=bigTitle(c,q),k=0;while(b&&b.h>maxH&&k++<60){q.cap*=.94;b=bigTitle(c,q)}return b}
    if(raw.indexOf('/')>=0)return make(raw);
    var ws=raw.split(/\s+/),rows=[];ws.forEach(function(w,i){var last=rows[rows.length-1];if(last&&plain(last).length<=3)rows[rows.length-1]=last+' '+w;else rows.push(w)});
    [99,7,6,5].forEach(function(n){var t=make(rows.map(function(r){return r.split(' ').map(function(w){return chop(w,n)}).join(' ')}).join('/'));if(!t)return;
      var a=t.lines.reduce(function(q,l){return q+l.px*l.px*l.L.reduce(function(z,g){return z+g.t.length},0)},0)*(n===99?1.5:1);if(a>bs*1.08){bs=a;best=t}});
    return best}
  function letrasLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f],Y0=topOf(f)+(f==='historia'?48:f==='slide'?14:46),W=u-sf.l-sf.r,H=uh-sf.b-Y0;
    if(u>uh*1.2)return {w:true,photo:[sf.l,Y0,W*.66,H]};return {w:false,photo:[sf.l,Y0,W,H*(f==='historia'?.7:f==='post'?.7:.64)]}}
  function contactoLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f],wd=u>uh*1.2,rows=wd?3:2,cols=f==='cuadrado'?4:3,Y0=topOf(f)+(wd?6:10),g=7,m=f==='historia'?16:14,X0=wd?u*.46:0,W=u-X0;
    /* la tira sangra por la orilla: los cuadros de los lados salen un poco cortados */
    var fw=(W-g*2)/(wd?2.72:cols===4?3.6:2.8),fh=fw/1.42,sh=fh+2*m,gp=f==='historia'?12:8,tot=rows*sh+(rows-1)*gp,L={w:wd,X0:X0,W:W,m:m,strips:[],pos:[]};
    if(wd)Y0=(uh-tot)/2;
    for(var r=0;r<rows;r++){var y=Y0+r*(sh+gp),q;L.strips.push([X0,y,W,sh]);for(q=0;q<cols;q++)L.pos.push([X0+W/2+(q-(cols-1)/2)*(fw+g)-fw/2,y+m,fw,fh,r*cols+q])}
    var main=rows===3?4:1;L.pos.unshift(L.pos.splice(main,1)[0]);L.bottom=Y0+tot;
    /* en historias, otra tira de adorno abajo, en la zona que tapan los botones de Instagram */
    if(f==='historia'){var y2=uh-sf.b+44;L.strips.push([X0,y2,W,sh]);for(q=0;q<cols;q++)L.pos.push([X0+W/2+(q-1)*(fw+g)-fw/2,y2+m,fw,fh,rows*cols+q])}
    return L}
  function franjasLay(f){var u=FMT[f].u,uh=uhOf(f),sf=SAFE[f],wd=u>uh*1.2;if(wd)return {w:true,photo:[u*.47,0,u*.53-sf.r,uh]};
    var Y0=topOf(f)+2;return {w:false,photo:[sf.l,Y0,u-sf.l-sf.r,uh*(f==='historia'?.59:f==='post'?.62:.58)-Y0]}}
  Object.assign(PRESETS,{
    letras:{name:'Foto en las letras',desc:'El título gigante con la foto adentro',cat:'tendencia',ownPhoto:true,fields:['title','sub','linea','date','hora','place'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.3},
      area:function(f){return letrasLay(f).photo},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=letrasLay(c.fmt),R=L.photo,mp=c.z.mono,ink=TH.ink,soft=rgba(TH.inkRGB,.78),X=c.sf.l,W=u-c.sf.l-c.sf.r;
        paper(c);logoPill(c);
        var m0=MV;MV=null;var t;try{t=fillTitle(c,{maxW:R[2],align:'left',color:'#000',emColor:'rgba(0,0,0,0)'},R[3])}finally{MV=m0}
        var tH=t?t.h:0,top=L.w?R[1]+(R[3]-tH)/2:R[1]+(c.fmt==='historia'?Math.min(40,(R[3]-tH)*.4):Math.max(0,(R[3]-tH)*.5));
        if(t)stackDown(c,[{k:'titulo',h:tH,draw:function(y,X2,W2){var m=MV;MV=null;try{
          /* las letras recortan la foto; el acento (*así*) la lleva teñida del color del lenguaje */
          var lc=document.createElement('canvas');lc.width=c.Wpx;lc.height=c.Hpx;var lx=lc.getContext('2d'),no='rgba(0,0,0,0)';
          [0,1].forEach(function(em){var q=document.createElement('canvas');q.width=c.Wpx;q.height=c.Hpx;var qx=q.getContext('2d'),ti=fillTitle(Object.assign({},c,{x:qx}),{maxW:R[2],align:'left',color:em?no:'#000',emColor:em?'#000':no},R[3]);ti.draw(y,X2,W2);
            qx.globalCompositeOperation='source-in';
            if(c.photo){if(em)try{qx.filter='grayscale(1) contrast(1.15) brightness(1.25)'}catch(e){}qx.drawImage(c.photo,R[0]*s,R[1]*s,R[2]*s,R[3]*s);try{qx.filter='none'}catch(e){}qx.globalCompositeOperation='source-atop';
              qx.globalAlpha=em?.72:1;qx.fillStyle=em?TH.paperAcc:rgba(TH.inkRGB,.6*c.sh);qx.fillRect(0,0,c.Wpx,c.Hpx)}
            else{qx.fillStyle=em?TH.paperAcc:grad(qx,R[0]*s,y*s,(R[0]+R[2]*.5)*s,(y+tH)*s,[[0,ink],[.55,TH.paperAcc],[1,ink]]);qx.fillRect(0,0,c.Wpx,c.Hpx)}
            lx.drawImage(q,0,0)});
        }finally{MV=m}
          var pd=6*s;x.drawImage(lc,X2*s-pd,y*s-pd,W2*s+pd*2,tH*s+pd*2,X2*s-pd,y*s-pd,W2*s+pd*2,tH*s+pd*2)}}],top,R[0],R[2]);
        var pl=up(S.place||'').trim(),wh=up(whenOf()),sz=c.g.sym?mp*3:0;
        if(L.w){var X3=R[0]+R[2]+36,W3=u-c.sf.r-X3;
          stackDown(c,[monoFit(c,up(S.sub),mp,TH.paperAcc,W3)],c.sf.t+c.z.logo*.35,X3,W3);
          var any=wh||pl,y3=stack(c,[linesIt(c,'700 PX '+TH.bodyF,c.z.big*.8,c.z.big*.95,ink,S.linea,W3,'left'),gap(any?16:0),any&&{k:'adorno',h:14,draw:function(y,X2,W2){x.fillStyle=ink;x.fillRect(X2*s,y*s,W2*s,Math.max(1,1.2*s))}},
            monoLine(c,up(bare(S.date)),mp*1.1,ink,'left',W3),gap(8),monoLine(c,up(S.hora),mp*1.1,ink,'left',W3),gap(8),monoFit(c,pl,mp*.95,soft,W3)],uh-c.sf.b,X3,W3);
          if(sz)symInk(x,(X3+W3-sz)*s,(Math.min(uh*.5,y3-16)-sz)*s,sz*s)}
        else{stackDown(c,[monoLine(c,up(S.sub),mp,TH.paperAcc,'left',W)],R[1]-mp*1.9,X,W);
          var yr=stack(c,[(wh||pl)&&{k:'adorno',h:12,draw:function(y,X2,W2){x.fillStyle=ink;x.fillRect(X2*s,y*s,W2*s,Math.max(1,1.2*s))}},monoLine(c,wh,mp*1.05,ink,'left',W),gap(pl?6:0),monoFit(c,pl,mp*.95,soft,W)],uh-c.sf.b,X,W);
          stack(c,[linesIt(c,'700 PX '+TH.bodyF,c.z.big*.78,c.z.big*.92,ink,S.linea,W-(sz?sz+18:0),'left')],yr-9,X,W);
          if(sz)symInk(x,(X+W-sz)*s,(yr-9-sz)*s,sz*s)}
      }},
    contactos:{name:'Hoja de contactos',desc:'Tiras de película con tus fotos y una marcada',cat:'tendencia',fields:['title','sub','linea','date','hora','place','firma'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.35},
      slots:function(u,uh){var f=u>uh*1.2?'slide':uh>u*1.6?'historia':uh>u*1.1?'post':'cuadrado';return contactoLay(f).pos.map(function(p){return p.slice(0,4)})},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=contactoLay(c.fmt),mp=c.z.mono,acc=TH.strict?TH.lab:TH.acc,X=c.sf.l,W=u-c.sf.l-c.sf.r,ep=Math.min(8.5,L.m*.56);
        glow(c,L.w?u*.7:u*.5,uh*.3,Math.max(u,uh)*.6,.3);
        L.strips.forEach(function(R,r){x.fillStyle='rgba(0,0,0,.72)';x.fillRect(R[0]*s,R[1]*s,R[2]*s,R[3]*s);
          /* perforaciones */
          x.fillStyle=TH.paper;x.globalAlpha=.82;var st=13,off=(r*5)%st;for(var px=R[0]-off;px<R[0]+R[2];px+=st){if(px<R[0])continue;[R[1]+3.4,R[1]+R[3]-3.4-L.m*.36].forEach(function(py){rrect(x,px*s,py*s,6.4*s,L.m*.36*s,RD_(1.6)*s);x.fill()})}x.globalAlpha=1});
        var main=c.p,same=function(i){var q=slotPhoto(main,i);return !q||q===main};
        L.pos.forEach(function(P,i){var im=c.shots[i];x.save();if(L.w){x.beginPath();x.rect(L.X0*s,0,L.W*s,c.Hpx);x.clip()}
          /* con una sola foto, cada cuadro es otra «toma»: el mismo encuadre más cerca o corrido */
          if(im&&i&&!c.cuts&&same(i)){var z=[1,1.5,1.18,1.9,1.35,1.65,1.12,2.1,1.42][i%9],w=im.width/z,hh=im.height/z,fx=[.5,.35,.7,.5,.2,.62,.4,.5,.75][i%9];x.drawImage(im,(im.width-w)*fx,(im.height-hh)*.4,w,hh,P[0]*s,P[1]*s,P[2]*s,P[3]*s)}
          else if(im)shot(c,i,0,0);else{x.fillStyle=rgba(TH.glow,.2);x.fillRect(P[0]*s,P[1]*s,P[2]*s,P[3]*s);Traw(c,TH.monoF,mp*.9,'+ FOTO',P[0]+P[2]/2,P[1]+P[3]/2+mp*.3,TH.fg2,'center',.14)}
          if(i&&c.sh){x.fillStyle='rgba('+TH.sh+','+(.75*c.sh)+')';x.fillRect(P[0]*s,P[1]*s,P[2]*s,P[3]*s)}
          /* número de cuadro */
          var n=String(P[4]+1)+(P[4]%2?'A':''),nx=Math.max(P[0],L.X0)+5;x.fillStyle='rgba(0,0,0,.6)';x.fillRect((nx-2)*s,(P[1]+P[3]-ep-6)*s,(TW(c,TH.monoF,ep,n,.06)+6)*s,(ep+4)*s);Traw(c,TH.monoF,ep,n,nx+1,P[1]+P[3]-4.4,TH.fg,'left',.06);x.restore()});
        grain(c,.06);
        /* el cuadro elegido, marcado como con lápiz de cera */
        var M=L.pos[0];x.save();x.strokeStyle=acc;x.lineWidth=3*s;x.lineCap='round';
        if(TH.strict||TH.flat)x.strokeRect((M[0]-2)*s,(M[1]-2)*s,(M[2]+4)*s,(M[3]+4)*s);
        else{x.beginPath();for(var a=0;a<=13.4;a+=.12){var k=1+.03*Math.sin(a*1.7)+a*.004,ex=(M[0]+M[2]/2+Math.cos(a-2)*M[2]*.55*k)*s,ey=(M[1]+M[3]/2+Math.sin(a-2)*M[3]*.6*k)*s;if(a)x.lineTo(ex,ey);else x.moveTo(ex,ey)}x.stroke()}
        x.restore();
        var y0=logoTop(c,'left',c.sf.t),pl=up(S.place||'').trim(),wh=up(whenOf()),bot=bottomOf(c);
        var tw=L.w?L.X0-X-34:W,sg=sigIt(c,'left');
        var foot=[monoLine(c,wh,mp*1.05,TH.fg,'left',tw),gap(wh&&pl?6:0),monoFit(c,pl,mp*.95,TH.fg2,tw)];
        /* firma: abajo a la derecha si cabe junto a los datos; si no, se queda el símbolo solo */
        if(sg&&!L.w){var ww=Math.max(wh?TW(c,TH.monoF,mp*1.05,wh,Math.max(.14,TH.monoLs)):0,pl?TW(c,TH.monoF,mp*.95,pl,Math.max(.14,TH.monoLs)):0),rw=W-sg.w-18;
          if(ww>rw){var ss=mp*2.6;rw=W-ss-18;symbol(x,(X+W-ss)*s,(bot-ss)*s,ss*s)}else stack(c,[sigIt(c,'right')],bot,X,W);
          foot=[monoLine(c,wh,mp*1.05,TH.fg,'left',rw),gap(wh&&pl?6:0),monoFit(c,pl,mp*.95,TH.fg2,rw)]}
        var fy=stack(c,foot,bot,X,tw)-(c.fmt==='cuadrado'?12:18),ty=L.w?y0+16:L.bottom+(c.fmt==='historia'?22:14);
        var hd=[monoFit(c,up(S.sub),mp*.95,acc,tw),gap(9)],ln=[gap(12),monoFit(c,up(S.linea),mp*.95,TH.fg2,tw)];if(!ln[1])ln=[];
        if(L.w&&sg)hd=[sg,gap(20)].concat(hd);
        var room=fy-ty-sumH(hd)-sumH(ln);if(room<c.z.title*.8&&ln.length){room+=sumH(ln);ln=[]}
        var tt=fitTitle(c,{maxW:tw,cap:c.z.title*(L.w?1.7:2),align:'left',lh:.9,tildes:true,emColor:acc},Math.max(20,room)),blk=hd.concat([tt],ln);
        stackDown(c,blk,L.w?Math.max(ty,(ty+fy-sumH(blk))/2):ty+Math.max(0,(fy-ty-sumH(blk))/2),X,tw);
      }},
    franjas:{name:'Foto en franjas',desc:'La foto partida en franjas y la fecha en la última',cat:'tendencia',ownPhoto:true,fields:['title','sub','linea','date','hora','place','firma'],g:{bars:'no',sym:true,logo:true,ref:false,sombra:.9},
      area:function(f){return franjasLay(f).photo},
      draw:function(c){var u=c.u,uh=c.uh,x=c.x,s=c.s,L=franjasLay(c.fmt),R=L.photo,mp=c.z.mono,em=TH.strict?TH.lab:TH.acc,X=c.sf.l,W=u-c.sf.l-c.sf.r,n=5,g=L.w?9:8,w=(R[2]-g*(n-1))/n;
        glow(c,R[0]+R[2]*.6,R[1]+R[3]*.5,Math.max(u,uh)*.6,.38);
        var A=L.w?[.2,.08,.15,.03,.11]:[.12,.03,.17,.0,.08],B=L.w?[.08,.17,.03,.12,.06]:[.1,.0,.07,.03,.12],last=null,rad=w*.5;
        for(var i=0;i<n;i++){var bx=R[0]+i*(w+g),y0=R[1]+A[i]*R[3],y1=R[1]+R[3]*(1-B[i]);
          if(i===n-1&&bare(S.date)){var dh=w*1.12;last=[bx,y1-dh,w,dh];y1-=dh+g}
          x.save();rrect(x,bx*s,y0*s,w*s,(y1-y0)*s,RD_(rad)*s);x.clip();
          if(c.photo)x.drawImage(c.photo,R[0]*s,R[1]*s,R[2]*s,R[3]*s);
          else{x.fillStyle=grad(x,0,y0*s,0,y1*s,[[0,rgba(TH.grad[1],.95)],[1,rgba(TH.grad[1],.12)]]);x.fillRect(bx*s,y0*s,w*s,(y1-y0)*s)}
          x.restore()}
        if(!c.photo)noPh(c,R,TH.fg);grain(c,.05);
        /* bloque de la fecha: remata la última franja */
        if(last)grp(x,'fecha',null,function(){var on=TH.fj?TH.paperAcc:TH.onHi;x.fillStyle=TH.fj?TH.paper:TH.hi;rrect(x,last[0]*s,last[1]*s,last[2]*s,last[3]*s,RD_(Math.min(20,rad))*s);x.fill();
          var tk=splitTok(bare(S.date)).map(up),j=0;tk.some(function(t,q){if(/\d/.test(t)){j=q;return true}});var big=tk[j],rest=tk.filter(function(_,q){return q!==j}),n0=j,bw=last[2]-14,cx=last[0]+last[2]/2;
          var bp=fitPx(c,TH.disp,big,bw,w*.62,8,TH.dispLs),rp=Math.min.apply(null,[mp*1.05].concat(rest.map(function(t){return fitPx(c,TH.monoF,t,bw,mp*1.05,6,.08)}))),hh=bp*.74+(rest.length?6+rest.length*rp*1.25:0);
          var ty=last[1]+(last[3]-hh)/2;/* en su orden: lo que va antes del número arriba, lo demás abajo */
          var up0=n0?n0*rp*1.25+4:0;T(c,TH.disp,bp,big,cx,ty+up0+bp*.74,on,'center',TH.dispLs);rest.forEach(function(t,q){T(c,TH.monoF,rp,t,cx,q<n0?ty+rp*(.85+q*1.25):ty+up0+bp*.74+5+rp*(.85+(q-n0)*1.25),on,'center',.08)})});
        logoTop(c,'left',c.sf.t);
        var bot=bottomOf(c),tw=L.w?R[0]-X-30:W,pl=up(S.place||'').trim(),hr=up(S.hora||'').trim(),y9=c.sf.t+c.z.logo+20;
        /* hora y lugar en un renglón; si el lugar es largo, baja al siguiente */
        var hw=hr?TW(c,TH.monoF,mp*1.1,hr,.14)+20:0,two=hr&&pl&&TW(c,TH.monoF,mp,pl,.14)>(tw-hw)*1.18,pb=two?monoFit(c,pl,mp*.95,TH.fg2,tw):null;
        var info=hr||pl?{k:'datos',h:mp*2.4+(pb?pb.h+7:0),draw:function(top,X2,W2){x.fillStyle=TH.line;x.fillRect(X2*s,top*s,W2*s,Math.max(1,1.2*s));
          if(hr)Traw(c,TH.monoF,mp*1.1,hr,X2,top+mp*2.1,TH.fg,'left',.14);if(pb)pb.draw(top+mp*2.4+7,X2,W2);
          else if(pl)Traw(c,TH.monoF,fitPx(c,TH.monoF,pl,W2-hw,mp,6,.14),pl,hr?X2+W2:X2,top+mp*2.1,TH.fg2,hr?'right':'left',.14)}}:null;
        var sg=sigIt(c,'left');
        if(L.w){var low=[sg,gap(sg?18:0),info],y1b=stack(c,low,bot,X,tw)-20,hd=[monoFit(c,up(S.sub),mp,em,tw),gap(12)],ln=[gap(14),linesIt(c,'500 PX '+TH.bodyF,c.z.verse*1.1,c.z.verse*1.45,TH.fg2,S.linea,tw,'left')];
          var tt=fitTitle(c,{maxW:tw,cap:c.z.title*1.9,align:'left',lh:.9,tildes:true,emColor:em},y1b-y9-sumH(hd)-sumH(ln)),blk=hd.concat([tt],ln);stackDown(c,blk,y9+Math.max(0,(y1b-y9-sumH(blk))/2),X,tw)}
        else{var yi=stack(c,[info],bot,X,W)-18,ty=R[1]+R[3]+(c.fmt==='historia'?22:12),hd2=[monoLine(c,up(S.sub),mp,em,'left',W-(c.g.sym?mp*2.4+16:0)),gap(10)],ln2=[gap(12),monoFit(c,up(S.linea),mp*.95,TH.fg2,W)];if(!ln2[1])ln2=[];
          var rm=yi-ty-sumH(hd2)-sumH(ln2);if(rm<c.z.title*.8&&ln2.length){rm+=sumH(ln2);ln2=[]}
          var t2=fitTitle(c,{maxW:W,cap:c.z.title*2,align:'left',lh:.9,tildes:true,emColor:em},Math.max(20,rm)),b2=hd2.concat([t2],ln2),y2=ty+Math.max(0,(yi-ty-sumH(b2))/2);
          stackDown(c,b2,y2,X,W);
          if(c.g.sym){var ss=mp*2.4;symbol(x,(X+W-ss)*s,(y2+mp-ss)*s,ss*s)}}
      }}
  });
  var PCATS=[['todos','Todos'],['navidad','Navidad y fin de año'],['basicos','Básicos'],['poster','Póster'],['campana','Campaña'],['tendencia','Tendencia']];
  (function(){var m={basicos:'clasico titulo versiculo frase testimonio evento centro limpia marco',poster:'conferencia degradado invitacion collage papel fantasma escalonado',campana:'invitados programa aniversario simbolo',tendencia:'bento boleto'};
    Object.keys(m).forEach(function(k){m[k].split(' ').forEach(function(p){if(PRESETS[p])PRESETS[p].cat=k})})})();
  var ORDER=['clasico','titulo','versiculo','frase','testimonio','evento','centro','limpia','marco','conferencia','degradado','invitacion','collage','papel','fantasma','escalonado','invitados','programa','aniversario','simbolo','bento','boleto','velas','riso','anonuevo','postal','revista','aviso','letras','contactos','franjas'];
  /* cada bloque de texto, el logo y el símbolo son capas que se pueden mover */
  (function(){
    function W1(f,k){return function(c){return mvIt(c,k,f.apply(null,arguments))}}
    linesIt=W1(linesIt,'texto');richIt=W1(richIt,'frase');titleIt=W1(titleIt,'titulo');symIt=W1(symIt,'simbolo');monoIt=W1(monoIt,'dato');
    tagIt=W1(tagIt,'etiqueta');lineIt=W1(lineIt,'linea');bigTitle=W1(bigTitle,'titulo');sigIt=W1(sigIt,'firma');
    var vI=verseIt;verseIt=function(){var it=vI.apply(null,arguments);if(it)it.k='versiculo';return it};
    var dI=dateIt;dateIt=function(){var it=dI.apply(null,arguments);if(it)it.k='fecha';return it};
    var _T=T;T=function(c,font,px,text,X,Y,color,align,ls){if(!MV||MV.rec){_T.apply(null,arguments);return}
      var w=TW(c,font,px,text,ls),x0=align==='center'?X-w/2:align==='right'?X-w:X;grp(c.x,'texto',[x0*c.s,(Y-px*.8)*c.s,w*c.s,px*c.s],function(){_T(c,font,px,text,X,Y,color,align,ls)})};
    var _sym=symbol;symbol=function(x,X,Y,size){grp(x,'simbolo',[X,Y,size,size],function(){_sym(x,X,Y,size)})};
    var _bs=bigSym;bigSym=function(c,X,Y,size,ink){grp(c.x,'simbolo',[X*c.s,Y*c.s,size*c.s,size*c.s],function(){_bs(c,X,Y,size,ink)})};
    var _lt=logoTop;logoTop=function(c,align,Y,k){var r=Y;grp(c.x,'logo',null,function(){r=_lt(c,align,Y,k)});return r};
  })();

  function uhOf(f){return FMT[f].H/FMT[f].W*FMT[f].u}
  function slotsFor(p,f){var P=PRESETS[presetOf(p)];return P.slots?P.slots(FMT[f].u,uhOf(f)):null}
  /* foto de cada hueco: la elegida en la vista previa (p.sp) o, si no, la actual y las demás en orden */
  function slotPhoto(p,i){var n=p.sp&&p.sp[i];if(n!=null&&photos[n])return photos[n];if(!p.src||!photos.length)return null;var i0=Math.max(0,photos.indexOf(p));return i?photos[(i0+i)%photos.length]:p}
  function areaFor(p,f){var P=PRESETS[presetOf(p)],sl=slotsFor(p,f);return sl?sl[0]:P.area?P.area(f):[0,0,FMT[f].u,uhOf(f)]}
  function photoCanvas(p,area,f,scale,raw){
    var aw=Math.round(area[2]*f.W/f.u*scale),ah=Math.round(area[3]*f.W/f.u*scale),L=look(),dest=L.destello,st=sty(),g=STY[st].grade;
    var lx=st==='permanecemos'?null:PM.lutLook(st);if(lx){L=lx;dest=lx.destello}
    var o={look:L,fx:p.fx,fy:p.fy,zoom:p.zoom||1,aspect:aw/ah,destello:dest,maxSide:Math.max(aw,ah),raw:!!raw||(g!=='pm'&&!lx)};
    if(raw)return PM.bake(p.src,o);
    var k=[st,p.src.length,p.src.slice(-40),p.fx,p.fy,p.zoom||1,aw,ah,dest,JSON.stringify(L),PM.lutName()].join('|');
    if(bakeCache[k])return Promise.resolve(bakeCache[k]);
    var job=PM.bake(p.src,o);
    if(g==='rs')job=job.then(function(cv){return RS.bake(cv.toDataURL('image/jpeg',.92),{look:RS.lookOf({}),fx:.5,fy:.42,aspect:0,maxSide:Math.max(aw,ah)})})
      .then(function(u){return new Promise(function(res){var im=new Image();im.onload=function(){var c2=document.createElement('canvas');c2.width=aw;c2.height=ah;c2.getContext('2d').drawImage(im,0,0,aw,ah);res(c2)};im.src=u})});
    return job.then(function(cv){if(Object.keys(bakeCache).length>(isCar()?48:14))bakeCache={};bakeCache[k]=cv;return cv});
  }
  var FONTQ=['italic 700 40px "Chakra Petch"','italic 700 40px "Space Grotesk"','italic 400 16px Archivo','700 40px "Chakra Petch"','600 16px "Chakra Petch"','800 40px Archivo','400 16px Archivo','500 16px Archivo','700 16px Archivo','italic 400 40px "Instrument Serif"','900 40px Unbounded','400 16px "Space Grotesk"','500 16px "Space Grotesk"','700 16px "Space Grotesk"','500 12px "JetBrains Mono"','800 40px Montserrat','300 40px Montserrat','400 16px Montserrat','500 16px Montserrat','600 16px Montserrat','700 16px Montserrat'];
  function render(scale,p,raw){
    p=p||item();
    var f=FMT[S.fmt],W=Math.round(f.W*scale),H=Math.round(f.H*scale),s=W/f.u,cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d');
    TH=STY[sty()];x.fillStyle=TH.bg;x.fillRect(0,0,W,H);
    var area=areaFor(p,S.fmt),P=PRESETS[presetOf(p)],slots=slotsFor(p,S.fmt),gg=gfx(p);
    /* con varias fotos: la primera es la actual y siguen las demás en orden */
    var sp=slots?slots.map(function(rc,i){var q=slotPhoto(p,i);return q&&q.src?q:null}):null;
    var shots=slots?Promise.all(slots.map(function(rc,i){return sp[i]?photoCanvas(sp[i],rc,f,scale,raw):null})):Promise.resolve(null);
    var cm=P.noPhoto?'':cutMode(gg),cuts=cm&&p.src?(slots?Promise.all(slots.map(function(rc,i){return sp[i]&&!(p.nocut&&p.nocut[i])?cutFor(sp[i],rc,f,scale,gg.mk):null})):cutFor(p,area,f,scale,gg.mk)):null;
    return Promise.all([!slots&&p.src?photoCanvas(p,area,f,scale,raw):Promise.resolve(null),logoImg().then(function(l){return FJP.then(function(){return l})}),document.fonts?Promise.all(FONTQ.map(function(q){return document.fonts.load(q)})):null,shots,cuts]).then(function(r){
      var g=gfx(p),mk=g.mk,one=!slots,cut=r[4]||null,sh=r[3]||[];
      if(cm==='resaltar'&&cut){if(one)r[0]=highlight(r[0],cut,mk);else sh=sh.map(function(im,i){return highlight(im,cut[i],mk)})}
      if(r[0]&&!P.ownPhoto){x.imageSmoothingQuality='high';x.drawImage(r[0],area[0]*s,area[1]*s,area[2]*s,area[3]*s)}
      var c={x:x,s:s,fmt:S.fmt,u:f.u,uh:f.H/f.W*f.u,Wpx:W,Hpx:H,sf:Object.assign({},SAFE[S.fmt]),z:sized(SZ[S.fmt]),ke:kOf().e,g:g,sh:g.sombra==null?1:g.sombra,lg:r[1],p:p,area:area,photo:r[0],slots:slots,shots:sh,cut:cm==='delante'&&one?cut:null,cuts:cm==='delante'&&!one?cut:null,mk:mk};
      if(g.bars==='arriba'&&S.fmt!=='historia')c.sf.t=Math.max(c.sf.t,c.z.bars*.5);
      x.textBaseline='alphabetic';
      var pk=presetOf(p),store=p.mv&&p.mv[pk]||{};
      MV={get:function(k){return store[k]},nk:function(k){return 'u|'+pk+'|'+S.fmt+'|'+k},boxes:[],kc:{},i:-1,ox:0,s:s,car:false};
      try{P.draw(c)}finally{if(p===item())LAYERS={car:false,boxes:MV.boxes,p:p,pk:pk};MV=null}
      /* persona delante de todo el diseño (en Letra fantasma ya va entre las letras y el texto) */
      if(cm==='delante'&&cut&&presetOf(p)!=='fantasma'&&presetOf(p)!=='invitados'){var ol=g.cutLine?10:0;if(one)personAt(c,area,r[0],cut,ol,mk);else slots.forEach(function(R,i){personAt(c,R,sh[i],cut[i],ol,mk)})}
      return cv;
    });
  }
  function later(ms){clearTimeout(renderT);renderT=setTimeout(preview,ms==null?160:ms)}
  var fastBusy=false,fastAgain=false;
  function fastPreview(){
    if(isCar()){later(120);return}
    if(fastBusy){fastAgain=true;return}fastBusy=true;
    var f=FMT[S.fmt],scale=Math.min(1,(S.fmt==='slide'?960:540)/f.W);
    render(scale,null,true).then(function(cv){el.cv.getContext('2d').drawImage(cv,0,0,el.cv.width,el.cv.height)}).catch(function(){}).then(function(){fastBusy=false;if(fastAgain){fastAgain=false;fastPreview()}});
  }
  function preview(){
    if(busy){later(120);return}busy=true;el.state.textContent=photos.length?(sty()==='permanecemos'?'Aplicando Cine Verde y Destello…':'Preparando…'):'';
    if(isCar()){carPreview(false).then(function(){el.state.textContent=''}).catch(function(e){el.state.textContent='No se pudo armar el carrusel.';console.error(e)}).then(function(){busy=false});return}
    var f=FMT[S.fmt],scale=Math.min(1,(S.fmt==='slide'?960:540)/f.W);
    render(scale).then(function(cv){el.cv.width=cv.width;el.cv.height=cv.height;el.cv.getContext('2d').drawImage(cv,0,0);el.state.textContent=''})
      .catch(function(){el.state.textContent='No se pudo procesar la foto.'}).then(function(){busy=false;placeSel()});
  }
  function fileBase(){return ((S.title||'Taber').replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ0-9 ]/g,'').trim()||'Taber')}
  function pngOf(i){
    var p=photos[i==null?cur:i]||item();
    return render(1,p).then(function(cv){return new Promise(function(res){cv.toBlob(function(b){
      res({name:fileBase()+' '+FMT[S.fmt].name.replace(/[^A-Za-z0-9 ]/g,'')+' '+PRESETS[presetOf(p)].name.replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ0-9 ]/g,'')+' '+((i==null?cur:i)+1)+'.png',blob:b})},'image/png')})});
  }
  function saveBlob(b,name){return new Promise(function(res){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();res()},1500)})}
  function download(i){return pngOf(i).then(function(f){return saveBlob(f.blob,f.name)})}
  /* ---------- ZIP: varias imágenes en un solo archivo (más cómodo en el celular) ----------
     Sin compresión, porque las PNG ya vienen comprimidas. Sin librerías. */
  var CRCT=null;
  function crc32(u8){
    if(!CRCT){CRCT=new Uint32Array(256);for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRCT[n]=c>>>0}}
    var r=0xFFFFFFFF;for(var i=0;i<u8.length;i++)r=CRCT[(r^u8[i])&255]^(r>>>8);return (r^0xFFFFFFFF)>>>0;
  }
  function bytesOf(b){return new Promise(function(res,rej){var fr=new FileReader();fr.onload=function(){res(new Uint8Array(fr.result))};fr.onerror=rej;fr.readAsArrayBuffer(b)})}
  function makeZip(files){
    var enc=new TextEncoder(),parts=[],central=[],off=0,used={},now=new Date();
    var tm=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xFFFF,dt=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xFFFF;
    files.forEach(function(f){
      var name=f.name,n=2;while(used[name])name=f.name.replace(/(\.[^.]+)?$/,' ('+(n++)+')$1');used[name]=1;
      /* sin tildes ni ñ dentro del ZIP: el Windows viejo de la iglesia las muestra mal */
      var nm=enc.encode(name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')),d=f.data,crc=crc32(d);
      var L=new DataView(new ArrayBuffer(30));L.setUint32(0,0x04034b50,true);L.setUint16(4,20,true);L.setUint16(6,0x0800,true);L.setUint16(10,tm,true);L.setUint16(12,dt,true);L.setUint32(14,crc,true);L.setUint32(18,d.length,true);L.setUint32(22,d.length,true);L.setUint16(26,nm.length,true);
      var C=new DataView(new ArrayBuffer(46));C.setUint32(0,0x02014b50,true);C.setUint16(4,20,true);C.setUint16(6,20,true);C.setUint16(8,0x0800,true);C.setUint16(12,tm,true);C.setUint16(14,dt,true);C.setUint32(16,crc,true);C.setUint32(20,d.length,true);C.setUint32(24,d.length,true);C.setUint16(28,nm.length,true);C.setUint32(42,off,true);
      parts.push(L.buffer,nm,d);central.push(C.buffer,nm);off+=30+nm.length+d.length;
    });
    var cs=central.reduce(function(a,x){return a+x.byteLength},0),E=new DataView(new ArrayBuffer(22));
    E.setUint32(0,0x06054b50,true);E.setUint16(8,files.length,true);E.setUint16(10,files.length,true);E.setUint32(12,cs,true);E.setUint32(16,off,true);
    return new Blob(parts.concat(central,[E.buffer]),{type:'application/zip'});
  }
  /* list = [{name, blob}] → un .zip descargado */
  function downloadZip(list,name){
    return list.reduce(function(pr,f){return pr.then(function(acc){return bytesOf(f.blob).then(function(u){acc.push({name:f.name,data:u});return acc})})},Promise.resolve([]))
      .then(function(files){return saveBlob(makeZip(files),name+'.zip')});
  }
  function downloadAll(){
    var list=[];
    return photos.reduce(function(pr,_,i){return pr.then(function(){return pngOf(i).then(function(f){list.push(f)})})},Promise.resolve())
      .then(function(){return downloadZip(list,fileBase()+' '+FMT[S.fmt].name.replace(/[^A-Za-z0-9 ]/g,''))}).then(function(){return list.length});
  }


  /* ---------- Recorte de personas ----------
     Usa el mismo recorte de Resplandor (RS.personMask, MediaPipe; necesita internet la primera vez).
     La máscara pasa por el mismo encuadre que la foto (PM.bake en crudo), así cae exacta. Si falla, el diseño sigue sin recorte. */
  var maskRaw={},maskURL={},cutCache={};
  function mkGrow(mk){return mk?{grow:+mk.grow||0,feather:+mk.feather||0}:null}
  function cutFor(p,R,f,scale,mk){
    if(!p||!p.src||!window.RS||!RS.personMask)return Promise.resolve(null);
    var aw=Math.round(R[2]*f.W/f.u*scale),ah=Math.round(R[3]*f.W/f.u*scale),id=p.src.length+'|'+p.src.slice(-40),g=mkGrow(mk),gk=g?g.grow+','+g.feather:'0,0',uk=id+'|'+gk,k=[uk,p.fx,p.fy,p.zoom||1,aw,ah].join('|');
    if(cutCache[k])return cutCache[k];
    if(Object.keys(cutCache).length>60)cutCache={};
    if(!maskRaw[id])maskRaw[id]=RS.personMask(p.src);
    if(!maskURL[uk])maskURL[uk]=maskRaw[id].then(function(m){return (g&&RS.adjustMask?RS.adjustMask(m,g):m).toDataURL('image/png')});
    var pr=maskURL[uk].then(function(u){return PM.bake(u,{fx:p.fx,fy:p.fy,zoom:p.zoom||1,aspect:aw/ah,maxSide:Math.max(aw,ah),raw:true})})
      .then(function(cv){var c2=document.createElement('canvas');c2.width=aw;c2.height=ah;c2.getContext('2d').drawImage(cv,0,0,aw,ah);return c2})
      .catch(function(){delete maskRaw[id];delete maskURL[uk];delete cutCache[k];if(!cutFor.warned){cutFor.warned=true;API.toast('No se pudo recortar a la persona (hace falta internet la primera vez). Va sin recorte.')}return null});
    cutCache[k]=pr;return pr;
  }
  function mixOf(mk){return mk&&mk.mix!=null?Math.max(0,Math.min(1,+mk.mix)):1}
  function modeOf(mk){return mk&&mk.mode&&mk.mode!=='normal'?mk.mode:null}
  /* dibuja solo a la persona en R, con sombra y, si se pide, una línea de contorno separada (como un recorte de papel).
     mk = ajustes de la máscara: mix (fuerza) y mode (modo de mezcla con lo de abajo) */
  function personAt(c,R,im,mask,outline,mk){
    if(!im||!mask)return false;var x=c.x,s=c.s,w=Math.max(1,Math.round(R[2]*s)),hh=Math.max(1,Math.round(R[3]*s)),mix=mixOf(mk),mode=modeOf(mk);
    var t=document.createElement('canvas');t.width=w;t.height=hh;var tx=t.getContext('2d');tx.drawImage(mask,0,0,w,hh);
    if(outline){var o=document.createElement('canvas');o.width=w;o.height=hh;var ox=o.getContext('2d'),r=outline*s,r2=Math.max(0,r-1.8*s),a;
      for(a=0;a<20;a++)ox.drawImage(t,Math.cos(a/20*6.2832)*r,Math.sin(a/20*6.2832)*r);ox.globalCompositeOperation='source-in';ox.fillStyle=TH.lab;ox.fillRect(0,0,w,hh);
      ox.globalCompositeOperation='destination-out';for(a=0;a<20;a++)ox.drawImage(t,Math.cos(a/20*6.2832)*r2,Math.sin(a/20*6.2832)*r2);
      x.save();x.globalAlpha=mix;x.drawImage(o,R[0]*s,R[1]*s);x.restore()}
    tx.globalCompositeOperation='source-in';tx.drawImage(im,0,0,w,hh);
    x.save();x.globalAlpha=mix;if(mode)x.globalCompositeOperation=mode;else{x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=28*s;x.shadowOffsetY=8*s}x.drawImage(t,R[0]*s,R[1]*s);x.restore();return true;
  }
  /* "Resaltar": el fondo de la foto se oscurece y se desenfoca; la persona queda nítida */
  function highlight(im,mask,mk){
    if(!im||!mask)return im;var w=im.width,hh=im.height,c=document.createElement('canvas');c.width=w;c.height=hh;var x=c.getContext('2d');
    if('filter' in x){x.filter='blur('+Math.max(2,Math.round(w/160))+'px) brightness(.5) saturate(.75)';x.drawImage(im,0,0);x.filter='none'}else{x.drawImage(im,0,0);x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,0,w,hh)}
    var t=document.createElement('canvas');t.width=w;t.height=hh;var tx=t.getContext('2d');tx.drawImage(mask,0,0,w,hh);tx.globalCompositeOperation='source-in';tx.drawImage(im,0,0);
    x.globalAlpha=mixOf(mk);var md=modeOf(mk);if(md)x.globalCompositeOperation=md;x.drawImage(t,0,0);return c;
  }
  function cutMode(g){return g.cut===true?'delante':(g.cut||'')}

  /* ---------- Carruseles ----------
     Un carrusel se dibuja como una sola tira (N slides de ancho) y luego se corta en N imágenes.
     La forma grande (cinta, anillo o letra) corre por toda la tira, así se ve continua al deslizar.
     Las fotos se reparten en orden entre los slides. Todo sale de TH: sirve en los tres lenguajes y en todos los formatos. */
  var STYPES={
    portada:{name:'Portada',n:2,desc:'Título grande sobre las fotos'},
    foto:{name:'Foto con contorno',n:1,desc:'Una foto con marco recortado'},
    frase:{name:'Frase',n:1,desc:'Lo que dijo quien predicó'},
    collage:{name:'Collage 2×2',n:4,desc:'Cuatro fotos redondeadas'},
    mosaico:{name:'Mosaico',n:5,desc:'Cinco fotos encimadas'},
    verso:{name:'Versículo',n:1,desc:'La cita bíblica del mensaje'},
    puntos:{name:'Puntos clave',n:0,desc:'Lista numerada de lo que dejó el mensaje'},
    cierre:{name:'Cierre',n:1,desc:'Logo, fecha y redes'},
    tapa:{name:'Portada sobre foto',n:1,desc:'Título grande arriba y una etiqueta en óvalo'},
    dia:{name:'Momento del día',n:2,desc:'Foto completa, hora arriba y una foto pegada en la orilla que cruza al siguiente slide'},
    marco:{name:'Foto enmarcada',n:2,desc:'Una foto encima de otra con texto y cursiva'},
    numero:{name:'Punto numerado',n:1,desc:'Número grande y una idea sobre la foto'},
    leccion:{name:'Panel de color',n:0,desc:'Lección en el color del lenguaje, con orilla de ola que entra al siguiente'},
    paso:{name:'Paso',n:1,desc:'Título y explicación sobre la foto'},
    pregunta:{name:'Cierre con pregunta',n:1,desc:'Título y una pregunta para que comenten'},
    mancha:{name:'Foto en mancha',n:1,desc:'Título y foto recortada en forma orgánica'},
    anotada:{name:'Foto con notas',n:1,desc:'Una foto con etiqueta y flechas a mano'},
    manchas3:{name:'Tres manchas',n:3,desc:'Tres fotos en formas orgánicas con etiquetas'},
    nota:{name:'Nota con cinta',n:1,desc:'Tarjeta de papel pegada con cinta sobre la foto'},
    tira:{name:'Tira de fotos',n:4,desc:'Tira de cabina con tres fotos y título'},
    polaroid:{name:'Polaroid',n:2,desc:'Foto instantánea con pie escrito'},
    cuaderno:{name:'Hoja de cuaderno',n:1,desc:'Papel rayado con clip y una foto pegada'},
    recorte:{name:'Persona recortada',n:1,desc:'La persona recortada sobre papel, con nombre a mano'}
  };
  /* textos que piden los slides nuevos: [etiqueta de frase, etiqueta de nombre] */
  var NEWT={dia:['Texto arriba (en el primer slide, el título)','Texto abajo'],marco:['Texto','Texto en cursiva'],tapa:['Título (vacío = el título general)','Etiqueta en el óvalo'],
    numero:['La idea','Nota chica (opcional)'],paso:['Título del paso','Explicación'],leccion:['Lección','Explicación'],pregunta:['Título','Pregunta'],mancha:['Título','Texto debajo (opcional)'],
    anotada:['Etiqueta en el círculo','Nota con flecha'],manchas3:['Etiquetas (una por renglón, tres)',null],nota:['Título','Texto debajo'],tira:['Título','Texto'],polaroid:['Título','Pie de la foto'],
    cuaderno:['Título','Texto de arriba'],recorte:['Título','Nombre a mano']};
  var NEWD={dia:['08:00','[ empieza el día ]'],marco:['preparación','oración antes del culto'],tapa:['',''],numero:['Orar *antes* de decidir',''],paso:['Agradece','Nombra tres cosas buenas de ayer.'],
    leccion:['Dios no llega tarde','Aunque no lo veamos, Él ya está obrando.'],pregunta:['Y eso fue *solo* un domingo','¿Qué te llevas tú del mensaje? Te leemos.'],mancha:['Conoce *nuestra* iglesia',''],
    anotada:['bienvenida','aquí te recibimos'],manchas3:['cafetería\nalabanza\nniños',''],nota:['3 formas de *orar* esta semana','Para empezar cada día'],tira:['Amigos *de* fe','Diferentes historias, una misma familia.'],
    polaroid:['Momentos','campamento'],cuaderno:['Dos historias, *una* familia','Un poco de nuestro camino.'],recorte:['Un poco *sobre* nosotros','Jóvenes']};
  var CARS={
    resumen:{name:'Resumen del culto',desc:'Portada, fotos, frases y cierre',slides:['portada','foto','collage','frase','mosaico','frase','cierre']},
    predica:{name:'Prédica en frases',desc:'El mensaje en citas',slides:['portada','verso','frase','frase','frase','cierre']},
    claves:{name:'Mensaje en puntos',desc:'Para guardar: versículo, puntos y una frase',slides:['portada','verso','puntos','frase','cierre']},
    evento:{name:'Invitación',desc:'Anunciar un evento con fotos',slides:['portada','foto','collage','cierre']},
    fotos:{name:'Solo fotos',desc:'Galería del culto',slides:['portada','collage','foto','mosaico','foto','cierre']},
    dia:{name:'Un domingo',desc:'Momentos del día con fotos pegadas entre slides',shape:'no',slides:['dia','dia','marco','dia','dia'],
      txt:[['Un *domingo* en Taber','[ casa ]'],['08:00','[ empieza el día ]'],['ensayo','alabanza antes del culto'],['10:00','[ llega la familia ]'],['12:30','[ nos vemos el domingo ]']]},
    lecciones:{name:'Lo que aprendimos',desc:'Portada, panel de color y puntos numerados',shape:'flechas',slides:['tapa','leccion','numero','numero','pregunta'],
      txt:[['3 cosas que *aprendimos* hoy','después del mensaje'],['Dios no llega tarde','Aunque no lo veamos, Él ya está obrando.'],['Orar *antes* de decidir',''],['Servir también es *adorar*',''],['Y eso fue *solo* un domingo','¿Qué te llevas tú del mensaje? Te leemos.']]},
    espacio:{name:'Conoce el lugar',desc:'Fotos en manchas, notas y flechas',shape:'manchas',slides:['mancha','paso','anotada','manchas3','pregunta'],
      txt:[['Conoce *nuestra* iglesia',''],['El lugar donde nos reunimos','Estos son algunos rincones que dan vida a nuestra casa.'],['bienvenida','aquí te recibimos'],['cafetería\nalabanza\nniños',''],['Más que un *edificio*','¿Cuándo nos visitas?']]},
    pasos:{name:'Pasos',desc:'Nota con cinta, pasos sobre foto y destellos',shape:'destello',slides:['nota','paso','paso','paso','pregunta'],
      txt:[['3 formas de *orar* esta semana','Para empezar cada día'],['Agradece','Empieza nombrando tres cosas buenas de ayer.'],['Lee un salmo','Deja que ponga palabras a lo que sientes.'],['Ora por alguien','Escribe un nombre y ora por esa persona.'],['Tu fe se *entrena*','Guárdalo para tu próxima mañana.']]},
    navidad:{name:'Agenda navideña',desc:'Nochebuena, Navidad y fin de año: un slide por culto',cat:'navidad',shape:'destello',slides:['nota','paso','paso','paso','pregunta'],
      txt:[['Diciembre en *Taber*','Cultos de Navidad y fin de año'],['Nochebuena','Jueves 24 · 7:00 p. m. Culto de velas en familia.'],['Navidad','Viernes 25 · 11:00 a. m. Celebramos que Jesús vino.'],['Fin de año','Jueves 31 · 9:00 p. m. Damos gracias y empezamos el año orando.'],['¿Nos *acompañas*?','Invita a tu familia']]},
    album:{name:'Álbum',desc:'Recortes, tira de fotos, polaroid y cuaderno',shape:'papel',slides:['recorte','tira','polaroid','cuaderno','recorte'],
      txt:[['Un poco *sobre* nosotros','Jóvenes'],['Amigos *de* fe','Diferentes historias, una misma familia: reímos, oramos y crecemos juntos.'],['Momentos','campamento'],['Dos historias, *una* familia','Un poco de nuestro camino y lo que compartimos.'],['Más que *amigos*','hermanos']]}
  };
  var CCATS=[['todos','Todos'],['navidad','Navidad y fin de año'],['culto','Después del culto'],['mensaje','Mensaje'],['invitar','Invitar']];
  (function(){var m={culto:'resumen fotos dia album',mensaje:'predica claves lecciones pasos',invitar:'evento espacio'};Object.keys(m).forEach(function(k){m[k].split(' ').forEach(function(p){if(CARS[p])CARS[p].cat=k})})})();
  /* chips de categorías: arriba de la lista de diseños o de carruseles */
  function catChips(list,now,onPick){return h('div',{class:'rd-cats',role:'tablist','aria-label':'Categorías'},list.map(function(c){return h('button',{type:'button',role:'tab',class:'rd-cat','aria-selected':now===c[0]?'true':'false',onclick:function(){onPick(c[0])}},c[1])}))}
  var SHAPES={cinta:'Cinta que cruza los slides',anillo:'Anillos',letra:'Letras gigantes',flechas:'Flechas a mano',manchas:'Manchas con botón',destello:'Destellos',papel:'Papel rasgado',no:'Sin forma'};
  var SHAPE_NEW={flechas:1,manchas:1,destello:1,papel:1};
  function presetSlides(k){var K=CARS[k],n=0;return K.slides.map(function(t,j){return K.txt&&K.txt[j]?fillSl({t:t,frase:K.txt[j][0],nombre:K.txt[j][1]}):newSlide(t,t==='frase'?n++:0)})}
  var FRASES=['El que permanece en Él, *da mucho fruto.*','No estamos solos: *Dios camina con nosotros.*','La fe no es sentir, es *permanecer.*'];
  function newSlide(t,i){return fillSl({t:t,frase:t==='frase'?FRASES[(i||0)%FRASES.length]:'',nombre:t==='frase'?'Nombre de quien predicó':''})}
  var PUNTOS='Permanecer es *quedarse* cuando cuesta.\nDios termina lo que empieza.\nNo caminamos solos: somos *familia*.';
  function fillSl(sl){if(NEWD[sl.t]&&!sl.frase&&!sl.nombre){sl.frase=NEWD[sl.t][0];sl.nombre=NEWD[sl.t][1]}if(sl.t==='frase'&&!sl.frase){sl.frase=FRASES[0];sl.nombre='Nombre de quien predicó'}if(sl.t==='puntos'&&(!sl.nombre||sl.nombre==='Nombre de quien predicó')){sl.frase=sl.frase&&sl.frase.length<40?sl.frase:'Lo que nos llevamos';sl.nombre=PUNTOS}return sl}
  function car(){
    if(!S.car||!S.car.slides||!S.car.slides.length){var n=0;S.car={preset:'resumen',shape:'cinta',fraseBg:'foto',forma:.9,v2:true,slides:CARS.resumen.slides.map(function(t){return newSlide(t,t==='frase'?n++:0)})}}
    if(!S.car.v2){S.car.v2=true;S.car.fraseBg='foto'}
    return S.car;
  }
  /* cada slide puede ir con la persona recortada o con la foto original (null = lo de todo el carrusel) */
  function slCut(sl){return sl&&sl.cut!=null?!!sl.cut:!!car().cut}
  function slMk(sl){return sl&&sl.mk?sl.mk:car().mk}
  function fraseFoto(){return car().fraseBg==='foto'}
  function isCar(){return S.mode==='carrusel'}
  /* huecos de foto de cada slide, en unidades del slide */
  function carSlots(t,u,uh,sf,cut,i,N){
    var wd=u>uh*1.2,m=u*.06;i=i||0;N=N||1;
    if(t==='dia')return i<N-1?[[0,0,u,uh],wd?[u*.84,uh*(i%2?.5:.12),u*.28,uh*.38]:[u*.78,uh*(i%2?.54:.14),u*.42,uh*.3]]:[[0,0,u,uh]];
    if(t==='marco')return [[0,0,u,uh],wd?[u*.3,uh*.1,u*.4,uh*.8]:[u*.16,uh*.12,u*.68,uh*.76]];
    if(t==='tapa'||t==='numero'||t==='paso'||t==='pregunta'||t==='nota')return [[0,0,u,uh]];
    if(t==='leccion')return [];
    if(t==='mancha')return [wd?[u*.5,uh*.12,u*.44,uh*.76]:[u*.04,uh*.44,u*.92,uh*.52]];
    if(t==='anotada')return [[u*.06,uh*.05,u*.88,uh*.9]];
    if(t==='manchas3')return wd?[[u*.04,uh*.14,u*.3,uh*.6],[u*.36,uh*.32,u*.28,uh*.55],[u*.66,uh*.12,u*.3,uh*.62]]:[[u*.04,uh*.1,u*.5,uh*.36],[u*.56,uh*.16,u*.4,uh*.3],[u*.08,uh*.52,u*.86,uh*.4]];
    if(t==='tira'){var sw=wd?u*.15:u*.3,sh=uh*.24,sg=uh*.025,sx=wd?u*.7:u*.62,sy=uh*.1;return [[0,0,u,uh],[sx,sy,sw,sh],[sx,sy+sh+sg,sw,sh],[sx,sy+2*(sh+sg),sw,sh]]}
    if(t==='polaroid')return [[0,0,u,uh],wd?[u*.52,uh*.14,u*.36,uh*.58]:[u*.2,uh*.38,u*.64,uh*.42]];
    if(t==='cuaderno')return [wd?[u*.62,uh*.2,u*.26,uh*.36]:[u*.52,uh*.17,u*.34,uh*.3]];
    if(t==='recorte'){var lst=i===N-1&&N>1;return [wd?(lst?[u*.04,uh*.05,u*.45,uh*.95]:[u*.5,uh*.05,u*.45,uh*.95]):(lst?[0,uh*.32,u*.68,uh*.68]:[u*.3,uh*.3,u*.7,uh*.7])]}
    if(t==='portada')return [[0,0,u,uh],wd?[u*.52,uh*.1,uh*.8,uh*.8]:[u*.5-u*.34,uh*.12,u*.68,u*.68]];
    if(t==='foto')return [(cut==null?car().cut:cut)?(wd?[u*.18,uh*.04,u*.64,uh*.96]:[0,uh*.05,u,uh*.95]):(wd?[u*.3,uh*.08,u*.4,uh*.84]:[u*.12,uh*.07,u*.76,uh*.8])];
    if(t==='frase')return [fraseFoto()?[0,0,u,uh]:wd?[u*.5,0,u*.5,uh]:[u*.16,uh*.42,u*.84,uh*.58]];
    if(t==='collage'){var g=u*.025,w=wd?(u-2*m-3*g)/4:(u-2*m-g)/2,hh=wd?uh*.7:(uh-2*m-g)/2;
      if(wd)return [0,1,2,3].map(function(i){return [m+i*(w+g),uh*.15+(i%2?uh*.06:-uh*.04),w,hh]});
      return [[m,m,w,hh],[m+w+g,m,w,hh],[m,m+hh+g,w,hh],[m+w+g,m+hh+g,w,hh]]}
    if(t==='mosaico'){var mg=u*.05,gg=u*.018,iw=u-2*mg,ih=uh-2*mg;
      if(wd){var bw=(iw-gg)*.5,sw2=(iw-bw-2*gg)/2,sh2=(ih-gg)/2;return [[mg,mg,bw,ih],[mg+bw+gg,mg,sw2,sh2],[mg+bw+2*gg+sw2,mg,sw2,sh2],[mg+bw+gg,mg+sh2+gg,sw2,sh2],[mg+bw+2*gg+sw2,mg+sh2+gg,sw2,sh2]]}
      var bh=(ih-2*gg)*.46,rh=(ih-2*gg-bh)/2,cw=(iw-gg)/2;return [[mg,mg,iw,bh],[mg,mg+bh+gg,cw,rh],[mg+cw+gg,mg+bh+gg,cw,rh],[mg,mg+bh+rh+2*gg,cw,rh],[mg+cw+gg,mg+bh+rh+2*gg,cw,rh]]}
    if(t==='verso'||t==='cierre')return [[0,0,u,uh]];
    return [];
  }
  /* reparte las fotos: cada hueco toma la siguiente foto (y vuelve a empezar si faltan) */
  function carPlan(){var C=car(),k=0,f=FMT[S.fmt],u=f.u,uh=uhOf(S.fmt);
    return C.slides.map(function(sl,i){var T=STYPES[sl.t]?sl.t:'foto',rs=carSlots(T,u,uh,SAFE[S.fmt],slCut(sl),i,C.slides.length).map(function(R,j){var b=sl.box&&sl.box[j];if(!b)return R;var k=b.k||1,w=R[2]*k,hh=R[3]*k;return [R[0]+R[2]/2-w/2+(b.dx||0),R[1]+R[3]/2-hh/2+(b.dy||0),w,hh]});
      return {sl:sl,t:T,rects:rs,ph:rs.map(function(_,j){var n=sl.ph&&sl.ph[j]!=null?sl.ph[j]:-1,p=photos.length?(n>=0&&photos[n]?photos[n]:photos[k%photos.length]):null;k++;
        var cr=sl.cr&&sl.cr[j];return p&&cr?Object.assign({},p,cr):p})}})}
  function shape(c,N){
    var C=car(),x=c.x,s=c.s,u=c.u,uh=c.uh,U=u*N,m=Math.min(u,uh),a=C.forma==null?.9:C.forma,G=TH.grad;if(C.shape==='no'||a<=0)return;if(SHAPE_NEW[C.shape]){shapeNew(c,N,C.shape,a);return}
    x.save();x.globalAlpha=a;
    if(C.shape==='cinta'){
      var lw=m*.17,g=x.createLinearGradient(0,0,U*s,0);for(var i=0;i<=N;i++){g.addColorStop(i/N,i%2?(TH.strict?rgba(G[2],1):TH.acc):rgba(G[1],1))}
      /* entra por arriba de la portada y sale por arriba del cierre: nunca pasa sobre sus textos */
      x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-u*.2*s,uh*.02*s);x.bezierCurveTo(u*.3*s,-uh*.04*s,u*.7*s,uh*.04*s,u*1.02*s,uh*.2*s);
      for(var j=1;j<N;j++){var x0=j*u,hi=j%2===0;
        if(j===N-1&&N>1){x.bezierCurveTo((x0+u*.15)*s,(hi?uh*.1:uh*.5)*s,(x0+u*.3)*s,uh*.2*s,(x0+u*.55)*s,-uh*.4*s);break}
        x.bezierCurveTo((x0+u*.25)*s,(hi?uh*.95:uh*.05)*s,(x0+u*.55)*s,(hi?-uh*.05:uh*1.05)*s,(x0+u*1.02)*s,(hi?uh*.2:uh*.8)*s)}
      x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=lw*.6*s;x.strokeStyle=g;x.lineWidth=lw*s;x.stroke();
      x.shadowBlur=0;x.globalAlpha=a*.35;x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=lw*.12*s;x.translate(-lw*.18*s,-lw*.22*s);x.stroke();
    }else if(C.shape==='anillo'){
      [[u*.5,uh*.4,m*.48,m*.1],[u*1.95,uh*.55,m*.95,m*.14],[u*3.6,uh*.35,m*.7,m*.11],[u*5.2,uh*.6,m*.9,m*.13],[u*6.8,uh*.4,m*.6,m*.1]].forEach(function(r,i){if(r[0]-r[2]>U)return;
        var g2=x.createLinearGradient((r[0]-r[2])*s,(r[1]-r[2])*s,(r[0]+r[2])*s,(r[1]+r[2])*s);g2.addColorStop(0,TH.strict?rgba(G[2],1):TH.acc);g2.addColorStop(1,rgba(G[1],.15));
        x.beginPath();x.arc(r[0]*s,r[1]*s,r[2]*s,0,7);x.strokeStyle=g2;x.lineWidth=r[3]*s;x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=20*s;x.stroke()});
    }else if(C.shape==='letra'){
      var word=plain(S.title).replace(/\s/g,'')||'T';word=TH.upper?up(word):word;var px=uh*1.15;
      for(var q=0;q<N-1;q+=2){var ch=word.charAt((q/2)%word.length);x.font=F(TH.disp,px*s);x.fillStyle=TH.hi;x.textAlign='center';x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=30*s;x.fillText(ch,(q*u+u*1.02)*s,(uh*.5+px*.36)*s)}
      x.textAlign='left';
    }
    x.restore();
  }
  /* contexto de dibujo para un slide (las funciones de diseño trabajan en unidades del slide) */
  function slideCtx(x,s,f,lg){var u=f.u,uh=uhOf(S.fmt);return {x:x,s:s,fmt:S.fmt,u:u,uh:uh,Wpx:Math.round(f.W*s/(f.W/u)),Hpx:Math.round(uh*s),sf:Object.assign({},SAFE[S.fmt]),z:sized(SZ[S.fmt]),ke:kOf().e,g:{logo:true,sym:true,ref:true,bars:'no',sombra:.9},sh:.9,lg:lg}}
  function fadeTo(c,R,col,side){var x=c.x,s=c.s,d=side==='top'?[R[0],R[1],R[0],R[1]+R[3]*.35]:[R[0],R[1],R[0]+R[2]*.35,R[1]];
    var g=x.createLinearGradient(d[0]*s,d[1]*s,d[2]*s,d[3]*s);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(R[0]*s,R[1]*s,R[2]*s,R[3]*s)}
  function slideBack(c,P,i){var x=c.x,u=c.u,uh=c.uh,C=car();
    if(P.t==='frase'){x.fillStyle=C.fraseBg==='acc'?TH.hi:TH.bg;x.fillRect(0,0,c.Wpx,c.Hpx);
      if(fraseFoto()&&P.ims[0]){var im=P.cuts[0]?highlight(P.ims[0],P.cuts[0],slMk(P.sl)):P.ims[0];x.drawImage(im,0,0,c.Wpx,c.Hpx);veil(c,.18);shadeT(c,uh*(wide(c)?.75:.6),.97);shadeB(c,uh*.18,.6)}
      return}
    if(P.t==='portada'||P.t==='verso'||P.t==='cierre'){c.slots=[P.rects[0]];c.shots=[P.ims[0]];if(P.ims[0])shot(c,0,0,0);
      veil(c,P.t==='portada'?.25:.55);shadeB(c,uh*.6,.95);if(P.t==='portada')shadeT(c,c.sf.t+80,.6)}
  }
  function slideFront(c,P,i,N){
    var x=c.x,s=c.s,u=c.u,uh=c.uh,wd=wide(c),W=u-c.sf.l-c.sf.r,C=car(),sl=P.sl;c.slots=P.rects;c.shots=P.ims;
    var inkOnAcc=C.fraseBg==='acc'?TH.onHi:TH.fg;
    if(NEWT[P.t])frontNew(c,P,i,N);
    if(P.t==='portada'){
      var R=P.rects[1],cx=R[0]+R[2]/2,cy=R[1]+R[3]/2,r=R[2]/2;
      x.save();x.beginPath();x.arc(cx*s,cy*s,r*s,0,7);x.closePath();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=30*s;x.fillStyle=TH.bg;x.fill();x.restore();
      x.save();x.beginPath();x.arc(cx*s,cy*s,r*s,0,7);x.clip();if(P.ims[1])x.drawImage(P.ims[1],R[0]*s,R[1]*s,R[2]*s,R[3]*s);else{x.fillStyle=rgba(TH.glow,.15);x.fill()}x.restore();
      x.save();x.beginPath();x.arc(cx*s,cy*s,(r+8)*s,0,7);x.strokeStyle=TH.lab;x.lineWidth=2*s;x.stroke();x.restore();
      logoTop(c,'left',c.sf.t);
      var tX=wd?c.sf.l:c.sf.l,tW=wd?u*.5:W;
      stack(c,[S.sub?monoLine(c,S.sub,c.z.mono*1.1,TH.fg,'left',tW):null,gap(10),bigTitle(c,{maxW:tW,cap:c.z.title*(wd?2.2:2.5),align:'left',colors:[TH.strict||TH.fj?TH.fg:TH.acc],lh:.92}),gap(14),
        monoLine(c,[S.date,S.place].filter(function(t){return t&&t.trim()}).join('  ·  '),c.z.mono*1.05,TH.fg2,'left',tW),gap(16),
        N>1?monoLine(c,'Desliza  →',c.z.mono*.95,TH.lab,'left',tW):null],bottomOf(c),tX,tW);
    }else if(P.t==='foto'){
      var F=P.rects[0],o=10;
      if(!personAt(c,F,P.ims[0],P.cuts[0],14,slMk(sl))){x.save();x.strokeStyle=TH.lab;x.lineWidth=1.6*s;x.strokeRect((F[0]-o)*s,(F[1]-o)*s,(F[2]+2*o)*s,(F[3]+2*o)*s);x.restore();shot(c,0,0,24)}
      else o=-F[3]*.12;
      if(sl.frase&&sl.frase.trim())monoLine(c,sl.frase,c.z.mono*1.05,TH.fg,'center',W).draw(F[1]+F[3]+o+14,c.sf.l,W);
    }else if(P.t==='frase'){
      var F2=P.rects[0],ff=fraseFoto();if(ff){inkOnAcc=TH.fg;if(P.cuts[0])personAt(c,F2,P.ims[0],P.cuts[0],0,slMk(sl))}else if(!personAt(c,F2,P.ims[0],P.cuts[0],0,slMk(sl))){shot(c,0,0,0);fadeTo(c,F2,C.fraseBg==='dark'?TH.bg:TH.hi,wd?'left':'top')}
      var tw=wd?u*.42:u*.82,px=c.z.big*(wd?1.35:1.6),text=TH.upper&&!TH.strict?up(sl.frase||''):(sl.frase||''),tk=tokens(text.replace(/\//g,' ')),lines,sp,lh;
      var y0=c.sf.t+(c.fmt==='historia'?20:uh*.06),room=(ff?uh*(wd?.62:.48):wd?uh-c.sf.b-c.z.mono*4:F2[1]+F2[3]*.2)-y0-c.z.mono*3;
      /* la frase crece todo lo posible sin tapar la foto */
      for(var tries=0;tries<14;tries++){x.font='400 '+px*s+'px '+TH.bodyF;lines=[];var line=[],lw=0;sp=x.measureText(' ').width/s;lh=px*1.14;
        tk.forEach(function(t){x.font=(t.em?'700 ':'400 ')+px*s+'px '+TH.bodyF;var w=x.measureText(t.t).width/s;if(line.length&&lw+sp+w>tw){lines.push(line);line=[];lw=0}lw+=(line.length?sp:0)+w;line.push({t:t.t,em:t.em,w:w})});if(line.length)lines.push(line);
        if(lines.length*lh<=room)break;px*=.92}
      lines.forEach(function(L,li){var xx=c.sf.l;L.forEach(function(t){x.font=(t.em?'700 ':'400 ')+px*s+'px '+TH.bodyF;spaced(x,.02*px*s);x.fillStyle=t.em&&ff?TH.acc:inkOnAcc;x.fillText(t.t,xx*s,(y0+px+li*lh)*s);spaced(x,0);xx+=t.w+sp})});
      if(sl.nombre)T(c,TH.monoF,c.z.mono,TH.monoUp?up(sl.nombre):sl.nombre,c.sf.l,y0+px+lines.length*lh+c.z.mono*2,ff?TH.lab:inkOnAcc,'left',Math.max(.14,TH.monoLs));
    }else if(P.t==='collage'){P.rects.forEach(function(_,k){shot(c,k,14,16)});if(sl.frase&&sl.frase.trim())monoLine(c,sl.frase,c.z.mono*1.05,TH.fg,'center',W).draw(uh-c.sf.b-c.z.mono*1.2,c.sf.l,W)}
    else if(P.t==='mosaico'){P.rects.forEach(function(_,k){shot(c,k,0,0)});if(sl.frase&&sl.frase.trim()){var R0=P.rects[0];shadeB({x:x,s:s,Wpx:c.Wpx,Hpx:(R0[1]+R0[3])*s,uh:R0[1]+R0[3]},R0[3]*.5,.8);monoLine(c,sl.frase,c.z.mono*1.1,TH.fg,'left',R0[2]-24).draw(R0[1]+R0[3]-c.z.mono*2.4,R0[0]+12,R0[2]-24)}}
    else if(P.t==='puntos'){
      /* lista numerada: título arriba (o a la izquierda en 16:9) y cada punto con su número grande, sobre una tarjeta para que la forma no tape el texto */
      var pts=String(sl.nombre||'').split('\n').map(function(t){return t.trim()}).filter(Boolean).slice(0,5),em=TH.strict?TH.lab:TH.acc,pd=c.fmt==='slide'?22:18;
      var y1=logoTop(c,'left',c.sf.t),tX=c.sf.l+pd,tW=wd?u*.3:W-2*pd,lX=wd?c.sf.l+u*.34+pd:c.sf.l+pd,lW=wd?u-c.sf.r-lX-pd:W-2*pd,yb=uh-c.sf.b-(N>1?c.z.mono*2.4:0)-pd;
      var hy=y1+(c.fmt==='historia'?30:20)+pd,hd=fitTitle(c,{text:sl.frase||'',maxW:tW,cap:c.z.title*(wd?1.4:1.6),align:'left',lh:.92,emColor:em,colors:[TH.fg]},wd?yb-y1-40:(yb-hy)*.3);
      var lt=wd?y1+20+pd:hy+(hd?hd.h:0)+(c.fmt==='historia'?30:20),room=yb-lt,tp=c.z.big*(wd?1:c.fmt==='historia'?1.3:1.05),np=tp*1.7,items,tot,nw;
      for(var tr=0;tr<20;tr++){nw=TW(c,TH.disp,np,'00',TH.dispLs)+16;items=pts.map(function(t){return richIt(c,500,tp,tp*1.22,t,lW-nw,'left',TH.fg,em)});
        tot=items.reduce(function(a,b){return a+Math.max(b?b.h:0,np*.78)+26},0);if(tot<=room)break;np*=.93;tp*=.93}
      var yy=lt+(wd?Math.max(0,(room-tot)/2):0),card=function(X0,Y0,W0,H0){box(c,[X0,Y0,W0,H0],rgba(TH.sh,.9),TH.line,16)};
      if(wd){if(hd)card(c.sf.l,y1+(yb-y1-hd.h)/2-pd,tW+2*pd,hd.h+2*pd);card(lX-pd,yy-pd*.6,lW+2*pd,tot+pd*1.2)}
      else card(c.sf.l,hy-pd,W,yy+tot-hy+pd*1.6);
      if(hd)hd.draw(wd?y1+(yb-y1-hd.h)/2:hy,tX,tW);
      pts.forEach(function(_,j){var b=items[j],rh=Math.max(b?b.h:0,np*.78);if(j){x.fillStyle=TH.line;x.fillRect(lX*s,yy*s,lW*s,Math.max(1,s))}yy+=13;
        T(c,TH.disp,np,(j<9?'0':'')+(j+1),lX,yy+np*.78,j===0?em:TH.fg2,'left',TH.dispLs);if(b)b.draw(yy+Math.max(0,(np*.78-b.h)/2)-tp*.05,lX+nw,lW-nw);yy+=rh+13});
    }
    else if(P.t==='verso'){
      var vp=c.z.big*(wd?1:1.1),vw=wd?u*.7:W;
      var items=[symIt(c,c.fmt==='slide'?40:48),gap(24),linesIt(c,'500 PX '+TH.bodyF,vp,vp*1.25,TH.fg,S.verse,vw,'center'),gap(20),monoIt(c,S.ref,c.z.mono*1.2,TH.acc,'center')];
      var hh=items.filter(Boolean).reduce(function(a,b){return a+b.h},0);stack(c,items,uh*.5+hh/2,(u-vw)/2,vw);
    }else if(P.t==='cierre'){
      var lgH=c.z.logo*2;if(c.lg&&c.lg.width){var lw2=c.lg.width*lgH/c.lg.height;x.drawImage(c.lg,(u/2-lw2/2)*s,(uh*.3-lgH/2)*s,lw2*s,lgH*s)}
      var it2=[S.linea?lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.5,up(S.linea),TH.fg,'center',.18,W):null,gap(12),bigTitle(c,{maxW:W*.9,cap:c.z.title*1.6,align:'center',colors:[TH.fg],lh:.92}),gap(18),
        lineIt(c,TH.disp,c.z.big*.95,up([S.date,S.hora].filter(function(t){return t&&t.trim()}).join('   ')),TH.strict?TH.fg:TH.acc,'center',.02,W),gap(10),monoLine(c,S.place,c.z.mono*1.1,TH.fg2,'center',W),gap(18),
        S.web&&S.web.trim()?lineIt(c,'700 PX '+TH.bodyF,c.z.mono*1.3,S.web,TH.fg,'center',.04,W):null];
      stack(c,it2,bottomOf(c),c.sf.l,W);
    }
    /* número del slide */
    if(N>1&&car().nums!==false)T(c,TH.monoF,c.z.mono*.85,(i+1)+' / '+N,u-c.sf.r,uh-c.sf.b*.45+(c.fmt==='historia'?-c.sf.b*.4:0),P.t==='frase'&&car().fraseBg==='acc'?inkOnAcc:/^(leccion|mancha|recorte|cuaderno)$/.test(P.t)?TH.onHi:TH.fg2,'right',.14);
  }
  /* ---------- Plantillas nuevas del carrusel (dic 2026) ----------
     Adaptadas de cinco carruseles de referencia: Un día, Lecciones, Conoce el lugar, Pasos y Álbum.
     Nada de colores fijos: todo sale de TH, así cambian con el lenguaje. Lo que cruza de un slide al otro
     (fotos pegadas en la orilla, ola del panel) se dibuja en la pasada «over», sin recortar por slide. */
  function serifF(){return TH.serif||TH.accF}
  function phIn(c,P,k,path){var R=P.rects[k],x=c.x,s=c.s,im=P.ims[k];if(!R)return;x.save();path();x.clip();
    if(im){x.imageSmoothingQuality='high';x.drawImage(im,R[0]*s,R[1]*s,R[2]*s,R[3]*s)}else{x.fillStyle=rgba(TH.inkRGB,.25);x.fillRect(R[0]*s,R[1]*s,R[2]*s,R[3]*s);Traw(c,TH.monoF,c.z.mono,'+ FOTO',R[0]+R[2]/2,R[1]+R[3]/2+c.z.mono*.35,TH.fg2,'center',.2)}x.restore()}
  function rectP(c,R,r){return function(){rrect(c.x,R[0]*c.s,R[1]*c.s,R[2]*c.s,R[3]*c.s,RD_(r||0)*c.s)}}
  /* mancha orgánica (en Permanecemos, rectángulo: su manual pide esquinas rectas) */
  function blobP(c,R,seed){return function(){var x=c.x,s=c.s;if(TH.strict){x.beginPath();x.rect(R[0]*s,R[1]*s,R[2]*s,R[3]*s);return}
    var n=9,p=[],cx=R[0]+R[2]/2,cy=R[1]+R[3]/2,i;for(i=0;i<n;i++){var a=i/n*6.2832,k=.93+.09*Math.sin(a*2+seed)+.05*Math.cos(a*3+seed*1.7);p.push([(cx+Math.cos(a)*R[2]/2*k)*s,(cy+Math.sin(a)*R[3]/2*k)*s])}
    function m(a,b){return [(a[0]+b[0])/2,(a[1]+b[1])/2]}var st=m(p[n-1],p[0]);x.beginPath();x.moveTo(st[0],st[1]);for(i=0;i<n;i++){var q=m(p[i],p[(i+1)%n]);x.quadraticCurveTo(p[i][0],p[i][1],q[0],q[1])}x.closePath()}}
  /* papel rasgado: rectángulo con orillas dentadas */
  function tornP(c,R,amp,seed){return function(){var x=c.x,s=c.s,r=seed*9301+49297;function rn(){r=(r*16807)%2147483647;return (r%1000)/1000}
    var st=Math.max(6,amp*1.6),i,X0=R[0],Y0=R[1],X1=R[0]+R[2],Y1=R[1]+R[3];x.beginPath();x.moveTo(X0*s,Y0*s);
    for(i=X0;i<X1;i+=st)x.lineTo(i*s,(Y0+rn()*amp)*s);x.lineTo(X1*s,Y0*s);for(i=Y0;i<Y1;i+=st)x.lineTo((X1-rn()*amp)*s,i*s);x.lineTo(X1*s,Y1*s);
    for(i=X1;i>X0;i-=st)x.lineTo(i*s,(Y1-rn()*amp)*s);x.lineTo(X0*s,Y1*s);for(i=Y1;i>Y0;i-=st)x.lineTo((X0+rn()*amp)*s,i*s);x.closePath()}}
  function fillP(c,path,col,sh){var x=c.x;x.save();if(sh){x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=sh*c.s;x.shadowOffsetY=sh*.4*c.s}path();x.fillStyle=col;x.fill();x.restore()}
  /* flecha a mano alzada: p = [x0,y0, c1x,c1y, c2x,c2y, x1,y1] */
  function doodle(c,p,col,lw,dash){var x=c.x,s=c.s;x.save();x.strokeStyle=col;x.lineWidth=lw*s;x.lineCap='round';x.lineJoin='round';if(dash)x.setLineDash([lw*2.4*s,lw*2.2*s]);
    x.beginPath();x.moveTo(p[0]*s,p[1]*s);x.bezierCurveTo(p[2]*s,p[3]*s,p[4]*s,p[5]*s,p[6]*s,p[7]*s);x.stroke();x.setLineDash([]);
    var a=Math.atan2(p[7]-p[5],p[6]-p[4]),hd=lw*5.5;x.beginPath();x.moveTo((p[6]-Math.cos(a-.55)*hd)*s,(p[7]-Math.sin(a-.55)*hd)*s);x.lineTo(p[6]*s,p[7]*s);x.lineTo((p[6]-Math.cos(a+.55)*hd)*s,(p[7]-Math.sin(a+.55)*hd)*s);x.stroke();x.restore()}
  /* destello de cuatro puntas */
  function sparkle(c,cx,cy,r,col,rot){var x=c.x,s=c.s;x.save();x.translate(cx*s,cy*s);if(rot&&!TH.strict)x.rotate(rot);x.beginPath();
    for(var i=0;i<4;i++){var a=i/4*6.2832-Math.PI/2,b=(i+1)/4*6.2832-Math.PI/2;if(!i)x.moveTo(Math.cos(a)*r*s,Math.sin(a)*r*s);x.quadraticCurveTo(Math.cos((a+b)/2)*r*.16*s,Math.sin((a+b)/2)*r*.16*s,Math.cos(b)*r*s,Math.sin(b)*r*s)}
    x.closePath();x.fillStyle=col;x.fill();x.restore()}
  /* círculo con flecha (botón «sigue») */
  function goBtn(c,cx,cy,r,col){var x=c.x,s=c.s;x.save();x.strokeStyle=col;x.lineWidth=Math.max(1,r*.09)*s;x.beginPath();x.arc(cx*s,cy*s,r*s,0,7);x.stroke();
    x.beginPath();x.moveTo((cx-r*.45)*s,cy*s);x.lineTo((cx+r*.42)*s,cy*s);x.moveTo((cx+r*.08)*s,(cy-r*.34)*s);x.lineTo((cx+r*.44)*s,cy*s);x.lineTo((cx+r*.08)*s,(cy+r*.34)*s);x.lineCap='round';x.stroke();x.restore()}
  /* cinta adhesiva semitransparente */
  function tape(c,cx,cy,w,hh,rot){var x=c.x,s=c.s;x.save();x.translate(cx*s,cy*s);if(!TH.strict)x.rotate(rot);x.fillStyle='rgba(255,255,255,.42)';x.shadowColor='rgba(0,0,0,.2)';x.shadowBlur=4*s;x.fillRect(-w/2*s,-hh/2*s,w*s,hh*s);x.restore()}
  /* etiqueta de texto suelta, con sombra para leerse sobre la foto */
  function tag(c,text,px,X,Y,col,align,font){if(!text||!String(text).trim())return;var x=c.x;x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=10*c.s;T(c,font||TH.monoF,px,font?text:(TH.monoUp?up(text):text),X,Y,col,align,font?0:Math.max(.1,TH.monoLs*.7));x.restore()}
  function rich(c,text,px,maxW,align,col,em,w){return richIt(c,w||400,px,px*1.25,text,maxW,align,col,em)}
  function slNum(P,i){var n=0,sl=car().slides;for(var k=0;k<=i;k++)if(sl[k]&&(sl[k].t==='numero'||sl[k].t==='leccion'||sl[k].t==='paso'))n++;return n}
  function tTitle(c,sl,o){if(o.colors&&!o.color)o.color=o.colors[0];return fitTitle(c,Object.assign({text:sl.frase&&sl.frase.trim()?sl.frase:S.title,align:'left',lh:.92,colors:[TH.fg]},o),o.maxH||c.uh*.5)}
  function frontNew(c,P,i,N){
    var x=c.x,s=c.s,u=c.u,uh=c.uh,wd=wide(c),sl=P.sl,W=u-c.sf.l-c.sf.r,L=c.sf.l,mz=c.z.mono,em=TH.strict?TH.lab:TH.acc,t=P.t;c.slots=P.rects;c.shots=P.ims;
    if(t==='dia'){
      shot(c,0,0,0);shadeB(c,uh*.4,.55);shadeT(c,uh*.25,.35);
      if(i===0){var hd=tTitle(c,sl,{maxW:W*.7,cap:c.z.title*1.6,colors:[TH.fg],maxH:uh*.3});if(hd)hd.draw(c.sf.t+mz*2.2,L,W);tag(c,sl.nombre,mz*1.3,L,uh-c.sf.b-mz,TH.fg,'left')}
      else{tag(c,sl.frase,mz*1.15,u/2,c.sf.t+mz*2,TH.fg,'center');tag(c,sl.nombre,mz*1.15,u/2,uh-c.sf.b-mz*1.2,TH.fg,'center')}
    }else if(t==='marco'){
      shot(c,0,0,0);veil(c,.5);var R=P.rects[1];fillP(c,rectP(c,R,6),TH.bg,30);phIn(c,P,1,rectP(c,R,6));
      var cap=[sl.frase?linesIt(c,'500 PX '+TH.bodyF,mz*1.4,mz*1.7,TH.fg,sl.frase,R[2]*.86,'center'):null,gap(4),sl.nombre?linesIt(c,serifF(),mz*1.6,mz*1.9,TH.fg,sl.nombre,R[2]*.86,'center'):null].filter(Boolean);
      var ch=cap.reduce(function(a,b){return a+b.h},0);if(ch){x.save();rrect(x,R[0]*s,R[1]*s,R[2]*s,R[3]*s,RD_(6)*s);x.clip();shadeB({x:x,s:s,Wpx:c.Wpx,Hpx:(R[1]+R[3])*s,uh:R[1]+R[3]},ch+mz*5,.85);x.restore();stack(c,cap,R[1]+R[3]-mz*2,R[0],R[2])}
    }else if(t==='tapa'){
      shot(c,0,0,0);shadeT(c,uh*.6,.75);shadeB(c,uh*.25,.45);var y1=logoTop(c,'left',c.sf.t);
      var h1=tTitle(c,sl,{maxW:wd?u*.55:W,cap:c.z.title*2.2,emColor:em,maxH:uh*.42});if(h1)h1.draw(y1+mz*1.5,L,W);
      if(sl.nombre&&sl.nombre.trim()){var nb=TW(c,TH.monoF,mz*1.05,TH.monoUp?up(sl.nombre):sl.nombre,.14)+mz*2.4,ny=uh*(wd?.72:.74);
        x.save();x.strokeStyle=TH.fg;x.lineWidth=1.6*s;x.beginPath();x.ellipse((L+nb/2)*s,ny*s,nb/2*s,mz*1.5*s,TH.strict?0:-.06,0,7);x.stroke();x.restore();tag(c,sl.nombre,mz*1.05,L+nb/2,ny+mz*.35,TH.fg,'center')}
      if(N>1)tag(c,'Desliza  →',mz*.95,L,uh-c.sf.b,TH.lab,'left');
    }else if(t==='numero'||t==='paso'){
      shot(c,0,0,0);var top=t==='paso'&&i%2===1;if(top)shadeT(c,uh*.6,.85);else shadeB(c,uh*.6,.9);shadeT(c,uh*.15,.3);
      var n=slNum(P,i),np=c.z.big*(t==='numero'?2.2:1.4),tw=wd?u*.5:W*.86,it=[t==='numero'?lineIt(c,TH.disp,np,n+'.',em,'left',TH.dispLs):null,t==='numero'?gap(mz*.6):null,
        rich(c,sl.frase,c.z.big*(t==='numero'?1.15:1.25),tw,'left',TH.fg,em,700),gap(mz),sl.nombre?linesIt(c,'400 PX '+TH.bodyF,mz*1.35,mz*1.75,TH.fg2,sl.nombre,tw,'left'):null].filter(Boolean);
      if(t==='paso'&&N>1&&i>0)it.unshift(monoLine(c,'Paso '+n,mz,TH.lab,'left',tw),gap(mz*.8));
      if(top){var hh2=it.reduce(function(a,b){return a+b.h},0);stack(c,it,c.sf.t+mz*2+hh2,L,tw)}else stack(c,it,uh-c.sf.b-mz*1.5,L,tw);
    }else if(t==='leccion'){
      x.fillStyle=TH.hi;x.fillRect(0,0,c.Wpx,c.Hpx);var ink=TH.onHi,n2=slNum(P,i),cw=wd?u*.6:W*.84,cx0=(u-cw)/2;
      var it2=[lineIt(c,TH.disp,c.z.big*2.6,n2+'.',ink,'center',TH.dispLs),gap(mz),rich(c,sl.frase,c.z.big*1.6,cw,'center',ink,ink,700),gap(mz*1.4),
        {h:mz*1.2,draw:function(top,X,W2){x.save();x.strokeStyle=ink;x.globalAlpha=.6;x.lineWidth=2*s;x.setLineDash([8*s,7*s]);x.beginPath();x.moveTo((X+W2*.25)*s,(top+mz*.6)*s);x.lineTo((X+W2*.75)*s,(top+mz*.6)*s);x.stroke();x.restore()}},
        gap(mz*1.4),sl.nombre?linesIt(c,'500 PX '+TH.bodyF,mz*1.45,mz*1.9,ink,sl.nombre,cw,'center'):null].filter(Boolean);
      var hh3=it2.reduce(function(a,b){return a+b.h},0);stack(c,it2,uh/2+hh3/2,cx0,cw);
    }else if(t==='pregunta'){
      shot(c,0,0,0);veil(c,.35);shadeB(c,uh*.65,.92);
      var qy=uh-c.sf.b-mz*1.5,it3=[tTitle(c,sl,{maxW:wd?u*.6:W,cap:c.z.title*1.5,emColor:em,maxH:uh*.32}),gap(mz*1.6),sl.nombre?linesIt(c,serifF()===TH.accF&&!TH.serif?'500 PX '+TH.bodyF:serifF(),mz*1.6,mz*2,TH.fg2,sl.nombre,wd?u*.5:W*.8,'left'):null,
        gap(mz*1.2),S.web&&S.web.trim()?monoLine(c,S.web,mz,TH.lab,'left',W):null].filter(Boolean);stack(c,it3,qy,L,W);
    }else if(t==='mancha'){
      x.fillStyle=TH.hi;x.fillRect(0,0,c.Wpx,c.Hpx);var R2=P.rects[0];fillP(c,blobP(c,R2,i+1.3),TH.bg,24);phIn(c,P,0,blobP(c,R2,i+1.3));
      var h4=tTitle(c,sl,{maxW:wd?u*.45:W,cap:c.z.title*1.8,colors:[TH.onHi],emColor:TH.onHi,maxH:wd?uh*.7:uh*.38});if(h4)h4.draw(c.sf.t+mz,L,W);
      if(sl.nombre)linesIt(c,'500 PX '+TH.bodyF,mz*1.3,mz*1.7,TH.onHi,sl.nombre,wd?u*.42:W,'left').draw(c.sf.t+mz*2+(h4?h4.h:0),L,W);
    }else if(t==='anotada'){
      x.fillStyle=TH.paper;x.fillRect(0,0,c.Wpx,c.Hpx);var R3=P.rects[0];phIn(c,P,0,rectP(c,R3,4));
      var lp=mz*1.25,ac=TH.fg,cy1=R3[1]+R3[3]*.22,cy2=R3[1]+R3[3]*.62;
      if(sl.frase){var r0=Math.min(u,uh)*.085;fillP(c,function(){x.beginPath();x.arc((R3[0]+R3[2]*.22)*s,cy1*s,r0*s,0,7)},TH.hi,10);linesIt(c,TH.monoF,mz*.85,mz,TH.onHi,TH.monoUp?up(sl.frase):sl.frase,r0*1.6,'center').draw(cy1-mz*.6,R3[0]+R3[2]*.22-r0,r0*2);
        doodle(c,[R3[0]+R3[2]*.24,cy1+r0+8,R3[0]+R3[2]*.26,cy1+r0*2.2,R3[0]+R3[2]*.36,cy1+r0*2.4,R3[0]+R3[2]*.44,cy1+r0*2.1],ac,3)}
      if(sl.nombre){var nw=R3[2]*.32,nx=R3[0]+R3[2]*.64,lb=linesIt(c,'500 PX '+TH.bodyF,lp,lp*1.15,ac,sl.nombre,nw,'center');
        x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=12*s;if(lb)lb.draw(cy2,nx,nw);x.restore();doodle(c,[nx+nw*.5,cy2-6,nx+nw*.6,cy2-lp*3,nx+nw*.1,cy2-lp*3.2,nx-nw*.08,cy2-lp*2],ac,3)}
    }else if(t==='manchas3'){
      x.fillStyle=TH.bg;x.fillRect(0,0,c.Wpx,c.Hpx);var labs=String(sl.frase||'').split('\n');
      P.rects.forEach(function(R4,k){phIn(c,P,k,blobP(c,R4,k*2.1+i));var lb2=(labs[k]||'').trim();if(!lb2)return;var above=k===1,lx=R4[0]+R4[2]*(k===2?.3:.5),ly=above?R4[1]-mz*.6:R4[1]+R4[3]+mz*1.6;
        tag(c,lb2,mz*1.1,lx,ly,TH.acc===TH.hi?TH.fg:TH.lab,'center',k%2?null:'500 PX '+TH.bodyF);
        doodle(c,above?[lx+mz*3,ly-mz*.2,lx+mz*4.5,ly+mz*1,lx+mz*3.6,ly+mz*2.6,lx+mz*2.6,ly+mz*3.4]:[lx-mz*3,ly-mz*1.4,lx-mz*4.2,ly-mz*2.4,lx-mz*3.8,ly-mz*3.8,lx-mz*2.6,ly-mz*4.6],TH.lab,2.6)});
    }else if(t==='nota'){
      shot(c,0,0,0);veil(c,.2);var cw2=wd?u*.4:u*.62,chh=wd?uh*.6:uh*.42,RC=[wd?u*.08:u*.07,wd?uh*.24:uh*.42,cw2,chh];
      x.save();if(!TH.strict){x.translate((RC[0]+cw2/2)*s,(RC[1]+chh/2)*s);x.rotate(-.025);x.translate(-(RC[0]+cw2/2)*s,-(RC[1]+chh/2)*s)}
      fillP(c,rectP(c,RC,3),TH.paper,26);var pi=[tTitle(c,sl,{maxW:cw2*.84,cap:c.z.title*1.5,colors:[TH.ink],emColor:TH.paperAcc,align:'center',maxH:chh*.62}),gap(mz),sl.nombre?linesIt(c,'500 PX '+TH.bodyF,mz*1.3,mz*1.6,TH.ink,sl.nombre,cw2*.8,'center'):null].filter(Boolean);
      var ph2=pi.reduce(function(a,b){return a+b.h},0);stack(c,pi,RC[1]+chh/2+ph2/2,RC[0]+cw2*.08,cw2*.84);x.restore();
      tape(c,RC[0]+4,RC[1]+6,cw2*.3,mz*2.2,-.6);tape(c,RC[0]+cw2-4,RC[1]+chh-6,cw2*.3,mz*2.2,-.6);logoTop(c,'left',c.sf.t);
    }else if(t==='tira'){
      shot(c,0,0,0);veil(c,.55);var R5=P.rects[1],R6=P.rects[3],fr=[R5[0]-R5[2]*.07,R5[1]-R5[2]*.07,R5[2]*1.14,R6[1]+R6[3]-R5[1]+R5[2]*.24];
      x.save();if(!TH.strict){x.translate((fr[0]+fr[2]/2)*s,(fr[1]+fr[3]/2)*s);x.rotate(.02);x.translate(-(fr[0]+fr[2]/2)*s,-(fr[1]+fr[3]/2)*s)}fillP(c,rectP(c,fr,2),TH.paper,22);[1,2,3].forEach(function(k){phIn(c,P,k,rectP(c,P.rects[k],0))});x.restore();
      var tw2=wd?u*.4:fr[0]-L-mz*2,ti=[tTitle(c,sl,{maxW:tw2,cap:c.z.title*1.5,colors:[TH.fg],emColor:em,maxH:uh*.42}),gap(mz*1.4),sl.nombre?linesIt(c,'400 PX '+TH.bodyF,mz*1.25,mz*1.6,TH.fg2,sl.nombre,tw2,'left'):null].filter(Boolean);
      stack(c,ti,uh*.55+ti.reduce(function(a,b){return a+b.h},0)/2,L,tw2);
    }else if(t==='polaroid'){
      shot(c,0,0,0);veil(c,.6);var R7=P.rects[1],pd=R7[2]*.05,fr2=[R7[0]-pd,R7[1]-pd,R7[2]+2*pd,R7[3]+pd*5];
      x.save();if(!TH.strict){x.translate((fr2[0]+fr2[2]/2)*s,(fr2[1]+fr2[3]/2)*s);x.rotate(-.035);x.translate(-(fr2[0]+fr2[2]/2)*s,-(fr2[1]+fr2[3]/2)*s)}fillP(c,rectP(c,fr2,2),TH.paper,26);phIn(c,P,1,rectP(c,R7,0));
      if(sl.nombre)T(c,serifF(),mz*1.7,sl.nombre,fr2[0]+fr2[2]/2,fr2[1]+fr2[3]-pd*1.4,TH.ink,'center',0);x.restore();
      var h5=tTitle(c,sl,{maxW:W*.8,cap:c.z.title*1.4,colors:[TH.fg],emColor:em,maxH:R7[1]-c.sf.t-mz*3});if(h5)h5.draw(c.sf.t+mz,L,W);
      doodle(c,[L+W*.1,c.sf.t+mz*2+(h5?h5.h:0),L+W*.05,R7[1]-mz*2,L+W*.1,R7[1]+mz,R7[0]-pd*2,R7[1]+mz*2],TH.fg,2.4,true);
    }else if(t==='cuaderno'){
      x.fillStyle=TH.hi;x.fillRect(0,0,c.Wpx,c.Hpx);var PR=[u*.08,uh*.1,u*.84,uh*.8];fillP(c,tornP(c,PR,7,i+3),TH.paper,18);
      x.save();x.strokeStyle=rgba(TH.inkRGB,.16);x.lineWidth=Math.max(1,1.2*s);for(var ly2=PR[1]+uh*.12;ly2<PR[1]+PR[3]-10;ly2+=uh*.045){x.beginPath();x.moveTo((PR[0]+10)*s,ly2*s);x.lineTo((PR[0]+PR[2]-10)*s,ly2*s);x.stroke()}
      x.strokeStyle=rgba(TH.inkRGB,.5);x.lineWidth=3*s;x.beginPath();x.moveTo((PR[0]+PR[2]*.12)*s,(PR[1]-uh*.04)*s);x.lineTo((PR[0]+PR[2]*.12)*s,(PR[1]+uh*.12)*s);x.arc((PR[0]+PR[2]*.12+8)*s,(PR[1]+uh*.12)*s,8*s,Math.PI,0,true);x.lineTo((PR[0]+PR[2]*.12+16)*s,(PR[1]-uh*.02)*s);x.stroke();x.restore();
      var R8=P.rects[0];fillP(c,rectP(c,[R8[0]-6,R8[1]-6,R8[2]+12,R8[3]+12],2),'#fff',14);phIn(c,P,0,rectP(c,R8,0));tape(c,R8[0]+R8[2]/2,R8[1]-4,R8[2]*.5,mz*1.8,.05);
      var tw3=wd?R8[0]-PR[0]-PR[2]*.1:PR[2]*.84,tx=PR[0]+PR[2]*.08,ci=[sl.nombre?linesIt(c,'500 PX '+TH.bodyF,mz*1.25,mz*1.7,TH.ink,sl.nombre,tw3,'left'):null,gap(mz*1.6),tTitle(c,sl,{maxW:tw3,cap:c.z.title*1.15,colors:[TH.ink],emColor:TH.paperAcc,maxH:uh*.26})].filter(Boolean);
      stack(c,ci,PR[1]+PR[3]-uh*.06,tx,tw3);
    }else if(t==='recorte'){
      x.fillStyle=TH.hi;x.fillRect(0,0,c.Wpx,c.Hpx);var tr=[-20,uh*.06,u+40,uh*.9];fillP(c,tornP(c,tr,10,i+7),rgba(TH.inkRGB,.12),0);
      var R9=P.rects[0],last=i===N-1&&N>1,tw4=wd?u*.45:W*.62,tX=last?u-c.sf.r-tw4:L;
      var h6=tTitle(c,sl,{maxW:tw4,cap:c.z.title*1.7,colors:[TH.onHi],emColor:TH.onHi,align:last?'right':'left',maxH:uh*.48});if(h6)h6.draw(c.sf.t+mz*1.5,tX,tw4);
      if(!personAt(c,R9,P.ims[0],P.cuts[0],12,slMk(sl))){x.save();x.translate((R9[0]+R9[2]/2)*s,(R9[1]+R9[3]/2)*s);if(!TH.strict)x.rotate(last?-.03:.03);x.translate(-(R9[0]+R9[2]/2)*s,-(R9[1]+R9[3]/2)*s);
        var Rf=[R9[0]+R9[2]*.06,R9[1]+R9[3]*.1,R9[2]*.88,R9[3]*.86];fillP(c,rectP(c,[Rf[0]-8,Rf[1]-8,Rf[2]+16,Rf[3]+16],2),TH.paper,20);c.slots=[Rf];shot(c,0,0,0);c.slots=P.rects;x.restore()}
      if(sl.nombre){var ny2=uh*.72,nx2=last?L+W*.2:L+W*.18;T(c,serifF(),c.z.big*1.1,sl.nombre,nx2,ny2,TH.onHi,'center',0);
        doodle(c,[nx2-mz,ny2+mz*1.6,nx2-mz*2,ny2+mz*5,nx2+mz*3,ny2+mz*6,nx2+mz*6,ny2+mz*4.4],TH.onHi,2.6,true)}
    }
  }
  /* lo que cruza al slide de al lado */
  function overNew(c,P,i,N){var x=c.x,s=c.s,u=c.u,uh=c.uh;
    if(P.t==='dia'&&P.rects[1]){var R=P.rects[1];fillP(c,rectP(c,R,0),TH.bg,26);phIn(c,P,1,rectP(c,R,0))}
    if(P.t==='leccion'&&i<N-1){var a=u*.035,n=5;x.save();x.beginPath();x.moveTo((u-2)*s,0);var y=0,st=uh/(n*2);x.lineTo((u+a)*s,0);for(var j=0;j<n*2;j++){x.quadraticCurveTo((u+a+(j%2?-a:a)*1.1)*s,(y+st/2)*s,(u+a)*s,(y+st)*s);y+=st}x.lineTo((u-2)*s,uh*s);x.closePath();x.fillStyle=TH.hi;x.fill();x.restore()}
  }
  /* formas nuevas que unen los slides */
  function shapeNew(c,N,kind,a){var x=c.x,s=c.s,u=c.u,uh=c.uh,m=Math.min(u,uh),j;x.save();x.globalAlpha=a;
    if(kind==='flechas'){for(j=1;j<N;j++){var X0=j*u,up2=j%2;doodle(c,up2?[X0-u*.22,uh*.62,X0-u*.05,uh*.74,X0+u*.02,uh*.56,X0+u*.16,uh*.6]:[X0-u*.2,uh*.18,X0-u*.06,uh*.08,X0+u*.04,uh*.3,X0+u*.15,uh*.22],TH.fg,Math.max(2.2,m*.006))}}
    else if(kind==='manchas'){for(j=1;j<N;j++){var top=j%2,r=m*.15,cx=j*u,cy=top?uh*.42:uh*.58;fillP(c,blobP(c,[cx-r,cy-r*.8,r*2,r*1.6],j*1.7),top?TH.bg:TH.hi,20);goBtn(c,cx,cy,m*.04,top?TH.fg:TH.onHi)}}
    else if(kind==='destello'){var cols=[TH.strict?TH.lab:TH.acc,TH.hi];for(j=1;j<N;j++){var r2=m*(j%2?.17:.13);sparkle(c,j*u+(j%2?u*.02:-u*.02),j%2?uh*.44:uh*.56,r2,cols[j%2],j*.3);sparkle(c,j*u+u*.1,j%2?uh*.3:uh*.7,r2*.3,cols[(j+1)%2],0)}}
    else if(kind==='papel'){for(j=1;j<N;j++){var w=u*.12,hh=uh*(j%2?.34:.28);fillP(c,tornP(c,[j*u-w/2,j%2?-10:uh-hh+10,w,hh],8,j),TH.paper,10)}}
    x.restore()}
  function renderCar(scale,raw){
    var f=FMT[S.fmt],plan=carPlan(),N=plan.length,W=Math.round(f.W*scale),H=Math.round(f.H*scale),s=W/f.u,cv=document.createElement('canvas');cv.width=W*N;cv.height=H;var x=cv.getContext('2d');
    TH=STY[sty()];x.fillStyle=TH.bg;x.fillRect(0,0,cv.width,cv.height);
    var jobs=[];plan.forEach(function(P){var CUT=slCut(P.sl);P.ims=[];P.cuts=[];P.rects.forEach(function(R,k){var q=P.ph[k];jobs.push(q&&q.src?photoCanvas(q,R,f,scale,raw).then(function(im){P.ims[k]=im}):null);
      if(q&&q.src&&(CUT&&(P.t==='foto'||P.t==='frase')||P.t==='recorte'))jobs.push(cutFor(q,R,f,scale,slMk(P.sl)).then(function(m){P.cuts[k]=m}))})});
    return Promise.all(jobs.concat([FJP,logoImg().then(function(l){plan.lg=l}),document.fonts?Promise.all(FONTQ.map(function(q){return document.fonts.load(q)})):null])).then(function(){
      x.textBaseline='alphabetic';
      var sls=car().slides;
      MV={get:function(k){var sl=sls[MV.i];return sl&&sl.mv?sl.mv[k]:null},nk:function(k){var sl=sls[MV.i];return 'c|'+S.fmt+'|'+MV.i+'|'+(sl&&sl.t)+'|'+k},boxes:[],kc:{},i:-1,ox:0,s:s,car:true};
      function at(i){MV.i=i;MV.ox=i*W}
      function each(fn){plan.forEach(function(P,i){at(i);x.save();x.translate(i*W,0);x.beginPath();x.rect(0,0,W,H);x.clip();fn(slideCtx(x,s,f,plan.lg),P,i);x.restore()});at(-1)}
      each(function(c,P,i){slideBack(c,P,i)});
      var cs=slideCtx(x,s,f,plan.lg),late=!!SHAPE_NEW[car().shape];if(!late)shape(cs,N);
      each(function(c,P,i){slideFront(c,P,i,N)});
      plan.forEach(function(P,i){if(!NEWT[P.t])return;at(i);x.save();x.translate(i*W,0);overNew(slideCtx(x,s,f,plan.lg),P,i,N);x.restore()});at(-1);
      if(late)shape(cs,N);
      LAYERS={car:true,boxes:MV.boxes};MV=null;
      grain({x:x,Wpx:cv.width,Hpx:H},.05);
      return {cv:cv,N:N,W:W,H:H};
    });
  }
  var carLay=null,carSel=-1,carFocus=-1,carMove='foto';
  function setBox(sl,j,o){sl.box=sl.box||[];sl.box[j]=Object.assign({dx:0,dy:0,k:1},sl.box[j]||{},o);save()}
  function carPreview(fast){
    var f=FMT[S.fmt],cols=S.fmt==='slide'?2:S.fmt==='historia'?4:3,scale=Math.min(.5,(S.fmt==='slide'?440:300)/f.W);
    if(carFocus>=car().slides.length)carFocus=-1;
    if(carFocus>=0){var fs=Math.min(1,(S.fmt==='slide'?960:540)/f.W)*(fast?.7:1);
      return renderCar(fs,fast).then(function(r){var i=carFocus;el.cv.width=r.W;el.cv.height=r.H;var x=el.cv.getContext('2d');x.clearRect(0,0,r.W,r.H);x.drawImage(r.cv,i*r.W,0,r.W,r.H,0,0,r.W,r.H);carLay={focus:i,cols:1,W:r.W,H:r.H,g:0,N:r.N,s:r.W/f.u};placeSel()})}
    return renderCar(scale,fast).then(function(r){var rows=Math.ceil(r.N/cols),g=10,cw=Math.min(cols,r.N);el.cv.width=cw*r.W+(cw-1)*g;el.cv.height=rows*r.H+(rows-1)*g;
      var x=el.cv.getContext('2d');x.clearRect(0,0,el.cv.width,el.cv.height);
      carLay={cols:cols,W:r.W,H:r.H,g:g,N:r.N,s:r.W/f.u};
      for(var i=0;i<r.N;i++){var X=(i%cols)*(r.W+g),Y=Math.floor(i/cols)*(r.H+g);x.drawImage(r.cv,i*r.W,0,r.W,r.H,X,Y,r.W,r.H);
        if(carSel===i){x.save();x.strokeStyle=TH.acc;x.lineWidth=4;x.strokeRect(X+2,Y+2,r.W-4,r.H-4);x.restore()}}placeSel()});
  }
  function downloadCar(only){
    return renderCar(1).then(function(r){var base=fileBase()+' carrusel ';
      var list=[],seq=Promise.resolve();
      for(var i=0;i<r.N;i++)if(only==null||only===i)(function(i){seq=seq.then(function(){var c2=document.createElement('canvas');c2.width=r.W;c2.height=r.H;c2.getContext('2d').drawImage(r.cv,i*r.W,0,r.W,r.H,0,0,r.W,r.H);
        return new Promise(function(res){c2.toBlob(function(b){list.push({name:base+String(i+1).padStart(2,'0')+'.png',blob:b});res()},'image/png')})})})(i);
      /* el carrusel completo baja en un solo ZIP; un slide solo baja como PNG */
      return seq.then(function(){
        if(only!=null)return saveBlob(list[0].blob,list[0].name).then(function(){return 1});
        return downloadZip(list,base.trim()).then(function(){return r.N});
      });
    });
  }

  function setCr(sl,j,o){var P=carPlan()[C_idx(sl)],q=P&&P.ph[j];sl.cr=sl.cr||[];sl.cr[j]=Object.assign({fx:q?q.fx:.5,fy:q?q.fy:.4,zoom:q&&q.zoom||1},sl.cr[j]||{},o);save()}
  function C_idx(sl){return car().slides.indexOf(sl)}
  /* panel del carrusel */
  /* editor de un solo slide: todo lo de ese slide, como si fuera una imagen aparte */
  function slideSec(i){
    var C=car(),sl=C.slides[i],N=C.slides.length,out=[],plan=carPlan()[i];
    out.push(h('div',{class:'rd-slnav'},h('button',{type:'button',class:'u-btn sm',onclick:closeSlide},'← Todo el carrusel'),
      h('button',{type:'button',class:'u-btn sm','aria-label':'Slide anterior',disabled:i<1,onclick:function(){openSlide(i-1)}},'‹'),
      h('b',{},'Slide '+(i+1)+' / '+N),
      h('button',{type:'button',class:'u-btn sm','aria-label':'Slide siguiente',disabled:i>=N-1,onclick:function(){openSlide(i+1)}},'›')));
    var sel=h('select',{class:'u-sel',id:'rd-slt',onchange:function(e){sl.t=e.target.value;fillSl(sl);save();drawSide();later(0)}},Object.keys(STYPES).map(function(k){return h('option',{value:k},STYPES[k].name)}));sel.value=sl.t;
    out.push(h('div',{class:'u-field'},h('label',{for:'rd-slt'},'Tipo de slide'),sel,h('p',{class:'u-help'},STYPES[sl.t].desc)));
    function own(key,label,rows,ph){var e=rows?h('textarea',{class:'u-ta',rows:rows,id:'rd-sl-'+key}):h('input',{class:'u-in',type:'text',id:'rd-sl-'+key,placeholder:ph||''});e.value=sl[key]||'';
      e.addEventListener('input',function(){sl[key]=e.value;save();later()});return h('div',{class:'u-field'},h('label',{for:'rd-sl-'+key},label),e)}
    out.push(h('h2',{class:'u-h'},'Texto de este slide'));
    var t=sl.t,shared=h('p',{class:'u-help'},'Estos textos se comparten con la portada y el cierre.');
    if(NEWT[t]){out.push(own('frase',NEWT[t][0],t==='manchas3'?3:2));if(NEWT[t][1])out.push(own('nombre',NEWT[t][1],2));if(t!=='manchas3')out.push(h('p',{class:'u-help'},'Pon *asteriscos* para el acento y / para partir renglones.'))}
    else if(t==='frase'){out.push(own('frase','Frase',4));out.push(h('p',{class:'u-help'},'Pon *asteriscos* para resaltar.'));out.push(own('nombre','Quién lo dijo'))}
    else if(t==='foto')out.push(own('frase','Texto bajo la foto',0,'(opcional)'));
    else if(t==='collage'||t==='mosaico')out.push(own('frase','Etiqueta',0,'Por ejemplo: ALABANZA · 30 MAYO (opcional)'));
    else if(t==='portada'){out.push(field('title','Título',0,'Pon / para partir renglones y *asteriscos* para el acento.'));out.push(field('sub','Texto arriba del título'));out.push(field('date','Fecha'));out.push(field('place','Lugar'));out.push(shared)}
    else if(t==='verso'){out.push(field('verse','Versículo',3));out.push(field('ref','Referencia'))}
    else if(t==='puntos'){out.push(own('frase','Título del slide'));out.push(own('nombre','Puntos (uno por renglón, hasta 5)',5));out.push(h('p',{class:'u-help'},'Pon *asteriscos* para resaltar.'))}
    else if(t==='cierre'){out.push(field('linea','Frase arriba del título'));out.push(field('title','Título'));out.push(field('date','Fecha'));out.push(field('hora','Hora'));out.push(field('place','Lugar'));out.push(field('web','Redes o página'));out.push(shared)}
    var n=plan?plan.rects.length:0;
    if(n){out.push(h('h2',{class:'u-h'},n===1?'Foto':'Fotos'));
      out.push(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Al arrastrar en la vista previa'),h('div',{class:'ts-seg rd-fmt',role:'tablist'},[['foto','Mueve la foto dentro'],['cuadro','Mueve el cuadro completo']].map(function(m){
        return h('button',{type:'button',role:'tab','aria-selected':carMove===m[0]?'true':'false',onclick:function(){carMove=m[0];drawSide()}},m[1])}))));
      if(!photos.length)out.push(h('p',{class:'u-help'},'Elige fotos a la izquierda.'));
      else{for(var j=0;j<n;j++)(function(j){
          var ps=h('select',{class:'u-sel','aria-label':'Foto '+(j+1),onchange:function(e){sl.ph=sl.ph||[];sl.ph[j]=e.target.value===''?null:+e.target.value;if(sl.cr)sl.cr[j]=null;save();drawSide();later(0)}},
            [h('option',{value:''},'Automática')].concat(photos.map(function(_,q){return h('option',{value:q},'Foto '+(q+1))})));ps.value=sl.ph&&sl.ph[j]!=null&&photos[sl.ph[j]]?String(sl.ph[j]):'';
          var q=plan.ph[j],cr=(sl.cr&&sl.cr[j])||{},zv=cr.zoom||(q&&q.zoom)||1,zo=h('output',{},Math.round(zv*100)+'%');
          var zr=h('input',{type:'range',class:'u-rng',min:.5,max:3,step:.05,value:zv,'aria-label':'Zoom de la foto '+(j+1),oninput:function(e){setCr(sl,j,{zoom:+e.target.value});zo.textContent=Math.round(e.target.value*100)+'%';carFast();later(400)}});
          var bk=(sl.box&&sl.box[j]&&sl.box[j].k)||1,bo=h('output',{},Math.round(bk*100)+'%');
          var br=h('input',{type:'range',class:'u-rng',min:.3,max:3,step:.05,value:bk,'aria-label':'Tamaño del cuadro de la foto '+(j+1),oninput:function(e){setBox(sl,j,{k:+e.target.value});bo.textContent=Math.round(e.target.value*100)+'%';carFast();later(400)}});
          out.push(h('div',{class:'rd-slp'},h('img',{src:q&&q.src||'',alt:'','aria-hidden':'true'}),ps,h('span',{class:'rd-slz'},'Zoom ',zo,zr),h('span',{class:'rd-slz'},'Cuadro ',bo,br),
            h('button',{type:'button',class:'u-btn sm','aria-label':'Volver la foto '+(j+1)+' a su lugar',onclick:function(){if(sl.cr)sl.cr[j]=null;if(sl.box)sl.box[j]=null;save();drawSide();later(0)}},'↺ Como venía')));
        })(j);
        out.push(h('p',{class:'u-help'},'Arrastra en la vista previa; la rueda del ratón hace zoom (o agranda el cuadro). El cuadro puede ir a cualquier lugar del slide, incluso salirse del borde.'))}}
    if(t==='foto'||t==='frase'){
      var cs=h('select',{class:'u-sel',id:'rd-slcut',onchange:function(e){var v=e.target.value;sl.cut=v===''?null:v==='1';if(slCut(sl))API.toast('Recortando a la persona… la primera vez necesita internet.');save();drawSide();later(0)}},
        h('option',{value:''},'Como todo el carrusel ('+(C.cut?'recortada':'original')+')'),h('option',{value:'1'},'Persona recortada'),h('option',{value:'0'},'Foto original'));cs.value=sl.cut==null?'':sl.cut?'1':'0';
      out.push(h('h2',{class:'u-h'},'Persona'));out.push(h('div',{class:'u-field'},h('label',{for:'rd-slcut'},'En este slide'),cs));
      if(slCut(sl)&&API.maskControls){var own2=!!sl.mk,mk=sl.mk||Object.assign({},C.mk||{});
        API.maskControls(mk,function(slow,redraw){sl.mk=mk;save();later(slow?400:0);if(redraw||!own2)drawSide()},'rd-slmk').forEach(function(nd){out.push(nd)});
        if(own2)out.push(h('button',{class:'u-btn sm',type:'button',onclick:function(){delete sl.mk;save();drawSide();later(0)}},'Usar el ajuste de todo el carrusel'))}}
    mvSec().forEach(function(n){out.push(n)});
    out.push(h('div',{class:'u-row'},h('button',{class:'u-btn sm',type:'button',onclick:function(){API.toast('Preparando el slide '+(i+1)+'…');downloadCar(i).then(function(){API.toast('Listo: slide '+(i+1)+' descargado')})}},'Descargar solo este slide')));
    return out;
  }
  function carSec(){
    if(carFocus>=0&&carFocus<car().slides.length)return slideSec(carFocus);
    var C=car(),out=[];
    out.push(h('h2',{class:'u-h'},'Carrusel'));
    var ccat=S.ccat||'todos';
    function ccard(k){var K=CARS[k];
      return h('button',{type:'button',role:'radio',class:'rd-pre rd-car','aria-checked':C.preset===k?'true':'false',onclick:function(){C.preset=k;C.slides=presetSlides(k);if(K.shape)C.shape=K.shape;else if(SHAPE_NEW[C.shape])C.shape='cinta';save();drawSide();later(0)}},
        h('b',{},K.name),h('span',{},K.desc+' · '+K.slides.length+' slides'))}
    out.push(catChips(CCATS,ccat,function(k){S.ccat=k;save();drawSide()}));
    CCATS.slice(1).forEach(function(c){if(ccat!=='todos'&&ccat!==c[0])return;var ks=Object.keys(CARS).filter(function(k){return CARS[k].cat===c[0]});if(!ks.length)return;
      if(ccat==='todos')out.push(h('h3',{class:'rd-cath'},c[1]));
      out.push(h('div',{class:'rd-presets',role:'radiogroup','aria-label':c[1]},ks.map(ccard)))});
    out.push(h('p',{class:'u-help'},'Toca un slide para abrirlo: ahí puedes mover sus textos, el logo y el símbolo.'));
    var shp=h('select',{class:'u-sel',id:'rd-shape',onchange:function(e){C.shape=e.target.value;save();later(0)}},Object.keys(SHAPES).map(function(k){return h('option',{value:k},SHAPES[k])}));shp.value=C.shape||'cinta';
    var fo=h('output',{},Math.round((C.forma==null?.9:C.forma)*100)+'%');
    out.push(h('div',{class:'u-field'},h('label',{for:'rd-shape'},'Forma que une los slides'),shp));
    out.push(h('div',{class:'u-field'},h('label',{for:'rd-forma'},'Fuerza de la forma',fo),h('input',{type:'range',class:'u-rng',id:'rd-forma',min:0,max:1,step:.05,value:C.forma==null?.9:C.forma,oninput:function(e){C.forma=+e.target.value;fo.textContent=Math.round(e.target.value*100)+'%';save();later(200)}})));
    var fb=h('select',{class:'u-sel',id:'rd-fbg',onchange:function(e){C.fraseBg=e.target.value;save();drawSide();later(0)}},h('option',{value:'foto'},'Sobre la foto (persona resaltada)'),h('option',{value:'acc'},'Color del lenguaje'),h('option',{value:'dark'},'Oscuro'));fb.value=C.fraseBg||'foto';
    out.push(h('div',{class:'u-field'},h('label',{for:'rd-fbg'},'Fondo de las frases'),fb));
    out.push(h('label',{class:'u-chk',for:'rd-cut'},h('input',{type:'checkbox',id:'rd-cut',checked:!!C.cut,onchange:function(e){C.cut=e.target.checked;save();if(C.cut)API.toast('Recortando personas… la primera vez baja un modelo pequeño y necesita internet.');later(0)}}),'Recortar personas del fondo (en todos los slides)'));
    out.push(h('p',{class:'u-help'},'En los slides de foto y de frase. En cada slide puedes elegir recortada u original. Sale mejor con fotos de una persona clara.'));
    if(C.cut&&API.maskControls){C.mk=C.mk||{};out.push(h('div',{},API.maskControls(C.mk,function(slow,redraw){save();later(slow?400:0);if(redraw)drawSide()},'rd-cmk')))}
    out.push(h('label',{class:'u-chk',for:'rd-nums'},h('input',{type:'checkbox',id:'rd-nums',checked:C.nums!==false,onchange:function(e){C.nums=e.target.checked;save();later(0)}}),'Número en cada slide (1 / 7)'));
    out.push(h('h2',{class:'u-h'},'Slides'));
    out.push(h('p',{class:'u-help'},'Toca un slide en la vista previa (o «Editar») para trabajarlo solo, en grande, como una imagen aparte.'));
    var list=h('ol',{class:'rd-slides'});
    C.slides.forEach(function(sl,i){
      var sel=h('select',{class:'u-sel','aria-label':'Tipo del slide '+(i+1),onchange:function(e){sl.t=e.target.value;fillSl(sl);save();drawSide();later(0)}},Object.keys(STYPES).map(function(k){return h('option',{value:k},STYPES[k].name)}));sel.value=sl.t;
      function mv(d){var j=i+d;if(j<0||j>=C.slides.length)return;C.slides.splice(j,0,C.slides.splice(i,1)[0]);save();drawSide();later(0)}
      var extra=[];
      list.appendChild(h('li',{class:'rd-sl'+(carSel===i?' on':''),'data-i':i},h('div',{class:'rd-slh'},h('b',{},String(i+1)),sel,
        h('button',{type:'button',class:'u-btn sm','aria-label':'Subir slide '+(i+1),onclick:function(){mv(-1)}},'↑'),
        h('button',{type:'button',class:'u-btn sm','aria-label':'Bajar slide '+(i+1),onclick:function(){mv(1)}},'↓'),
        h('button',{type:'button',class:'u-btn sm','aria-label':'Quitar slide '+(i+1),onclick:function(){if(C.slides.length<2)return;C.slides.splice(i,1);save();drawSide();later(0)}},'✕')),
        h('div',{class:'rd-slf'},h('span',{class:'u-help'},STYPES[sl.t].desc+(STYPES[sl.t].n?' · '+STYPES[sl.t].n+(STYPES[sl.t].n===1?' foto':' fotos'):'')),h('button',{type:'button',class:'u-btn sm pri',onclick:function(){openSlide(i)}},'Editar ›'))));
    });
    out.push(list);
    var addSel=h('select',{class:'u-sel','aria-label':'Tipo del slide nuevo'},Object.keys(STYPES).map(function(k){return h('option',{value:k},STYPES[k].name)}));addSel.value='foto';
    out.push(h('div',{class:'u-row'},addSel,h('button',{class:'u-btn sm',type:'button',onclick:function(){if(C.slides.length>=10){API.toast('Instagram permite hasta 10 slides.');return}var at=C.slides.length&&C.slides[C.slides.length-1].t==='cierre'?C.slides.length-1:C.slides.length;C.slides.splice(at,0,newSlide(addSel.value,at));save();drawSide();later(0)}},'+ Agregar slide')));
    var need=carPlan().reduce(function(a,P){return a+P.rects.length},0);
    out.push(h('p',{class:'u-help'},photos.length?('Usa '+need+' huecos de foto con tus '+photos.length+' fotos, en el orden de la izquierda'+(photos.length<need?' (se repiten).':'.')):'Elige fotos a la izquierda: se reparten solas en los slides, en orden.'));
    out.push(h('h2',{class:'u-h'},'Texto'));
    out.push(field('title','Título (portada y cierre)',0,'Pon / para partir renglones y *asteriscos* para el acento.'));
    out.push(field('sub','Texto arriba del título'));
    out.push(field('verse','Versículo',3));out.push(field('ref','Referencia'));
    out.push(field('date','Fecha'));out.push(field('hora','Hora'));out.push(field('place','Lugar'));
    out.push(field('linea','Frase del cierre'));out.push(field('web','Redes o página'));
    return out;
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
    var p=item(),now=presetOf(p),cat=S.pcat||'todos';
    function card(k){var P=PRESETS[k];return h('button',{type:'button',role:'radio',class:'rd-pre','aria-checked':k===now?'true':'false',onclick:function(){var it=item();it.preset=k;it.o={};S.preset=k;save();drawSide();if(photos.length)drawPhotos();later(0)}},
        h('i',{class:'rd-ico rd-ico-'+k,'aria-hidden':'true'}),h('b',{},P.name),h('span',{},P.desc))}
    var grid=h('div',{class:'rd-catlist'},catChips(PCATS,cat,function(k){S.pcat=k;save();drawSide()}));
    PCATS.slice(1).forEach(function(c){if(cat!=='todos'&&cat!==c[0])return;var ks=ORDER.filter(function(k){return PRESETS[k].cat===c[0]});if(!ks.length)return;
      if(cat==='todos')grid.appendChild(h('h3',{class:'rd-cath'},c[1]));
      grid.appendChild(h('div',{class:'rd-presets',role:'radiogroup','aria-label':c[1]},ks.map(card)))});
    return [h('h2',{class:'u-h'},photos.length>1?'Diseño de esta foto':'Diseño'),grid,
      photos.length>1?h('button',{class:'u-btn sm',type:'button',onclick:function(){var it=item();photos.forEach(function(q){q.preset=it.preset;q.o=Object.assign({},it.o||{});if(it.mv)q.mv=JSON.parse(JSON.stringify(it.mv))});API.toast('Listo: '+photos.length+' fotos con el diseño «'+PRESETS[presetOf(it)].name+'»');drawPhotos()}},'Usar este diseño en todas las fotos'):null].concat(mvSec());
  }
  /* recorte de la persona: igual en todos los diseños con foto */
  function cutUI(g){
    var p=item(),P=PRESETS[presetOf(p)];if(P.noPhoto)return null;
    var fan=presetOf(p)==='fantasma',cm=cutMode(g);
    var sel=h('select',{class:'u-sel',id:'rd-g-cut',onchange:function(e){var v=e.target.value;setG('cut',v);if(v)API.toast('Recortando a la persona… la primera vez baja un modelo pequeño y necesita internet.');drawSide()}},
      h('option',{value:''},'No'),h('option',{value:'resaltar'},'Resaltar (fondo oscuro y borroso)'),h('option',{value:'delante'},fan?'Entre las letras gigantes y el texto':'Persona delante del diseño'));sel.value=cm;
    var out=[h('div',{class:'u-field'},h('label',{for:'rd-g-cut'},'Recortar a la persona del fondo'),sel)];
    if(cm){p.o=p.o||{};p.o.mk=p.o.mk||{};var mk=p.o.mk;
      if(cm==='delante')out.push(h('label',{class:'u-chk',for:'rd-g-cutLine'},h('input',{type:'checkbox',id:'rd-g-cutLine',checked:!!g.cutLine,onchange:function(e){setG('cutLine',e.target.checked)}}),'Contorno de color alrededor de la persona'));
      if(API.maskControls)API.maskControls(mk,function(slow,redraw){save();later(slow?350:0);if(redraw)drawSide()},'rd-mk').forEach(function(n){out.push(n)});
      var sl=slotsFor(p,S.fmt);
      if(sl&&sl.length>1){p.nocut=p.nocut||[];
        out.push(h('div',{class:'u-field'},h('span',{class:'u-lab'},'¿A cuáles fotos les quito el fondo?'),
          h('div',{class:'rd-cutpick'},sl.map(function(_,i){var q=slotPhoto(p,i);if(!q||!q.src)return null;var on=!p.nocut[i];
            return h('button',{type:'button',class:'rd-cutb'+(on?' on':''),'aria-pressed':on?'true':'false','aria-label':'Foto '+(i+1)+': '+(on?'recortada':'con su fondo'),
              onclick:function(){p.nocut[i]=on;save();drawSide();later(0)}},h('img',{src:q.src,alt:''}),h('span',{},(on?'✂ Recortada':'▢ Con fondo')))})),
          h('p',{class:'u-help'},'Toca una foto para cambiarla: recortada o con su fondo.')))}
      else out.push(h('p',{class:'u-help'},'Sale mejor con fotos de una persona clara.'))}
    return h('div',{},out);
  }
  function gfxSec(){
    var g=gfx(item());
    var barsSel=h('select',{class:'u-sel',id:'rd-bars',onchange:function(e){setG('bars',e.target.value)}},h('option',{value:'abajo'},'Abajo'),h('option',{value:'arriba'},'Arriba'),h('option',{value:'no'},'Sin gráfico'));barsSel.value=g.bars;
    function chk(k,label){return h('label',{class:'u-chk',for:'rd-g-'+k},h('input',{type:'checkbox',id:'rd-g-'+k,checked:!!g[k],onchange:function(e){setG(k,e.target.checked)}}),label)}
    var out=h('output',{},Math.round((g.sombra||0)*100)+'%');
    return [h('h2',{class:'u-h'},'Gráficos de la marca'),
      h('div',{class:'u-field'},h('label',{for:'rd-bars'},sty()==='permanecemos'?'Franjas verdes':sty()==='vidrio'?'Brillo y destellos':sty()==='firmes'?'Luz azul y cruces':'Luz y prisma'),barsSel),
      chk('sym',sty()==='permanecemos'?'Símbolo de Permanecemos':sty()==='vidrio'?'Rombo junto al título':sty()==='firmes'?'Logo de los 50 años':'Destello junto al título'),chk('logo','Logo de la iglesia'),chk('ref','Referencia arriba a la derecha'),cutUI(g),
      h('div',{class:'u-field'},h('label',{for:'rd-sombra'},'Sombra para leer el texto',out),h('input',{type:'range',class:'u-rng',id:'rd-sombra',min:0,max:1,step:.01,value:g.sombra||0,oninput:function(e){out.textContent=Math.round(e.target.value*100)+'%';setG('sombra',+e.target.value)}})),
      h('p',{class:'u-help'},photos.length>1?'Esto cambia solo en la foto que estás viendo.':'Cada diseño trae sus propios valores; aquí los ajustas.')];
  }
  function textSec(){
    var F=PRESETS[presetOf(item())].fields,out=[h('h2',{class:'u-h'},'Texto')];
    F.forEach(function(k){
      if(k==='title')out.push(field('title','Título',0,'Pon / para partir el título en renglones y *asteriscos* para el acento.'));
      else if(k==='sub')out.push(field('sub','Texto arriba del título'));
      else if(k==='linea')out.push(field('linea','Línea debajo del título'));
      else if(k==='orador')out.push(field('orador',F.indexOf('orador2')>=0?'Invitado 1':'Predica / invitado'));
      else if(k==='orador2')out.push(field('orador2','Invitado 2'));
      else if(k==='rol1')out.push(field('rol1','Qué hace el invitado 1','','Por ejemplo: Predica'));
      else if(k==='rol2')out.push(field('rol2','Qué hace el invitado 2','','Por ejemplo: Saxofón'));
      else if(k==='agenda')out.push(field('agenda','Agenda',5,'Un día por renglón: Día | Actividad | Hora. La hora es opcional.'));
      else if(k==='num')out.push(field('num','Número grande'));
      else if(k==='anio')out.push(field('anio','Año (en grande)'));
      else if(k==='numsub')out.push(field('numsub','Debajo del número'));
      else if(k==='firma')out.push(field('firma','Firma junto al símbolo'));
      else if(k==='hora')out.push(field('hora','Hora'));
      else if(k==='web')out.push(field('web','Redes o página'));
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
    return h('div',{class:'u-field'},h('span',{class:'u-lab'},'LUT de cine'),PM.lutPicker(h,function(){bakeCache={};drawSide();later(0)},API.toast,sty()));
  }
  function drawPhotos(){
    el.thumbs.innerHTML='';
    if(!photos.length){el.thumbs.appendChild(h('p',{class:'ts-empty'},'Todavía no hay fotos. Elige una o varias.'));return}
    photos.forEach(function(p,i){
      el.thumbs.appendChild(h('div',{class:'rd-th'+(i===cur?' on':'')},
        h('button',{type:'button',class:'rd-thb','aria-label':'Usar foto '+(i+1)+' ('+PRESETS[presetOf(p)].name+')','aria-pressed':i===cur?'true':'false',onclick:function(){cur=i;drawPhotos();drawFocus();drawSide();drawZoom();later(0)}},h('img',{src:p.src,alt:''}),h('span',{class:'rd-tag'},PRESETS[presetOf(p)].name)),
        h('button',{type:'button',class:'rd-x','aria-label':'Quitar foto '+(i+1),onclick:function(){photos.splice(i,1);fixIdx(i);if(cur>=photos.length)cur=photos.length-1;drawPhotos();drawFocus();drawSide();later(0)}},'✕')));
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
  /* carrusel: qué slide y qué hueco hay bajo el dedo */
  function carHit(e){if(!carLay)return null;var r=el.cv.getBoundingClientRect(),k=el.cv.width/r.width,X=(e.clientX-r.left)*k,Y=(e.clientY-r.top)*k,L=carLay;
    var col=L.focus!=null?0:Math.floor(X/(L.W+L.g)),row=L.focus!=null?0:Math.floor(Y/(L.H+L.g)),i=L.focus!=null?L.focus:row*L.cols+col;if(col>=L.cols||i>=L.N||i<0||X>L.cols*(L.W+L.g)||(L.focus!=null&&(X>L.W||Y>L.H)))return null;
    var ux=(X-col*(L.W+L.g))/L.s,uy=(Y-row*(L.H+L.g))/L.s,P=carPlan()[i];if(!P)return null;
    /* fotos del slide de al lado (van encima, así que se revisan primero) que cruzan la orilla */
    var fu=FMT[S.fmt].u,pl=carPlan();for(var d=-1;d<=1;d+=2){var Q=pl[i+d];if(!Q)continue;var vx=ux-d*fu;
      for(var j2=Q.rects.length-1;j2>=0;j2--){var R2=Q.rects[j2];if(vx>=R2[0]&&vx<=R2[0]+R2[2]&&uy>=R2[1]&&uy<=R2[1]+R2[3]&&Q.ph[j2]&&(R2[0]<0||R2[0]+R2[2]>fu))return {i:i+d,j:j2,P:Q,R:R2,k:k}}}
    for(var j=P.rects.length-1;j>=0;j--){var R=P.rects[j];if(ux>=R[0]&&ux<=R[0]+R[2]&&uy>=R[1]&&uy<=R[1]+R[3]&&P.ph[j])return {i:i,j:j,P:P,R:R,k:k}}
    return {i:i,j:-1,P:P}}
  function openSlide(i){carFocus=i;carSel=i;drawSide();drawFmt();el.side.scrollTop=0;later(0)}
  function closeSlide(){carFocus=-1;drawSide();drawFmt();later(0)}
  function selSlide(i){if(carSel===i)return;carSel=i;drawSide();var li=el.side.querySelector('.rd-sl[data-i="'+i+'"]');if(li&&li.scrollIntoView)li.scrollIntoView({block:'nearest'})}
  function bindCarDrag(){
    var st=null;
    var moved=false,down=null;
    el.cv.addEventListener('click',function(e){if(!isCar()||moved)return;var hit=carHit(e);if(!hit){selectHole(null);return}if(hit.j>=0){selectHole(hit.i,hit.j);return}selectHole(null);if(carFocus<0)openSlide(hit.i)});
    el.cv.addEventListener('dblclick',function(e){if(!isCar()||carFocus>=0)return;var hit=carHit(e);if(hit)openSlide(hit.i)});
    el.cv.addEventListener('pointerdown',function(e){if(!isCar())return;moved=false;down={x:e.clientX,y:e.clientY};var hit=carHit(e);if(!hit)return;if(hit.j<0)return;
      el.cv.setPointerCapture(e.pointerId);var q=hit.P.ph[hit.j];var bx=(hit.P.sl.box&&hit.P.sl.box[hit.j])||{};st={hit:hit,x:e.clientX,y:e.clientY,fx:q.fx,fy:q.fy,z:q.zoom||1,iw:q.iw||16,ih:q.ih||9,box:carFocus>=0&&carMove==='cuadro',dx:bx.dx||0,dy:bx.dy||0};el.cv.classList.add('grab')});
    el.cv.addEventListener('pointermove',function(e){if(!st||!isCar())return;if(down&&Math.abs(e.clientX-down.x)+Math.abs(e.clientY-down.y)>5)moved=true;if(!moved)return;var R=st.hit.R,asp=R[2]/R[3],ia=st.iw/st.ih,cf=ia>asp?[asp/ia/st.z,1/st.z]:[1/st.z,ia/asp/st.z];
      var pw=R[2]*carLay.s/st.hit.k,phh=R[3]*carLay.s/st.hit.k,sl=st.hit.P.sl;
      if(st.box){var kk=st.hit.k/carLay.s;setBox(sl,st.hit.j,{dx:st.dx+(e.clientX-st.x)*kk,dy:st.dy+(e.clientY-st.y)*kk});carFast();return}
      setCr(sl,st.hit.j,{fx:Math.min(1,Math.max(0,st.fx-(e.clientX-st.x)/pw*cf[0])),fy:Math.min(1,Math.max(0,st.fy-(e.clientY-st.y)/phh*cf[1]))});carFast()});
    function end(){if(!st)return;st=null;el.cv.classList.remove('grab');if(moved)later(0)}
    el.cv.addEventListener('pointerup',end);el.cv.addEventListener('pointercancel',end);
    el.cv.addEventListener('wheel',function(e){if(!isCar())return;var hit=carHit(e);if(!hit||hit.j<0)return;e.preventDefault();var q=hit.P.ph[hit.j];
      if(carFocus>=0&&carMove==='cuadro'){var b0=(hit.P.sl.box&&hit.P.sl.box[hit.j])||{};setBox(hit.P.sl,hit.j,{k:Math.max(.3,Math.min(3,(b0.k||1)*(e.deltaY<0?1.06:1/1.06)))});carFast();later(400);return}
      setCr(hit.P.sl,hit.j,{zoom:Math.max(.5,Math.min(3,Math.round((q.zoom||1)*(e.deltaY<0?1.08:1/1.08)*100)/100))});carFast();later(400)},{passive:false});
  }
  var carBusy=false,carAgain=false;
  function carFast(){if(carBusy){carAgain=true;return}carBusy=true;carPreview(true).catch(function(){}).then(function(){carBusy=false;if(carAgain){carAgain=false;carFast()}})}
  function bindDrag(){
    bindLayers();bindCarDrag();
    var pts={},start=null,pinch=null;
    function ptsArr(){return Object.keys(pts).map(function(k){return pts[k]})}
    el.cv.addEventListener('pointerdown',function(e){var p=photos[cur];if(!p||isCar())return;el.cv.setPointerCapture(e.pointerId);pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var a=ptsArr();if(a.length===1){var hj=slotAt(e),sl=slotsFor(p,S.fmt),q=sl&&hj>=0?slotPhoto(p,hj):p;q=q||p;start={x:e.clientX,y:e.clientY,fx:q.fx,fy:q.fy,q:q,R:sl&&hj>=0?sl[hj]:areaFor(p,S.fmt),j:hj,mv:false}}else if(a.length===2){pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),z:p.zoom||1};start=null}
      el.cv.classList.add('grab')});
    el.cv.addEventListener('pointermove',function(e){var p=photos[cur];if(!p||!pts[e.pointerId])return;pts[e.pointerId]={x:e.clientX,y:e.clientY};
      var a=ptsArr();
      if(pinch&&a.length===2){setZoom(pinch.z*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/pinch.d);return}
      if(!start)return;if(Math.abs(e.clientX-start.x)+Math.abs(e.clientY-start.y)>5)start.mv=true;if(!start.mv)return;
      var r=el.cv.getBoundingClientRect(),ar=start.R,u=FMT[S.fmt].u,q=start.q,cf=cropFracR(q,ar);
      var aw=r.width*ar[2]/u,ah=r.height*ar[3]/(FMT[S.fmt].H/FMT[S.fmt].W*u);
      q.fx=Math.min(1,Math.max(0,start.fx-(e.clientX-start.x)/aw*cf[0]));q.fy=Math.min(1,Math.max(0,start.fy-(e.clientY-start.y)/ah*cf[1]));fastPreview()});
    function up(e){var st0=start;delete pts[e.pointerId];if(!ptsArr().length){start=null;pinch=null;el.cv.classList.remove('grab');
      if(st0&&!st0.mv&&e.type==='pointerup'){selectHole(st0.j>=0?-1:null,st0.j);return}later(0);drawFocus()}}
    el.cv.addEventListener('pointerup',up);el.cv.addEventListener('pointercancel',up);
    el.cv.addEventListener('wheel',function(e){var p=photos[cur];if(!p||isCar())return;e.preventDefault();var hj=slotAt(e),q=hj>=0?slotPhoto(p,hj):null;
      if(q&&q!==p){q.zoom=Math.max(.5,Math.min(3,Math.round((q.zoom||1)*(e.deltaY<0?1.08:1/1.08)*100)/100));fastPreview();later(350);return}
      setZoom((p.zoom||1)*(e.deltaY<0?1.08:1/1.08),true)},{passive:false});
    /* al pasar el mouse se marca la foto que se puede tocar */
    el.cv.addEventListener('pointermove',function(e){if(e.buttons)return;var hv=hoverHole(e);showBox(el.hov,hv?holeRect(hv.i,hv.j):null);el.cv.classList.toggle('pick',!!hv)});
    el.cv.addEventListener('pointerleave',function(){showBox(el.hov,null);el.cv.classList.remove('pick')});
    el.frame.addEventListener('click',function(e){if(e.target===el.frame)selectHole(null)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sel)selectHole(null)});
    if(window.ResizeObserver)new ResizeObserver(function(){placeSel()}).observe(el.cv);
    window.addEventListener('resize',placeSel);
  }
  /* ---------- Mover capas en la vista previa: tocar, arrastrar, agrandar, quitar ---------- */
  var lsel=null,lmoved=false;
  function lOn(){return isCar()?carFocus>=0:photos.length>0||!!item()}
  function lStore(make){
    if(isCar()){var sl=car().slides[carFocus];if(!sl)return null;if(!sl.mv&&make)sl.mv={};return sl.mv||null}
    var p=item();if(!p)return null;var pk=presetOf(p);if(make){p.mv=p.mv||{};p.mv[pk]=p.mv[pk]||{}}return p.mv&&p.mv[pk]||null}
  function lGet(key){var st=lStore(true);if(!st)return {};st[key]=st[key]||{};return st[key]}
  function lBoxes(){if(!LAYERS||LAYERS.car!==isCar())return [];return LAYERS.boxes.filter(function(b){return b.b&&(!isCar()||b.i===carFocus)})}
  function lUnits(e){var r=el.cv.getBoundingClientRect(),u=FMT[S.fmt].u,k=r.width/u;return {x:(e.clientX-r.left)/k,y:(e.clientY-r.top)/k,k:k}}
  function layerAt(e){if(!lOn())return null;var p=lUnits(e),pad=6/p.k,L=lBoxes();
    for(var n=L.length-1;n>=0;n--){var b=L[n].b;if(p.x>=b[0]-pad&&p.x<=b[2]+pad&&p.y>=b[1]-pad&&p.y<=b[3]+pad)return L[n]}return null}
  function lBoxOf(key){var L=lBoxes();for(var n=0;n<L.length;n++)if(L[n].key===key)return L[n];return null}
  function lRect(b){var cr=el.cv.getBoundingClientRect(),fr=el.frame.getBoundingClientRect(),k=cr.width/FMT[S.fmt].u;
    return {x:cr.left-fr.left+b[0]*k-3,y:cr.top-fr.top+b[1]*k-3,w:(b[2]-b[0])*k+6,h:(b[3]-b[1])*k+6}}
  function lSelect(key){lsel=key?{key:key,car:isCar(),i:carFocus}:null;if(key&&sel)selectHole(null);placeLSel()}
  function placeLSel(){
    if(!el.lBox)return;
    if(lsel&&(lsel.car!==isCar()||lsel.i!==carFocus))lsel=null;
    var bx=lsel&&lBoxOf(lsel.key);if(lsel&&!bx&&!lmoved){lsel=null}
    if(!bx){el.lBox.hidden=true;el.lBar.hidden=true;return}
    var r=lRect(bx.b);showBox(el.lBox,r);el.lBox.style.transform='';el.lBar.hidden=false;el.lName.textContent=mvName(lsel.key);
    var o=(lStore(false)||{})[lsel.key]||{};el.lReset.hidden=!(o.dx||o.dy||(o.k&&o.k!==1));
    var fw=el.frame.clientWidth,bw=el.lBar.offsetWidth||320,bh=el.lBar.offsetHeight||40,top=r.y-bh-10;if(top<4)top=Math.min(r.y+r.h+10,el.frame.clientHeight-bh-4);
    el.lBar.style.left=Math.max(4,Math.min(fw-bw-4,r.x+r.w/2-bw/2))+'px';el.lBar.style.top=top+'px';
  }
  function lRedraw(full){if(isCar())carFast();else fastPreview();if(full)later(300)}
  function lScale(f){if(!lsel)return;var o=lGet(lsel.key);o.k=Math.max(.3,Math.min(4,Math.round((+o.k||1)*f*100)/100));save();lRedraw(true)}
  function lNudge(dx,dy){if(!lsel)return;var o=lGet(lsel.key);o.dx=(+o.dx||0)+dx;o.dy=(+o.dy||0)+dy;save();lRedraw(true)}
  function lHide(){if(!lsel)return;var o=lGet(lsel.key);o.hide=true;save();var n=lsel.key;lsel=null;placeLSel();later(0);drawSide();API.toast('Quitaste «'+mvName(n)+'». Para que vuelva: «Mostrar lo que quitaste».')}
  function lReset(){if(!lsel)return;var st=lStore(false);if(st)delete st[lsel.key];save();later(0);setTimeout(placeLSel,50)}
  function lCount(){var st=lStore(false)||{},m=0,hd=0;Object.keys(st).forEach(function(k){var o=st[k]||{};if(o.hide)hd++;else if(o.dx||o.dy||(o.k&&o.k!==1))m++});return {m:m,h:hd}}
  /* panel: cómo se mueve y cómo volver a como venía */
  function mvSec(){
    var n=lCount(),out=[h('h3',{class:'u-h rd-mvh'},'Mover elementos'),h('p',{class:'u-help'},isCar()&&carFocus<0?'Abre un slide y toca un texto, el logo o el símbolo para moverlo.':'Toca un texto, el logo o el símbolo en la vista previa y arrástralo. Con la barra que sale lo haces más grande, más chico o lo quitas. Flechas del teclado: mover poquito.')];
    var row=h('div',{class:'u-row wrap'});
    if(n.h)row.appendChild(h('button',{class:'u-btn sm',type:'button',onclick:function(){var st=lStore(false)||{};Object.keys(st).forEach(function(k){if(st[k])delete st[k].hide});save();drawSide();later(0)}},'Mostrar lo que quitaste ('+n.h+')'));
    if(n.m||n.h)row.appendChild(h('button',{class:'u-btn sm',type:'button',onclick:function(){if(isCar()){var sl=car().slides[carFocus];if(sl)sl.mv={}}else{var p=item(),pk=presetOf(p);if(p.mv)p.mv[pk]={}}lsel=null;save();drawSide();later(0)}},'Acomodar todo como venía'));
    if(row.children.length)out.push(row);
    return out;
  }
  function bindLayers(){
    var st=null;
    el.cv.addEventListener('pointerdown',function(e){
      if(e.button>0)return;var hit=layerAt(e);if(!hit){if(lsel){lsel=null;placeLSel()}return}
      e.stopImmediatePropagation();e.preventDefault();try{el.cv.setPointerCapture(e.pointerId)}catch(x){}
      if(!lsel||lsel.key!==hit.key)lSelect(hit.key);
      var o=lGet(hit.key),p=lUnits(e);st={key:hit.key,x:e.clientX,y:e.clientY,dx:+o.dx||0,dy:+o.dy||0,k:p.k,b:hit.b.slice(),mv:false};lmoved=false;el.cv.classList.add('grab')},true);
    el.cv.addEventListener('pointermove',function(e){
      if(!st){if(!e.buttons&&lOn()){var hv=layerAt(e);if(hv){e.stopImmediatePropagation();showBox(el.hov,lRect(hv.b));el.cv.classList.add('mvable');return}el.cv.classList.remove('mvable')}return}
      e.stopImmediatePropagation();var ddx=(e.clientX-st.x)/st.k,ddy=(e.clientY-st.y)/st.k;if(!st.mv&&Math.abs(ddx)+Math.abs(ddy)<4/st.k)return;st.mv=true;lmoved=true;
      /* se pega al centro (línea guía) */
      var u=FMT[S.fmt].u,cx=(st.b[0]+st.b[2])/2+ddx,snap=Math.abs(cx-u/2)<8/st.k;if(snap)ddx=u/2-(st.b[0]+st.b[2])/2;
      el.guide.hidden=!snap;if(snap){var cr=el.cv.getBoundingClientRect(),fr=el.frame.getBoundingClientRect();el.guide.style.left=(cr.left-fr.left+cr.width/2)+'px';el.guide.style.top=(cr.top-fr.top)+'px';el.guide.style.height=cr.height+'px'}
      var o=lGet(st.key);o.dx=Math.round((st.dx+ddx)*10)/10;o.dy=Math.round((st.dy+ddy)*10)/10;
      el.lBox.style.transform='translate('+(ddx*st.k)+'px,'+(ddy*st.k)+'px)';el.lBar.hidden=true;showBox(el.hov,null);lRedraw(false)},true);
    function end(e){if(!st)return;e.stopImmediatePropagation();var was=st.mv;st=null;el.cv.classList.remove('grab');el.guide.hidden=true;if(was){save();later(0);setTimeout(function(){lmoved=false;placeLSel()},400)}else{lmoved=false;placeLSel()}}
    el.cv.addEventListener('pointerup',end,true);el.cv.addEventListener('pointercancel',end,true);
    el.cv.addEventListener('click',function(e){if(layerAt(e)||lmoved)e.stopImmediatePropagation()},true);
    el.cv.addEventListener('dblclick',function(e){if(lsel&&layerAt(e))e.stopImmediatePropagation()},true);
    el.cv.addEventListener('wheel',function(e){if(!lsel)return;var hit=layerAt(e);if(!hit||hit.key!==lsel.key)return;e.stopImmediatePropagation();e.preventDefault();lScale(e.deltaY<0?1.05:1/1.05)},{capture:true,passive:false});
    /* agrandar o achicar con la esquina */
    var rs=null;
    el.lGrip.addEventListener('pointerdown',function(e){if(!lsel)return;e.preventDefault();e.stopPropagation();el.lGrip.setPointerCapture(e.pointerId);var o=lGet(lsel.key),r=el.lBox.getBoundingClientRect();rs={k:+o.k||1,cx:r.left+r.width/2,cy:r.top+r.height/2,d:Math.max(10,Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2)))}});
    el.lGrip.addEventListener('pointermove',function(e){if(!rs||!lsel)return;var f=Math.hypot(e.clientX-rs.cx,e.clientY-rs.cy)/rs.d,o=lGet(lsel.key);o.k=Math.max(.3,Math.min(4,Math.round(rs.k*f*100)/100));el.lBox.style.transform='scale('+f+')';el.lBar.hidden=true;lRedraw(false)});
    function gEnd(){if(!rs)return;rs=null;save();later(0);setTimeout(placeLSel,400)}
    el.lGrip.addEventListener('pointerup',gEnd);el.lGrip.addEventListener('pointercancel',gEnd);
    document.addEventListener('keydown',function(e){if(!lsel||el.lBox.hidden)return;var t=e.target,tg=t&&t.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||t&&t.isContentEditable)return;
      var d=e.shiftKey?10:2,k=e.key;
      if(k==='ArrowLeft'){lNudge(-d,0)}else if(k==='ArrowRight'){lNudge(d,0)}else if(k==='ArrowUp'){lNudge(0,-d)}else if(k==='ArrowDown'){lNudge(0,d)}
      else if(k==='Delete'||k==='Backspace'){lHide()}else if(k==='Escape'){lSelect(null)}else return;e.preventDefault()});
  }
  /* ---------- Fotos seleccionables en la vista previa (como al tocar un elemento en un editor gráfico) ----------
     Una imagen: los huecos son los slots del diseño (i = -1). Carrusel: i = slide, j = hueco. */
  var sel=null,pendingHole=null;
  function cropFracR(q,R){var asp=R[2]/R[3],ia=(q.iw||16)/(q.ih||9),z=q.zoom||1;return ia>asp?[asp/ia/z,1/z]:[1/z,ia/asp/z]}
  function slotAt(e){var p=item(),sl=slotsFor(p,S.fmt);if(!sl||!photos.length)return -1;var r=el.cv.getBoundingClientRect(),s=r.width/FMT[S.fmt].u,X=(e.clientX-r.left)/s,Y=(e.clientY-r.top)/s;
    for(var j=sl.length-1;j>=0;j--){var R=sl[j];if(X>=R[0]&&X<=R[0]+R[2]&&Y>=R[1]&&Y<=R[1]+R[3])return j}return -1}
  function hoverHole(e){if(isCar()){var h0=carHit(e);return h0&&h0.j>=0?{i:h0.i,j:h0.j}:null}var j=slotAt(e);return j>=0?{i:-1,j:j}:null}
  function holeRect(i,j){
    var cr=el.cv.getBoundingClientRect(),fr=el.frame.getBoundingClientRect();if(!cr.width||!el.cv.width)return null;var k=cr.width/el.cv.width,R,X,Y,sc,cx,cy,cw,ch;
    if(isCar()){var L=carLay,P=carPlan()[i];if(!L||!P||!P.rects[j])return null;var col,row;if(L.focus!=null){if(L.focus!==i)return null;col=0;row=0}else{col=i%L.cols;row=Math.floor(i/L.cols)}
      R=P.rects[j];sc=L.s;cx=col*(L.W+L.g);cy=row*(L.H+L.g);cw=L.W;ch=L.H}
    else{var sl=slotsFor(item(),S.fmt);if(!sl||!sl[j])return null;R=sl[j];sc=el.cv.width/FMT[S.fmt].u;cx=0;cy=0;cw=el.cv.width;ch=el.cv.height}
    X=Math.max(cx,cx+R[0]*sc);Y=Math.max(cy,cy+R[1]*sc);var X2=Math.min(cx+cw,cx+(R[0]+R[2])*sc),Y2=Math.min(cy+ch,cy+(R[1]+R[3])*sc);if(X2<=X||Y2<=Y)return null;
    return {x:cr.left-fr.left+X*k,y:cr.top-fr.top+Y*k,w:(X2-X)*k,h:(Y2-Y)*k};
  }
  function showBox(b,r){if(!b)return;if(!r){b.hidden=true;return}b.hidden=false;b.style.left=r.x+'px';b.style.top=r.y+'px';b.style.width=r.w+'px';b.style.height=r.h+'px'}
  function holePhoto(i,j){if(isCar()){var P=carPlan()[i];return P&&P.ph[j]?photos.indexOf(P.ph[j]):-1}var q=slotPhoto(item(),j);return q?photos.indexOf(q):-1}
  function assignHole(i,j,n){
    if(isCar()){var sl=car().slides[i];if(!sl)return;sl.ph=sl.ph||[];sl.ph[j]=n;if(sl.cr)sl.cr[j]=null;save();drawSide()}
    else{var p=item();p.sp=p.sp||[];p.sp[j]=n}
    later(0);
  }
  function fixIdx(i){function f(a){return a?a.map(function(n){return n==null?null:n===i?null:n>i?n-1:n}):a}
    photos.forEach(function(q){if(q.sp)q.sp=f(q.sp)});car().slides.forEach(function(sl){if(sl.ph)sl.ph=f(sl.ph)});sel=null;placeSel()}
  function selectHole(i,j){sel=i==null||j==null||j<0?null:{i:i,j:j,car:isCar()};if(sel&&lsel){lsel=null;placeLSel()}el.pick.hidden=true;placeSel()}
  function placeSel(){
    if(!el.selBox)return;placeLSel();
    var r=sel&&sel.car===isCar()?holeRect(sel.i,sel.j):null;if(sel&&!r)sel=null;
    showBox(el.selBox,r);el.selBar.hidden=!r;if(!r){el.pick.hidden=true;return}
    el.selEdit.hidden=!(isCar()&&carFocus<0);
    var fw=el.frame.clientWidth,bw=el.selBar.offsetWidth||260,bh=el.selBar.offsetHeight||40;
    var top=r.y-bh-10;if(top<4)top=Math.min(r.y+r.h+10,el.frame.clientHeight-bh-4);
    el.selBar.style.left=Math.max(4,Math.min(fw-bw-4,r.x+r.w/2-bw/2))+'px';el.selBar.style.top=top+'px';
    if(!el.pick.hidden)placePick();
  }
  function placePick(){var fw=el.frame.clientWidth,fh=el.frame.clientHeight,b=el.selBar,pw=el.pick.offsetWidth||300,ph=el.pick.offsetHeight||200;
    var top=b.offsetTop+b.offsetHeight+6;if(top+ph>fh-4)top=Math.max(4,b.offsetTop-ph-6);
    el.pick.style.left=Math.max(4,Math.min(fw-pw-4,b.offsetLeft))+'px';el.pick.style.top=top+'px'}
  function openPick(){
    if(!sel)return;var now=holePhoto(sel.i,sel.j),box=el.pick;box.innerHTML='';
    box.appendChild(h('b',{class:'rd-pickt'},'Elige la foto para este cuadro'));
    var grid=h('div',{class:'rd-pickg'});
    photos.forEach(function(q,n){grid.appendChild(h('button',{type:'button',class:'rd-pickb','aria-pressed':n===now?'true':'false','aria-label':'Foto '+(n+1),onclick:function(){assignHole(sel.i,sel.j,n);box.hidden=true}},h('img',{src:q.src,alt:''}),h('span',{},String(n+1))))});
    grid.appendChild(h('button',{type:'button',class:'rd-pickb rd-pickup',onclick:function(){pendingHole={i:sel.i,j:sel.j};box.hidden=true;el.file.click()}},h('b',{'aria-hidden':'true'},'+'),h('span',{},'Subir')));
    box.appendChild(grid);box.hidden=false;placePick();
    var f=box.querySelector('[aria-pressed="true"]')||box.querySelector('button');if(f)f.focus();
  }
  function drawFmt(){
    [].forEach.call(el.fmt.children,function(b){b.setAttribute('aria-selected',b.getAttribute('data-f')===S.fmt?'true':'false')});
    [].forEach.call(el.mode.children,function(b){b.setAttribute('aria-selected',b.getAttribute('data-k')===(isCar()?'carrusel':'una')?'true':'false')});
    el.dl1.textContent=isCar()?'Descargar carrusel ('+car().slides.length+')':'Descargar PNG';el.dl2.hidden=isCar();el.tools.hidden=isCar();
    el.size.textContent=FMT[S.fmt].size+(sty()==='permanecemos'&&look().destello?' · con Destello':'');
    drawStrip();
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
  /* ---------- Estudio estilo Canva: barra de íconos, panel que se abre y tira de páginas ---------- */
  var IC={
    diseno:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    slides:'<rect x="3" y="7" width="12" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v10"/>',
    texto:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    fotos:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
    elementos:'<circle cx="8" cy="8" r="4"/><path d="M14 20l3.5-6 3.5 6z"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M15 4h5v5h-5z"/>',
    estilo:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 22 9.8C22 6 17.5 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7" r="1.2"/>',
    tamano:'<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>'};
  var PANES={diseno:'Diseño',slides:'Slides',texto:'Texto',fotos:'Fotos',elementos:'Elementos',estilo:'Estilo',tamano:'Tamaño'};
  var pane='diseno',paneWas=null;
  function panesNow(){return isCar()?['diseno','slides','texto','fotos','estilo','tamano']:['diseno','texto','fotos','elementos','estilo','tamano']}
  function ico(k){var sp=document.createElement('span');sp.className='cv-ic';sp.setAttribute('aria-hidden','true');sp.innerHTML='<svg viewBox="0 0 24 24">'+IC[k]+'</svg>';return sp}
  function drawRail(){
    var list=panesNow();if(list.indexOf(pane)<0)pane='diseno';
    var on=carFocus>=0&&isCar()?'slides':pane;
    el.rail.innerHTML='';
    list.forEach(function(k){
      el.rail.appendChild(h('button',{type:'button',class:'cv-ri','aria-current':k===on?'true':'false',onclick:function(){
        if(carFocus>=0&&isCar()){carFocus=-1;later(0)}
        pane=k;drawSide();el.side.scrollTop=0}},ico(k),h('span',{},PANES[k])));
    });
    TFX.glide('rail-redes',el.rail.querySelector('[aria-current="true"]'));
  }
  function estiloSec(){
    var out=[h('h2',{class:'u-h'},'Lenguaje de diseño')];
    out.push(h('div',{class:'rd-styles',role:'radiogroup','aria-label':'Lenguaje de diseño'},Object.keys(STY).map(function(k){var T=STY[k];
      return h('button',{type:'button',role:'radio',class:'rd-sty','aria-checked':k===sty()?'true':'false',onclick:function(){S.style=k;save();bakeCache={};drawSide();drawFmt();later(0);if(window.TS_syncTheme)TS_syncTheme(k,'redes')}},
        h('span',{class:'rd-sw','aria-hidden':'true'},T.sw.map(function(c){return h('i',{style:'background:'+c})})),h('b',{},T.name),h('span',{},T.desc))})));
    if(sty()!=='permanecemos'){
      out.push(h('h2',{class:'u-h'},'Fotos'));
      out.push(h('p',{class:'u-help'},sty()==='resplandor'?'Las fotos llevan el efecto Resplandor (azul de concierto, luz cálida y prismas) igual que en las diapositivas. Tarda un poco más.':sty()==='firmes'?'En Firmes en Jesús las fotos van sin filtro, salvo que les pongas un LUT o efectos aquí abajo.':'En Vidrio estelar las fotos van sin filtro, salvo que les pongas un LUT o efectos aquí abajo.'));
      out.push(lutBox());
      out.push(PM.fxPanel(h,function(redraw){bakeCache={};if(redraw)drawSide();later(0)},sty()));
      return out;
    }
    out.push(h('h2',{class:'u-h'},'Cine Verde'));
    out.push(lutBox());
    out.push(slider('lut','LUT',1,'60 % es el valor del manual.'));
    out.push(slider('verde','Toque verde',1,'35 % es el valor del manual. Si una cara se ve verde o gris, bájalo.'));
    out.push(h('h2',{class:'u-h'},'Destello'));
    out.push(h('label',{class:'u-chk',for:'rd-dest'},h('input',{type:'checkbox',id:'rd-dest',checked:look().destello,onchange:function(e){S.pmLook=S.pmLook||{};S.pmLook.destello=e.target.checked;save();drawFmt();later(0)}}),'Aplicar Destello'));
    ['bloom','estela','prisma','ca','grano'].forEach(function(k){out.push(slider(k,{bloom:'Bloom',estela:'Estela',prisma:'Prisma',ca:'Aberración cromática',grano:'Grano'}[k]))});
    out.push(h('button',{class:'u-btn sm',type:'button',onclick:function(){S.pmLook={};save();drawSide();drawFmt();later(0)}},'Volver a los valores del manual'));
    return out;
  }
  function fotosSec(){
    var out=[h('button',{class:'u-btn pri cv-wide',type:'button',onclick:function(){el.file.click()}},'+ Subir fotos'),
      h('p',{class:'u-help'},'Se reducen solas y solo viven mientras la app está abierta. Cada foto guarda su propio diseño.')];
    if(isCar()){out.push(h('h2',{class:'u-h'},'Tus fotos'));out.push(el.thumbs);out.push(h('p',{class:'u-help'},'Se reparten solas en los slides, en este orden.'))}
    else{out.push(h('p',{class:'u-help'},photos.length?'Tus fotos están abajo, en la tira de páginas. Toca una para trabajarla.':'Cuando subas fotos aparecen abajo, como páginas.'));out.push(el.focus)}
    return out;
  }
  /* parte el panel del carrusel en Diseño, Slides y Texto */
  function carPart(k){
    var all=carSec(),parts={diseno:[],slides:[],texto:[]},cur='diseno';
    all.forEach(function(n){if(!n)return;if(n.tagName==='H2'){var t=n.textContent;if(t==='Slides')cur='slides';else if(t==='Texto')cur='texto'}parts[cur].push(n)});
    return parts[k];
  }
  function drawSide(){
    var b=el.side,keep=b.scrollTop,focus=isCar()&&carFocus>=0&&carFocus<car().slides.length;b.innerHTML='';
    drawRail();
    var nodes,title;
    if(focus){nodes=slideSec(carFocus);title='Slide '+(carFocus+1)}
    else{
      title=PANES[pane];
      nodes=pane==='estilo'?estiloSec():pane==='tamano'?sizeSec():pane==='fotos'?fotosSec():
        isCar()?carPart(pane):pane==='texto'?textSec():pane==='elementos'?gfxSec():presetSec();
    }
    nodes=(nodes||[]).filter(Boolean);
    if(nodes[0]&&nodes[0].tagName==='H2')nodes.shift();
    b.appendChild(h('h2',{class:'cv-ptitle'},title));
    nodes.forEach(function(n){b.appendChild(n)});
    b.scrollTop=keep;drawStrip();
    if(paneWas!==title){if(paneWas)[].slice.call(b.children,0,8).forEach(function(n){TFX.play(n,[{opacity:0,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:220})});paneWas=title}
  }
  /* tira de abajo: las fotos (una imagen) o los slides (carrusel) */
  function drawStrip(){
    if(!el.strip)return;var st=el.strip;st.innerHTML='';
    if(!isCar()){
      st.appendChild(el.thumbs);
      st.appendChild(h('button',{type:'button',class:'cv-add',onclick:function(){el.file.click()}},h('b',{'aria-hidden':'true'},'+'),h('span',{},photos.length?'Más fotos':'Subir fotos')));
      return;
    }
    var C=car();
    st.appendChild(h('button',{type:'button',class:'cv-chip cv-all','aria-current':carFocus<0?'true':'false',onclick:function(){if(carFocus>=0)closeSlide()}},h('b',{},'Todo'),h('span',{},C.slides.length+' slides')));
    C.slides.forEach(function(sl,i){
      st.appendChild(h('button',{type:'button',class:'cv-chip','aria-current':carFocus===i?'true':'false','aria-label':'Editar slide '+(i+1)+': '+STYPES[sl.t].name,onclick:function(){openSlide(i)}},h('b',{},String(i+1)),h('span',{},STYPES[sl.t].name)));
    });
    st.appendChild(h('button',{type:'button',class:'cv-add',onclick:function(){if(carFocus>=0){carFocus=-1;later(0)}pane='slides';drawSide();el.side.scrollTop=el.side.scrollHeight}},h('b',{'aria-hidden':'true'},'+'),h('span',{},'Slide')));
  }
  function build(){
    var wrap=h('section',{class:'rd-studio',id:'rdStudio',hidden:true,'aria-label':'Redes'});
    el.file=h('input',{type:'file',accept:'image/*',multiple:true,hidden:true,onchange:function(e){addFiles(e.target.files);e.target.value=''}});
    el.fmt=h('div',{class:'ts-seg rd-fmt',role:'tablist','aria-label':'Formato'},Object.keys(FMT).map(function(k){return h('button',{type:'button',role:'tab','data-f':k,onclick:function(){S.fmt=k;save();drawFmt();later(0)}},FMT[k].name)}));
    el.size=h('span',{class:'u-help rd-size'});
    el.mode=h('div',{class:'ts-seg rd-fmt rd-mode',role:'tablist','aria-label':'Qué hacer'},[['una','Una imagen'],['carrusel','Carrusel']].map(function(m){return h('button',{type:'button',role:'tab','data-k':m[0],onclick:function(){S.mode=m[0];carFocus=-1;save();drawFmt();drawSide();later(0)}},m[1])}));
    el.thumbs=h('div',{class:'rd-thumbs'});el.focus=h('div',{});
    el.rail=h('nav',{class:'cv-rail','aria-label':'Herramientas'});
    el.cv=h('canvas',{class:'rd-cv','aria-label':'Vista previa: arrastra para mover la foto'});
    el.zv=h('output',{class:'rd-zv'},'—');el.state=h('div',{class:'u-status',role:'status','aria-live':'polite'});
    el.dl1=h('button',{class:'u-btn pri',type:'button',onclick:function(){if(isCar()){API.toast('Preparando el carrusel en alta…');downloadCar().then(function(n){API.toast('Listo: '+n+' imágenes del carrusel en un solo ZIP')},function(){API.toast('No se pudo armar el ZIP. Intenta de nuevo.')});return}if(!photos.length&&!PRESETS[presetOf(item())].noPhoto){API.toast('Primero elige una foto (o usa el diseño «Degradado», que no la necesita).');return}API.toast('Preparando la imagen en alta…');download().then(function(){API.toast('Listo: imagen descargada')})}},'Descargar PNG');
    el.dl2=h('button',{class:'u-btn',type:'button',onclick:function(){if(photos.length<2){API.toast('Esto es para cuando eliges varias fotos.');return}API.toast('Preparando '+photos.length+' imágenes en un ZIP…');downloadAll().then(function(n){API.toast('Listo: '+n+' imágenes en un solo ZIP')},function(){API.toast('No se pudo armar el ZIP. Intenta de nuevo.')})}},'Descargar todas');
    el.tools=h('div',{class:'rd-tools'},h('span',{class:'rd-hint'},'Arrastra la foto para moverla'),
      h('div',{class:'rd-zoom'},h('button',{class:'u-btn sm',type:'button','aria-label':'Alejar',onclick:function(){var p=photos[cur];if(p)setZoom((p.zoom||1)/1.15,true)}},'−'),el.zv,
        h('button',{class:'u-btn sm',type:'button','aria-label':'Acercar',onclick:function(){var p=photos[cur];if(p)setZoom((p.zoom||1)*1.15,true)}},'+'),
        h('button',{class:'u-btn sm',type:'button',onclick:function(){var p=photos[cur];if(!p)return;p.zoom=1;p.fx=.5;p.fy=.42;drawZoom();drawFocus();later(0)}},'Centrar')));
    el.strip=h('div',{class:'cv-pages rd-pages','aria-label':'Páginas'});
    var mid=h('main',{class:'rd-mid'},
      h('div',{class:'cv-tb rd-top'},el.mode,el.fmt,el.size,h('span',{class:'sp'}),h('button',{class:'u-btn',type:'button',title:'Tres pasos: actividad, foto y descargar',onclick:quick},'Diseño rápido'),el.dl2,el.dl1),
      el.frame=h('div',{class:'rd-frame'},el.cv,
        el.hov=h('div',{class:'rd-hov',hidden:true,'aria-hidden':'true'}),
        el.selBox=h('div',{class:'rd-selbox',hidden:true,'aria-hidden':'true'},['nw','n','ne','e','se','s','sw','w'].map(function(k){return h('i',{class:'rd-hd rd-hd-'+k})})),
        el.selBar=h('div',{class:'rd-selbar',hidden:true,role:'toolbar','aria-label':'Foto seleccionada'},
          h('button',{type:'button',class:'u-btn sm pri',onclick:function(){if(el.pick.hidden)openPick();else el.pick.hidden=true}},'Cambiar foto'),
          el.selEdit=h('button',{type:'button',class:'u-btn sm',onclick:function(){if(sel)openSlide(sel.i)}},'Editar slide'),
          h('span',{class:'rd-selhint'},'Arrastra para encuadrar'),
          h('button',{type:'button',class:'u-btn sm','aria-label':'Quitar selección',onclick:function(){selectHole(null)}},'✕')),
        el.pick=h('div',{class:'rd-pick',hidden:true,role:'dialog','aria-label':'Elegir foto'}),
        el.guide=h('div',{class:'rd-guide',hidden:true,'aria-hidden':'true'}),
        el.lBox=h('div',{class:'rd-lbox',hidden:true,'aria-hidden':'true'},el.lGrip=h('i',{class:'rd-lgrip',title:'Arrastra para agrandar o achicar'})),
        el.lBar=h('div',{class:'rd-selbar rd-lbar',hidden:true,role:'toolbar','aria-label':'Elemento seleccionado'},
          el.lName=h('b',{class:'rd-lname'},''),
          h('button',{type:'button',class:'u-btn sm','aria-label':'Más chico',title:'Más chico',onclick:function(){lScale(1/1.1)}},'A−'),
          h('button',{type:'button',class:'u-btn sm','aria-label':'Más grande',title:'Más grande',onclick:function(){lScale(1.1)}},'A+'),
          el.lReset=h('button',{type:'button',class:'u-btn sm',onclick:lReset},'Volver a su lugar'),
          h('button',{type:'button',class:'u-btn sm',onclick:lHide},'Quitar'),
          h('button',{type:'button',class:'u-btn sm','aria-label':'Quitar selección',onclick:function(){lSelect(null)}},'✕'))),
      el.tools,el.strip,el.state,el.file);
    el.side=h('aside',{class:'u-box rd-side','aria-label':'Panel de edición'});
    wrap.appendChild(el.rail);wrap.appendChild(el.side);wrap.appendChild(mid);
    document.querySelector('.u-app').appendChild(wrap);
    drawFmt();drawPhotos();drawSide();bindDrag();drawZoom();
  }
  PM.onLuts(function(){bakeCache={};if(el.cv){drawSide();later(0)}});
  /* Desde Anuncios («Historia o post»): una imagen nueva con los datos del anuncio. Es una opción: Anuncios no cambia.
     o = {fmt, title, date, hora, place, sub, verse, ref, photo, fx, fy, preset} */
  function fromAnuncio(o){
    o=o||{};
    var ready=o.photo?new Promise(function(res){var im=new Image();im.onload=function(){res({w:im.naturalWidth,h:im.naturalHeight})};im.onerror=function(){res(null)};im.src=o.photo}):Promise.resolve(null);
    return ready.then(function(dim){
      if(!el.cv)build();
      S.mode='una';carFocus=-1;S.fmt=FMT[o.fmt]?o.fmt:'historia';
      S.title=o.title||'';S.date=o.date||'';S.hora=o.hora||'';S.sub=o.sub||'';
      if(o.verse!=null)S.verse=o.verse;if(o.ref!=null)S.ref=o.ref;
      if(dim){
        /* con foto: diseño Evento (o Versículo); la hora y el lugar van juntos en la línea de abajo */
        S.place=[o.hora,o.place].filter(Boolean).join(' · ');
        photos.push({src:o.photo,iw:dim.w,ih:dim.h,zoom:1,fx:o.fx!=null?+o.fx:.5,fy:o.fy!=null?+o.fy:.42,name:'Anuncio',preset:PRESETS[o.preset]?o.preset:'evento',o:{}});
        cur=photos.length-1;
      }else{
        /* sin foto: Degradado, que no la necesita y tiene campos para la hora y el lugar */
        S.place=o.place||'';draft.preset='degradado';draft.o={};cur=-1;
      }
      save();bakeCache={};
      drawFmt();drawPhotos();drawFocus();drawSide();drawZoom();later(0);
    });
  }
  /* Desde la prédica de Pantallas: carrusel «Mensaje en puntos» (claves) o «Lo que aprendimos» (lecciones), ya lleno.
     o = {preset, fmt, title, sub, verse, ref, puntos:[texto], frase, nombre} */
  function fromSermon(o){
    o=o||{};if(!el.cv)build();
    var C=car(),k=CARS[o.preset]?o.preset:'claves',pts=(o.puntos||[]).filter(Boolean);
    S.mode='carrusel';carFocus=-1;S.fmt=FMT[o.fmt]?o.fmt:'post';
    if(o.title)S.title=o.title;S.sub=o.sub||'Mensaje';
    if(o.verse){S.verse=o.verse;S.ref=o.ref||''}
    C.preset=k;C.slides=presetSlides(k);if(CARS[k].shape)C.shape=CARS[k].shape;else if(SHAPE_NEW[C.shape])C.shape='cinta';
    if(k==='claves'){
      C.slides.forEach(function(sl){
        if(sl.t==='puntos'&&pts.length){sl.frase='Lo que nos llevamos';sl.nombre=pts.slice(0,5).join('\n')}
        if(sl.t==='frase'){if(o.frase){sl.frase=o.frase;sl.nombre=o.nombre||''}else sl.drop=true}
      });
      if(!o.verse)C.slides.forEach(function(sl){if(sl.t==='verso')sl.drop=true});
    }else{
      /* Lo que aprendimos: portada, el primer punto en el panel de color y un slide por cada punto más (hasta 10 slides) */
      var n=Math.min(pts.length,8);
      var tapa=C.slides[0],lec=C.slides[1],num=C.slides[2],preg=C.slides[C.slides.length-1];
      if(n){
        tapa.frase=(n===1?'Lo que *aprendimos* hoy':n+' cosas que *aprendimos* hoy');tapa.nombre=o.title||'después del mensaje';
        lec.frase=pts[0];lec.nombre='';
        var mid=pts.slice(1,n).map(function(p){var sl=JSON.parse(JSON.stringify(num));sl.frase=p;sl.nombre='';return sl});
        C.slides=[tapa,lec].concat(mid,[preg]);
      }
    }
    C.slides=C.slides.filter(function(sl){return !sl.drop});
    save();bakeCache={};
    drawFmt();drawPhotos();drawFocus();drawSide();drawZoom();later(0);
  }
  /* Diseño rápido (etapa 4): tres pasos encima del editor completo, para quien tiene poco tiempo.
     1) la actividad (un anuncio de la semana u otra escrita a mano), 2) la foto, 3) historia o post, y se descarga.
     Es una opción: el editor queda abierto con el resultado por si alguien quiere cambiar algo. */
  function quick(){
    var week=API.week?API.week():[],o=null,body=h('div',{class:'so rd-quick'}),close;
    function head(n,t){return h('p',{class:'rd-qstep'},h('b',{},'Paso '+n+' de 3'),' · '+t)}
    function opt(t,sub,fn){return h('button',{class:'u-btn so-opt',type:'button',onclick:fn},h('b',{},t),sub?h('small',{},sub):null)}
    function set(kids){body.innerHTML='';kids.forEach(function(k){if(k)body.appendChild(k)})}
    function step1(){
      var own=function(){
        var f={};function inp(k,l,ph){f[k]=h('input',{class:'u-in',type:'text',placeholder:ph||''});return h('div',{class:'u-field'},h('span',{class:'u-lab'},l),f[k])}
        set([head(1,'¿Qué actividad?'),inp('title','Nombre de la actividad','Noche de jóvenes'),inp('date','Fecha','Sábado 13 de diciembre'),inp('hora','Hora','7:00 p. m.'),inp('place','Lugar','Templo central'),
          h('div',{class:'u-row'},h('button',{class:'u-btn',type:'button',onclick:step1},'← Volver'),h('button',{class:'u-btn pri',type:'button',onclick:function(){
            if(!f.title.value.trim()){API.toast('Escribe el nombre de la actividad.');f.title.focus();return}
            o={title:f.title.value.trim(),date:f.date.value.trim(),hora:f.hora.value.trim(),place:f.place.value.trim()};step2()}},'Siguiente'))]);
        f.title.focus();
      };
      set([head(1,'¿Qué actividad?'),
        week.length?h('div',{class:'so-opts'},week.map(function(w){return opt(w.label.replace(/^\d+\s*·\s*/,''),[w.data.date,w.data.hora].filter(Boolean).join(' · ')||null,function(){o=Object.assign({},w.data);step2()})})):h('p',{class:'u-help'},'No hay anuncios de esta semana en Anuncios. Escribe la actividad.'),
        h('div',{class:'so-opts'},opt('Otra actividad','La escribo yo',own))]);
    }
    function step2(){
      var file=h('input',{type:'file',accept:'image/*',hidden:true,onchange:function(e){var fl=e.target.files[0];e.target.value='';if(!fl)return;
        var rd=new FileReader();rd.onload=function(){o.photo=rd.result;o.fx=.5;o.fy=.42;step3()};rd.readAsDataURL(fl)}});
      set([head(2,'¿Qué foto?'),
        o.photo?h('img',{class:'rd-qimg',src:o.photo,alt:''}):null,
        h('div',{class:'so-opts'},
          o.photo?opt('Usar esta foto','La del anuncio',step3):null,
          opt(o.photo?'Elegir otra foto':'Elegir una foto','De esta computadora o del celular',function(){file.click()}),
          opt('Sin foto','Sale con un fondo de color',function(){delete o.photo;step3()})),file,
        h('button',{class:'u-btn',type:'button',onclick:step1},'← Volver')]);
    }
    function step3(){
      var go=function(fmt){
        var q=Object.assign({},o,{fmt:fmt});close();API.toast('Preparando la imagen…');
        fromAnuncio(q).then(function(){return download()}).then(function(){API.toast('Listo: imagen descargada. Sigue abierta aquí por si quieres cambiar algo.')},function(){API.toast('No se pudo preparar la imagen. Intenta de nuevo.')});
      };
      set([head(3,'¿Para dónde?'),h('div',{class:'so-opts'},
        opt('Historia','Vertical 9:16, con el texto lejos de los botones de la red',function(){go('historia')}),
        opt('Post 4:5','Vertical, el más común en el feed',function(){go('post')}),
        opt('Post cuadrado','1:1',function(){go('cuadrado')})),
        h('button',{class:'u-btn',type:'button',onclick:step2},'← Volver')]);
    }
    step1();
    close=API.dlg('Diseño rápido',body,[h('button',{class:'u-btn',type:'button',onclick:function(){close()}},'Cancelar')],true);
  }
  function show(on){if(!el.cv)build();document.getElementById('rdStudio').hidden=!on;if(on)later(0)}
  function setStyle(k){if(!STY[k]||S.style===k)return;S.style=k;save();bakeCache={};if(el.side){drawSide();drawFmt();later(0)}}
  return {show:show,setStyle:setStyle,fromAnuncio:fromAnuncio,fromSermon:fromSermon,FMT:FMT,PRESETS:PRESETS,_test:{render:render,renderCar:renderCar,mode:function(m){S.mode=m;drawFmt();drawSide();later(0)},car:function(o){Object.assign(car(),o);drawSide();later(0)},setPreset:function(k){item().preset=k;item().o={};drawSide();if(photos.length)drawPhotos();later(0)},fmt:function(f){S.fmt=f;drawFmt();later(0)},photo:function(i,o){Object.assign(photos[i],o);cur=i;drawPhotos();drawFocus();drawSide();drawZoom();later(0)}}};
})();
