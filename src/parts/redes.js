/* ===== Taber Redes: historias, posts y portadas 16:9 con la marca Permanecemos =====
   Las fotos solo viven en memoria mientras la app está abierta (como en Pegar de WhatsApp).
   El texto y los ajustes sí se guardan en este navegador. */
var RD=(function(){
  var API=window.TS_API,h=API.h,LSK='taber-redes';
  var FMT={
    historia:{name:'Historia',size:'1080×1920',W:1080,H:1920,u:540,area:[0,0,540,960],destello:false},
    post:{name:'Post',size:'1080×1350 (4:5)',W:1080,H:1350,u:540,area:[0,0,540,520],destello:false},
    slide:{name:'16:9',size:'1920×1080',W:1920,H:1080,u:960,area:[0,0,960,540],destello:true}
  };
  var DEF={fmt:'historia',title:'PERMANECEMOS',verse:'«Él mismo os perfeccione, afirme, fortalezca y establezca.»',ref:'1 PEDRO 5 : 10',date:'[ FECHA ]',place:'[ LUGAR ]',logo:true,pmLook:{}};
  var S=load(),photos=[],cur=-1,el={},bakeCache={},renderT=0,busy=false;

  function load(){try{var j=JSON.parse(localStorage.getItem(LSK)||'null');return Object.assign({},DEF,j||{})}catch(e){return Object.assign({},DEF)}}
  function save(){try{localStorage.setItem(LSK,JSON.stringify(S))}catch(e){}}
  function look(){return PM.lookOf({pmLook:S.pmLook})}

  /* ---------- fotos ---------- */
  function shrink(file,max){
    return new Promise(function(res){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){
      var k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.9))};im.onerror=function(){res(null)};im.src=r.result};r.readAsDataURL(file)});
  }
  function addFiles(files){
    var list=[].slice.call(files||[]).filter(function(f){return /^image\//.test(f.type)});if(!list.length)return;
    API.toast('Preparando '+list.length+(list.length===1?' foto…':' fotos…'));
    list.reduce(function(p,f){return p.then(function(){return shrink(f,2200).then(function(u){if(u)photos.push({src:u,fx:.5,fy:.42,name:f.name})})})},Promise.resolve())
      .then(function(){if(cur<0)cur=0;drawPhotos();drawFocus();later(0)});
  }

  /* ---------- dibujo ---------- */
  var SYM_A=new Path2D('M10 10H32V90H10Z M38 10H76L90 24V48L76 62H38Z M52 24V48H70L76 42V30L70 24Z M38 68H54V90H38Z'),SYM_B=new Path2D('M60 68H76L66 90H60Z');
  function symbol(x,X,Y,size){x.save();x.translate(X,Y);x.scale(size/100,size/100);x.fillStyle='#F4F8EE';x.fill(SYM_A,'evenodd');x.fillStyle='#FFD60A';x.fill(SYM_B);x.restore()}
  function grad(x,x0,y0,x1,y1,stops){var g=x.createLinearGradient(x0,y0,x1,y1);stops.forEach(function(s){g.addColorStop(s[0],s[1])});return g}
  function bars(x,W,y,hgt,gap,bar,alpha){
    var c=document.createElement('canvas');c.width=W;c.height=Math.max(1,Math.round(hgt));var cx=c.getContext('2d');cx.fillStyle='rgba(14,154,82,'+alpha+')';
    for(var px=gap;px<W;px+=gap+bar)cx.fillRect(px,0,bar,c.height);
    cx.globalCompositeOperation='destination-in';cx.fillStyle=grad(cx,0,c.height,0,0,[[0,'rgba(0,0,0,1)'],[1,'rgba(0,0,0,0)']]);cx.fillRect(0,0,W,c.height);
    x.drawImage(c,0,y);
  }
  function wrap(x,text,maxW){var words=String(text||'').split(/\s+/),out=[],line='';words.forEach(function(w){var t=line?line+' '+w:w;if(x.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});if(line)out.push(line);return out}
  function spaced(x,px){try{x.letterSpacing=px+'px'}catch(e){}}
  function titleRow(x,s,X,baseY,symSize,fontPx,maxW){
    var title=(S.title||'').toUpperCase(),fp=fontPx;x.font='900 '+fp*s+'px Unbounded';spaced(x,-.02*fp*s);
    while(x.measureText(title).width>(maxW-symSize-14)*s&&fp>14){fp-=1;x.font='900 '+fp*s+'px Unbounded';spaced(x,-.02*fp*s)}
    symbol(x,X*s,(baseY-symSize/2-fp*.36)*s,symSize*s);
    x.fillStyle='#F4F8EE';x.textBaseline='alphabetic';x.fillText(title,(X+symSize+14)*s,baseY*s);spaced(x,0);
  }
  function mono(x,s,text,X,Y,px,color,align,ls){x.font='500 '+px*s+'px "JetBrains Mono"';spaced(x,(ls||.14)*px*s);x.fillStyle=color;x.textAlign=align||'left';x.fillText(text,X*s,Y*s);x.textAlign='left';spaced(x,0)}
  function dateLine(){return [S.date,S.place].filter(function(t){return t&&t.trim()}).join(' · ')}
  function logoImg(){var src=(API.logo&&API.logo())||API.defaultLogo;if(logoImg.src!==src){logoImg.src=src;logoImg.im=new Image();logoImg.p=new Promise(function(r){logoImg.im.onload=r;logoImg.im.onerror=r});logoImg.im.src=src}return logoImg.p.then(function(){return logoImg.im})}
  function drawLogo(x,im,s,X,Y,hgt){if(!S.logo||!im||!im.width)return;var w=im.width*hgt/im.height;x.drawImage(im,X*s,Y*s,w*s,hgt*s)}

  function photoCanvas(p,f,scale){
    var a=f.area,aw=Math.round(a[2]*f.W/f.u*scale),ah=Math.round(a[3]*f.W/f.u*scale),L=look(),dest=f.destello&&L.destello;
    var k=[p.src.length,p.src.slice(-40),p.fx,p.fy,aw,ah,dest,JSON.stringify(L),PM.lutName()].join('|');
    if(bakeCache[k])return Promise.resolve(bakeCache[k]);
    return PM.bake(p.src,{look:L,fx:p.fx,fy:p.fy,aspect:aw/ah,destello:dest,maxSide:Math.max(aw,ah)}).then(function(c){bakeCache={};bakeCache[k]=c;return c});
  }
  function render(scale){
    var f=FMT[S.fmt],W=Math.round(f.W*scale),H=Math.round(f.H*scale),s=W/f.u,c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');
    x.fillStyle='#030B07';x.fillRect(0,0,W,H);
    var p=photos[cur];
    return Promise.all([p?photoCanvas(p,f,scale):Promise.resolve(null),logoImg(),document.fonts?Promise.all(['900 40px Unbounded','400 16px "Space Grotesk"','500 12px "JetBrains Mono"'].map(function(q){return document.fonts.load(q)})):null]).then(function(r){
      var ph=r[0],lg=r[1],a=f.area;
      if(ph){x.imageSmoothingQuality='high';x.drawImage(ph,a[0]*s,a[1]*s,a[2]*s,a[3]*s)}
      var u=f.u,uh=f.H/f.W*u;
      if(S.fmt==='historia'){
        x.fillStyle=grad(x,0,0,0,240*s,[[0,'rgba(3,11,7,.85)'],[.25,'rgba(3,11,7,.85)'],[1,'rgba(3,11,7,0)']]);x.fillRect(0,0,W,240*s);
        x.fillStyle=grad(x,0,uh*s,0,(uh-560)*s,[[0,'#030B07'],[.32,'#030B07'],[.62,'rgba(3,11,7,.7)'],[1,'rgba(3,11,7,0)']]);x.fillRect(0,(uh-560)*s,W,560*s);
        bars(x,W,(uh-200)*s,200*s,10*s,6*s,.55);
        drawLogo(x,lg,s,36,136,30);mono(x,s,S.ref,504,157,13,'#F4F8EE','right');
        var by=uh-210;x.font='400 '+16*s+'px "Space Grotesk"';var vl=wrap(x,S.verse,420*s),dl=dateLine();
        if(dl){x.fillStyle='#FFD60A';x.fillRect(36*s,(by-10)*s,10*s,10*s);mono(x,s,dl,56,by,12,'#FFD60A','left',.16);by-=12+14}
        x.fillStyle='#EEF6EC';x.font='400 '+16*s+'px "Space Grotesk"';for(var i=vl.length-1;i>=0;i--){x.fillText(vl[i],36*s,by*s);by-=23.2}
        by-=14-23.2+16;titleRow(x,s,36,by,48,35,468);
      }else if(S.fmt==='post'){
        x.fillStyle=grad(x,0,300*s,0,520*s,[[0,'rgba(3,11,7,0)'],[.9,'#030B07'],[1,'#030B07']]);x.fillRect(0,300*s,W,221*s);
        x.fillStyle='#030B07';x.fillRect(0,520*s,W,H-520*s);
        x.fillStyle=grad(x,0,0,0,170*s,[[0,'rgba(3,11,7,.92)'],[.35,'rgba(3,11,7,.92)'],[1,'rgba(3,11,7,0)']]);x.fillRect(0,0,W,170*s);
        bars(x,W,(uh-40)*s,40*s,10*s,6*s,.5);
        drawLogo(x,lg,s,32,28,28);mono(x,s,S.ref,508,47,12,'#F4F8EE','right');
        var by2=uh-58;x.font='400 '+14*s+'px "Space Grotesk"';var vl2=wrap(x,S.verse,330*s);
        mono(x,s,S.date||'',508,by2,11,'#FFD60A','right');
        x.fillStyle='#EEF6EC';x.font='400 '+14*s+'px "Space Grotesk"';for(var j=vl2.length-1;j>=0;j--){x.fillText(vl2[j],32*s,by2*s);by2-=20.3}
        by2-=12-20.3+14;titleRow(x,s,32,by2,44,36,476);
      }else{
        x.fillStyle=grad(x,0,0,0,110*s,[[0,'rgba(3,11,7,.8)'],[1,'rgba(3,11,7,0)']]);x.fillRect(0,0,W,110*s);
        x.fillStyle=grad(x,0,uh*s,0,(uh-230)*s,[[0,'rgba(3,11,7,.96)'],[.4,'rgba(3,11,7,.96)'],[1,'rgba(3,11,7,0)']]);x.fillRect(0,(uh-230)*s,W,230*s);
        bars(x,W,(uh-30)*s,30*s,9*s,5*s,.45);
        drawLogo(x,lg,s,44,32,28);mono(x,s,S.ref,916,51,12,'#F4F8EE','right',.16);
        var dl3=dateLine(),by3=uh-48;
        if(dl3){x.fillStyle='#FFD60A';x.fillRect(44*s,(by3-9)*s,9*s,9*s);mono(x,s,dl3,62,by3,11,'#FFD60A','left',.16);by3-=11+10}
        titleRow(x,s,44,by3,50,36,560);
        x.font='400 '+15*s+'px "Space Grotesk"';var vl3=wrap(x,S.verse,300*s),vy=uh-48;x.fillStyle='#EEF6EC';x.textAlign='right';
        for(var k2=vl3.length-1;k2>=0;k2--){x.fillText(vl3[k2],916*s,vy*s);vy-=21.75}x.textAlign='left';
      }
      return c;
    });
  }
  function later(ms){clearTimeout(renderT);renderT=setTimeout(preview,ms==null?160:ms)}
  function preview(){
    if(busy){later(120);return}busy=true;el.state.textContent=photos.length?'Aplicando Cine Verde…':'';
    var f=FMT[S.fmt],scale=Math.min(1,(S.fmt==='slide'?960:540)/f.W);
    render(scale).then(function(c){el.cv.width=c.width;el.cv.height=c.height;el.cv.getContext('2d').drawImage(c,0,0);el.cv.style.aspectRatio=f.W+' / '+f.H;el.state.textContent=''})
      .catch(function(){el.state.textContent='No se pudo procesar la foto.'}).then(function(){busy=false});
  }
  function download(i){
    var keep=cur;if(i!=null)cur=i;
    return render(1).then(function(c){return new Promise(function(res){c.toBlob(function(b){
      var a=document.createElement('a'),n='Permanecemos '+FMT[S.fmt].name.replace(/[^A-Za-z0-9 ]/g,'')+' '+((cur<0?0:cur)+1)+'.png';
      a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);res()},'image/png')})}).then(function(){cur=keep});
  }

  /* ---------- interfaz ---------- */
  function field(k,label,multi){
    var e=multi?h('textarea',{class:'u-ta',rows:multi,id:'rd-'+k}):h('input',{class:'u-in',type:'text',id:'rd-'+k});e.value=S[k]||'';
    e.addEventListener('input',function(){S[k]=e.value;save();later()});
    return h('div',{class:'u-field'},h('label',{for:'rd-'+k},label),e);
  }
  function slider(key,label,max,help){
    var L=look(),out=h('output',{},Math.round(L[key]*100)+'%');
    var inp=h('input',{type:'range',class:'u-rng',id:'rd-'+key,min:0,max:max||1,step:.01,value:L[key],oninput:function(e){S.pmLook=S.pmLook||{};S.pmLook[key]=+e.target.value;out.textContent=Math.round(e.target.value*100)+'%';save();later(260)}});
    return h('div',{class:'u-field'},h('label',{for:'rd-'+key},label,out),inp,help?h('p',{class:'u-help'},help):null);
  }
  function lutBox(){
    var name=PM.lutName(),inp=h('input',{type:'file',accept:'.cube',hidden:true,onchange:function(e){var f=e.target.files[0];if(!f)return;f.text().then(function(t){try{PM.setLut(f.name.replace(/\.cube$/i,''),t);bakeCache={};API.toast('LUT cargado: '+f.name);drawSide();later(0);if(API.lutChanged)API.lutChanged()}catch(er){API.toast('Ese archivo no parece un LUT .cube válido.')}})}});
    return h('div',{class:'u-field'},h('span',{class:'u-lab'},'LUT de cine'),
      h('p',{class:'u-help'},name?('Cargado: '+name+'. Se guarda en esta computadora.'):'Carga una vez el archivo «Colorify Cinematic Standard LUT.cube». Sin LUT se aplica solo el toque verde.'),
      inp,h('div',{class:'rd-row'},h('button',{class:'u-btn sm',type:'button',onclick:function(){inp.click()}},name?'Cambiar LUT':'Cargar LUT (.cube)'),
        name?h('button',{class:'u-btn sm',type:'button',onclick:function(){PM.clearLut();bakeCache={};drawSide();later(0)}},'Quitar'):null));
  }
  function drawPhotos(){
    el.thumbs.innerHTML='';
    if(!photos.length){el.thumbs.appendChild(h('p',{class:'ts-empty'},'Todavía no hay fotos. Elige una o varias.'));return}
    photos.forEach(function(p,i){
      el.thumbs.appendChild(h('div',{class:'rd-th'+(i===cur?' on':'')},
        h('button',{type:'button',class:'rd-thb','aria-label':'Usar foto '+(i+1),'aria-pressed':i===cur?'true':'false',onclick:function(){cur=i;drawPhotos();drawFocus();later(0)}},h('img',{src:p.src,alt:''})),
        h('button',{type:'button',class:'rd-x','aria-label':'Quitar foto '+(i+1),onclick:function(){photos.splice(i,1);if(cur>=photos.length)cur=photos.length-1;drawPhotos();drawFocus();later(0)}},'✕')));
    });
  }
  function drawFocus(){
    el.focus.innerHTML='';var p=photos[cur];if(!p)return;
    var box=h('div',{class:'u-focus',role:'button',tabindex:0,'aria-label':'Toca la persona principal para encuadrar'},h('img',{src:p.src,alt:''}),h('i',{class:'u-dot'}));
    var dot=box.querySelector('.u-dot');function place(){dot.style.left=(p.fx*100)+'%';dot.style.top=(p.fy*100)+'%'}place();
    box.addEventListener('click',function(e){var r=box.getBoundingClientRect();p.fx=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));p.fy=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));place();later(0)});
    el.focus.appendChild(h('div',{class:'u-field'},h('span',{class:'u-lab'},'Encuadre'),box,h('p',{class:'u-help'},'Toca la cara de la persona principal: la foto se recorta alrededor de ese punto.')));
  }
  function drawFmt(){
    [].forEach.call(el.fmt.children,function(b){b.setAttribute('aria-selected',b.getAttribute('data-f')===S.fmt?'true':'false')});
    el.size.textContent=FMT[S.fmt].size+(FMT[S.fmt].destello?' · con Destello':'');
  }
  function drawSide(){
    var b=el.side;b.innerHTML='';
    b.appendChild(h('h2',{class:'u-h'},'Texto'));
    b.appendChild(field('title','Título'));
    b.appendChild(field('verse','Versículo',3));
    b.appendChild(field('ref','Referencia'));
    b.appendChild(field('date','Fecha'));
    b.appendChild(field('place','Lugar (historia y 16:9)'));
    b.appendChild(h('label',{class:'u-chk',for:'rd-logo'},h('input',{type:'checkbox',id:'rd-logo',checked:S.logo,onchange:function(e){S.logo=e.target.checked;save();later(0)}}),'Logo de la iglesia arriba'));
    b.appendChild(h('h2',{class:'u-h'},'Cine Verde'));
    b.appendChild(lutBox());
    b.appendChild(slider('lut','LUT',1,'60 % es el valor del manual.'));
    b.appendChild(slider('verde','Toque verde',1,'35 % es el valor del manual. Si una cara se ve verde o gris, bájalo.'));
    b.appendChild(h('h2',{class:'u-h'},'Destello (solo 16:9)'));
    b.appendChild(h('label',{class:'u-chk',for:'rd-dest'},h('input',{type:'checkbox',id:'rd-dest',checked:look().destello,onchange:function(e){S.pmLook=S.pmLook||{};S.pmLook.destello=e.target.checked;save();later(0)}}),'Aplicar Destello en 16:9'));
    b.appendChild(slider('bloom','Bloom'));
    b.appendChild(slider('estela','Estela'));
    b.appendChild(slider('prisma','Prisma'));
    b.appendChild(slider('ca','Aberración cromática'));
    b.appendChild(slider('grano','Grano'));
    b.appendChild(h('button',{class:'u-btn sm',type:'button',onclick:function(){S.pmLook={};save();drawSide();later(0)}},'Volver a los valores del manual'));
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
      h('p',{class:'u-help'},'Se reducen solas y solo viven mientras la app está abierta.'),el.thumbs,el.focus);
    el.cv=h('canvas',{class:'rd-cv','aria-label':'Vista previa'});el.state=h('div',{class:'u-status',role:'status','aria-live':'polite'});
    var mid=h('main',{class:'rd-mid'},h('div',{class:'rd-frame'},el.cv),el.state,
      h('div',{class:'rd-row'},
        h('button',{class:'u-btn pri',type:'button',onclick:function(){if(!photos.length){API.toast('Primero elige una foto.');return}API.toast('Preparando la imagen en alta…');download().then(function(){API.toast('Listo: imagen descargada')})}},'Descargar PNG'),
        h('button',{class:'u-btn',type:'button',onclick:function(){if(photos.length<2){API.toast('Esto es para cuando eliges varias fotos.');return}API.toast('Preparando '+photos.length+' imágenes…');photos.reduce(function(p,_,i){return p.then(function(){return download(i)})},Promise.resolve()).then(function(){API.toast('Listo: '+photos.length+' imágenes descargadas')})}},'Descargar todas')));
    el.side=h('aside',{class:'u-box rd-side'});
    wrap.appendChild(left);wrap.appendChild(mid);wrap.appendChild(el.side);
    document.querySelector('.u-app').appendChild(wrap);
    drawFmt();drawPhotos();drawSide();
  }
  function show(on){if(!el.cv)build();document.getElementById('rdStudio').hidden=!on;if(on)later(0)}
  return {show:show,FMT:FMT};
})();
