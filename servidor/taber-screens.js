#!/usr/bin/env node
/* Taber Screens · servidor para conectar las pantallas por IP (misma red Wi-Fi).
   No necesita instalar nada más que Node.js (o usar TaberScreens.exe, que ya lo trae).
   - http://localhost:7777          → la consola (Taber)
   - http://IP-DE-ESTA-PC:7777/pantalla → en el navegador de cada pantalla o televisor
   - http://localhost:7777/obs      → Fuente de navegador en OBS (letras con fondo transparente)
   - http://IP-DE-ESTA-PC:7777/letras → Setlist de hoy: el equipo ve y descarga las letras desde el celular
   Otra computadora (por ejemplo Arpa) se conecta con el puente: ver servidor/PUENTE-ARPA.md. */
'use strict';
/* Versión del programa. Súbela cada vez que cambies este archivo: así se sabe cuál es más nueva. */
const TABER_SERVER_V=11;

/* ===== El programa también se actualiza solo =====
   Al abrir, antes de arrancar, descarga este mismo archivo (servidor/taber-screens.js) de la página
   y lo guarda junto al programa como programa-actualizado.js. Si es válido, arranca con ese en vez del
   que viene dentro de TaberScreens.exe. Así ya no hay que reemplazar el .exe cuando cambia el servidor.
   - Sin internet: usa el último que se descargó (o el de adentro).
   - Si el descargado no compila en Node 12 o falla al arrancar, se anota y se usa el de adentro.
   - TABER_NO_SELF_UPDATE=1 lo apaga. */
function boot(){
  const fs=require('fs'),path=require('path'),https=require('https'),http=require('http'),vm=require('vm'),crypto=require('crypto');
  const DIR=process.env.TABER_DATA_DIR||(process.pkg?path.dirname(process.execPath):path.join(__dirname,'..'));
  process.env.TABER_DATA_DIR=DIR;
  const FILE=path.join(DIR,'programa-actualizado.js'),BAD=path.join(DIR,'programa-fallo.txt');
  const base=process.env.TABER_UPDATE_URL||'https://taber-slides.vercel.app/';
  const URL_JS=process.env.TABER_SERVER_URL||(base.replace(/\/+$/,'')+'/servidor/taber-screens.js');
  const sha=function(t){return crypto.createHash('sha1').update(t).digest('hex')};
  const verOf=function(t){const m=/TABER_SERVER_V=(\d+)/.exec(t);return m?+m[1]:0};
  const valid=function(t){
    if(!t||t.length<5000||t.indexOf('function runServer')<0||!verOf(t))return false;
    try{new vm.Script(t,{filename:'programa-actualizado.js'});return true}catch(e){return false}
  };
  const get=function(url,hops){return new Promise(function(res,rej){
    const req=(url.indexOf('https:')===0?https:http).get(url,{timeout:8000,headers:{'User-Agent':'TaberScreens','Cache-Control':'no-cache'}},function(r){
      if(r.statusCode>=300&&r.statusCode<400&&r.headers.location&&(hops||0)<4){r.resume();return res(get(new URL(r.headers.location,url).toString(),(hops||0)+1))}
      if(r.statusCode!==200){r.resume();return rej(new Error('HTTP '+r.statusCode))}
      const ch=[];r.on('data',function(d){ch.push(d)});r.on('end',function(){res(Buffer.concat(ch).toString('utf8'))});r.on('error',rej);
    });
    req.on('timeout',function(){req.destroy(new Error('sin respuesta'))});req.on('error',rej);
  })};
  const read=function(f){try{return fs.readFileSync(f,'utf8')}catch(e){return null}};
  /* Descarga y guarda la versión más nueva (también se usa cada hora desde el servidor) */
  global.TABER_FETCH_SERVER=function(){
    if(process.env.TABER_NO_SELF_UPDATE)return Promise.resolve({ok:false,msg:'apagado'});
    return get(URL_JS).then(function(t){
      if(!valid(t))throw new Error('el archivo descargado no es válido');
      const cur=read(FILE);if(cur===t)return {ok:true,changed:false,v:verOf(t)};
      const tmp=FILE+'.tmp';fs.writeFileSync(tmp,t,'utf8');fs.renameSync(tmp,FILE);
      return {ok:true,changed:true,v:verOf(t)};
    }).catch(function(e){return {ok:false,msg:e.message}});
  };
  const runOwn=function(why){global.TABER_SERVER_INFO={v:TABER_SERVER_V,running:'incluido',bundledV:TABER_SERVER_V,why:why||''};runServer()};
  if(process.env.TABER_NO_SELF_UPDATE)return runOwn('apagado');
  console.log('\n   Revisando si hay versión nueva del programa…');
  global.TABER_FETCH_SERVER().then(function(r){
    const t=read(FILE);
    if(!t)return runOwn(r.ok?'':'sin internet');
    const v=verOf(t),h=sha(t);
    if(!valid(t))return runOwn('el guardado no es válido');
    if(v<TABER_SERVER_V)return runOwn('el de adentro es más nuevo');
    if((read(BAD)||'').trim()===h){console.log('   La versión '+v+' del programa falló antes; se usa la que viene incluida.');return runOwn('la descargada falló antes')}
    /* Si la versión descargada truena al arrancar (o en el primer par de minutos), se anota para no volver
       a usarla y el programa se vuelve a abrir solo con la versión incluida. Las pantallas se reconectan solas. */
    let fallback=false;
    const relaunch=function(e){
      console.error(e);
      if(fallback)return;fallback=true;
      try{fs.writeFileSync(BAD,h)}catch(x){}
      console.log('\n   La versión nueva del programa falló. Se abre de nuevo con la versión incluida…\n');
      const go=function(){
        const args=process.pkg?process.argv.slice(2):process.argv.slice(1);
        const env=Object.assign({},process.env,{TABER_NO_SELF_UPDATE:'1',NO_BROWSER:'1'});
        const ch=require('child_process').spawn(process.execPath,args,{stdio:'inherit',env:env});
        ch.on('exit',function(c){process.exit(c||0)});
        ch.on('error',function(){process.exit(1)});
      };
      const srv=global.TABER_HTTP;
      if(srv&&srv.listening){try{if(global.TABER_CLIENTS)global.TABER_CLIENTS.forEach(function(c){try{c.res.end()}catch(x){}})}catch(x){}
        let done=false;const once=function(){if(!done){done=true;go()}};srv.close(once);setTimeout(once,3000)}
      else go();
    };
    const t0=Date.now();
    process.on('uncaughtException',function(e){
      if(Date.now()-t0<3*60*1000)return relaunch(e);
      console.error(e);process.exit(1);
    });
    global.TABER_SERVER_INFO={v:v,running:'actualizado',bundledV:TABER_SERVER_V,changed:!!r.changed};
    if(r.changed)console.log('   ✓ El programa se actualizó solo (versión '+v+').');
    global.TABER_INNER=true;
    try{
      const Module=require('module');const m=new Module(FILE,module);m.filename=FILE;m.paths=[];
      m._compile(t,FILE);
    }catch(e){relaunch(e)}
  });
}
if(global.TABER_INNER)runServer();
else boot();

function runServer(){
const http=require('http'),https=require('https'),crypto=require('crypto'),fs=require('fs'),path=require('path'),os=require('os'),{exec}=require('child_process');
const SERVER_INFO=global.TABER_SERVER_INFO||{v:TABER_SERVER_V,running:'incluido',bundledV:TABER_SERVER_V};

const PORT=+(process.env.PORT||process.argv[2]||7777);
/* Carpeta del programa (junto al .exe). La pone boot(); también vale si se corre este archivo suelto. */
const DATA_DIR=process.env.TABER_DATA_DIR||(process.pkg?path.dirname(process.execPath):path.join(__dirname,'..'));
/* Busca index.html: junto al programa (para actualizar sin reconstruir), o el que viene adentro */
function findIndex(){
  const near=[path.join(DATA_DIR,'index.html'),path.join(path.dirname(process.execPath),'index.html'),path.join(process.cwd(),'index.html'),path.join(__dirname,'..','index.html'),path.join(__dirname,'index.html')];
  for(const p of near){try{if(fs.statSync(p).isFile())return p}catch(e){}}
  return null;
}
let INDEX=findIndex();
/* ===== Actualización automática =====
   Al abrir y cada hora, descarga la versión más nueva de Taber (la misma de la página web)
   y la guarda como index.html junto al programa. Sin internet, sigue con la que tiene.
   Las páginas ya abiertas no cambian a mitad del culto: la versión nueva se ve al volver a abrir Taber. */
const UPDATE_URL=process.env.TABER_UPDATE_URL||'https://taber-slides.vercel.app/';
let updateInfo={checked:null,updated:null,ok:null,msg:'Todavía no revisé'};
function fetchText(url,hops){
  return new Promise((res,rej)=>{
    const req=(url.indexOf('https:')===0?https:http).get(url,{timeout:15000,headers:{'User-Agent':'TaberScreens','Cache-Control':'no-cache'}},r=>{
      if(r.statusCode>=300&&r.statusCode<400&&r.headers.location&&(hops||0)<4){r.resume();return res(fetchText(new URL(r.headers.location,url).toString(),(hops||0)+1))}
      if(r.statusCode!==200){r.resume();return rej(new Error('HTTP '+r.statusCode))}
      const ch=[];r.on('data',d=>ch.push(d));r.on('end',()=>res(Buffer.concat(ch)));r.on('error',rej);
    });
    req.on('timeout',()=>req.destroy(new Error('sin respuesta')));req.on('error',rej);
  });
}
function hash(b){return crypto.createHash('sha1').update(b).digest('hex')}
function checkUpdate(){
  if(process.env.NO_UPDATE)return Promise.resolve();
  updateInfo.checked=new Date().toISOString();
  return fetchText(UPDATE_URL).then(buf=>{
    const txt=buf.toString('utf8');
    if(buf.length<150000||txt.indexOf('TS_API')<0||txt.indexOf('<title>')<0)throw new Error('la página descargada no parece Taber');
    const dest=path.join(DATA_DIR,'index.html');
    let cur=null;try{cur=fs.readFileSync(dest)}catch(e){}
    if(cur&&hash(cur)===hash(buf)){updateInfo.ok=true;updateInfo.msg='Ya está en la última versión';return}
    try{if(cur)fs.writeFileSync(path.join(DATA_DIR,'index-anterior.html'),cur)}catch(e){}
    const tmp=dest+'.tmp';fs.writeFileSync(tmp,buf);fs.renameSync(tmp,dest);
    INDEX=dest;updateInfo.ok=true;updateInfo.updated=new Date().toISOString();updateInfo.msg='Taber se actualizó solo';
    console.log('   ✓ Taber se actualizó a la versión más nueva. Se verá al volver a abrir Taber en el navegador.');
  }).catch(e=>{updateInfo.ok=false;updateInfo.msg='No se pudo revisar si hay versión nueva ('+e.message+'). Se usa la que ya está.'})
  .then(()=>{fetchVendorAll().catch(()=>{})});
}

/* ===== Librerías que la app carga solo cuando se usan (por ahora pdf.js, para «Traer de un PDF») =====
   Se descargan de la página junto con la app y se guardan en la carpeta "vendor" junto al programa,
   para que funcionen sin internet. Si falta una, se pide a la página en el momento. (servidor v6) */
const VENDOR=['vendor/pdfjs-3.11.174/pdf.min.js','vendor/pdfjs-3.11.174/pdf.worker.min.js'];
function vendorPath(rel){
  const near=[DATA_DIR,path.dirname(process.execPath),process.cwd(),path.join(__dirname,'..')];
  for(const d of near){const f=path.join(d,rel);try{if(fs.statSync(f).isFile())return f}catch(e){}}
  return null;
}
function fetchVendor(rel){
  return fetchText(UPDATE_URL.replace(/\/+$/,'')+'/'+rel).then(buf=>{
    if(buf.length<10000||buf.toString('utf8',0,400).indexOf('Mozilla')<0)throw new Error('archivo raro');
    const dest=path.join(DATA_DIR,rel);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    const tmp=dest+'.tmp';fs.writeFileSync(tmp,buf);fs.renameSync(tmp,dest);
    return dest;
  });
}
function fetchVendorAll(){
  if(process.env.NO_UPDATE)return Promise.resolve();
  return VENDOR.reduce((p,rel)=>p.then(()=>vendorPath(rel)?null:fetchVendor(rel).catch(()=>null)),Promise.resolve());
}

/* Biblias en el formato de Arpa: carpeta "biblia" junto al programa (copiada de Stageline/utilities/biblia) */
function findBibleDir(){
  const near=[path.join(DATA_DIR,'biblia'),path.join(path.dirname(process.execPath),'biblia'),path.join(process.cwd(),'biblia'),path.join(__dirname,'..','biblia'),path.join(__dirname,'biblia')];
  for(const p of near){try{if(fs.statSync(p).isDirectory())return p}catch(e){}}
  return null;
}
function bibles(){
  const d=findBibleDir();if(!d)return [];
  return fs.readdirSync(d).filter(f=>/^[A-Za-z0-9_-]{1,40}\.json$/.test(f)).map(f=>{
    const id=f.slice(0,-5);let name=id,short='';
    try{const head=fs.readFileSync(path.join(d,f),'utf8').slice(0,400);const n=/"name"\s*:\s*"([^"]*)"/.exec(head),s=/"short"\s*:\s*"([^"]*)"/.exec(head);if(n)name=n[1];if(s)short=s[1]}catch(e){}
    return {id,name,short};
  });
}
if(!INDEX){console.error('No encontré index.html. Pon este programa en la misma carpeta que index.html de Taber.');process.exit(1)}

let state=null,deck='',deckType='text/html; charset=utf-8';
/* Logo del descanso (v10): se sube una vez y las pantallas lo bajan por su dirección, en vez de viajar completo en cada cambio de letra */
let logo=null;
/* Canciones, prédica y ajustes: se guardan en biblioteca.json, en la misma carpeta del programa.
   Así no se pierden aunque se borre el navegador, y cualquiera puede añadir canciones. */
const LIB=path.join(DATA_DIR,'biblioteca.json');
function saveLib(buf){
  JSON.parse(buf.toString('utf8'));
  try{if(fs.existsSync(LIB))fs.copyFileSync(LIB,path.join(DATA_DIR,'biblioteca-respaldo.json'))}catch(e){}
  const tmp=LIB+'.tmp';fs.writeFileSync(tmp,buf);fs.renameSync(tmp,LIB);
}
/* Archivos (imágenes y videos): se guardan en la carpeta "multimedia" junto al programa,
   así sirven para las pantallas y para Arpa, y siguen ahí aunque se cierre el programa. */
const MEDIA_DIR=path.join(DATA_DIR,'multimedia');
const media=new Map();let mediaN=0;
function mediaList(){const out=[];for(const [id,m] of media)out.push({id,url:'/media/'+id,name:m.name,type:m.type,size:m.size,from:m.from,t:m.t});return out}
function mediaKind(type,name){return /^video\//.test(type)||/\.(mp4|webm|mov|m4v)$/i.test(name)?'video':/^audio\//.test(type)||/\.(mp3|wav|m4a|ogg)$/i.test(name)?'audio':'imagen'}
const MIME={mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mov:'video/quicktime',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',ogg:'audio/ogg'};
function loadMediaDir(){
  try{fs.mkdirSync(MEDIA_DIR,{recursive:true})}catch(e){}
  let files=[];try{files=fs.readdirSync(MEDIA_DIR)}catch(e){return}
  files.forEach(f=>{
    /* Subidas a medias (v11): se guardan como .subida-….part para poder reanudarlas; a los 2 días se borran */
    if(/^\.subida-/.test(f)){try{if(Date.now()-fs.statSync(path.join(MEDIA_DIR,f)).mtimeMs>48*3600e3)fs.unlinkSync(path.join(MEDIA_DIR,f))}catch(e){}return}
    const m=/^(m\d+)-(.+)$/.exec(f);if(!m)return;let st;try{st=fs.statSync(path.join(MEDIA_DIR,f))}catch(e){return}
    const n=+m[1].slice(1);if(n>mediaN)mediaN=n;const ext=(f.split('.').pop()||'').toLowerCase();
    media.set(m[1],{file:path.join(MEDIA_DIR,f),name:m[2],type:MIME[ext]||'application/octet-stream',size:st.size,from:'',t:st.mtimeMs})});
}
function safeName(n){return String(n||'archivo').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(-80)||'archivo'}
/* Subidas que se pueden reanudar (v11). Con ?size= (el tamaño total) lo que llega se guarda en un .part;
   si el Wi-Fi corta, GET /api/media/subida?name=&size= dice cuánto llegó y se sigue con &offset=.
   Solo al llegar completo se renombra a m<N>-nombre y entra a la lista: nunca se lista un video a medias. */
const ups=new Set();
function partOf(name,size){return path.join(MEDIA_DIR,'.subida-'+crypto.createHash('sha1').update(name+'|'+size).digest('hex').slice(0,16)+'.part')}
function fsize(f){try{return fs.statSync(f).size}catch(e){return 0}}
function doneId(name,size){for(const [id,m] of media)if(m.name===name&&m.size===size)return id;return null}
/* Reloj común: los videos se sincronizan con la hora de este servidor (Arpa y las pantallas la piden con /api/time) */
let sync=null;
const clients=new Set();global.TABER_CLIENTS=clients;

function ips(){
  const out=[];const nets=os.networkInterfaces();
  for(const name of Object.keys(nets)){for(const n of nets[name]||[]){if((n.family==='IPv4'||n.family===4)&&!n.internal){
    const score=/^192\.168\./.test(n.address)?0:/^10\./.test(n.address)?1:/^172\.(1[6-9]|2\d|3[01])\./.test(n.address)?2:3;
    const virt=/vmware|virtual|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth/i.test(name)?10:0;
    out.push({a:n.address,s:score+virt})}}}
  return out.sort((x,y)=>x.s-y.s).map(x=>x.a);
}
function screens(){let n=0;for(const c of clients)if(c.role==='pantalla'||c.role==='obs')n++;return n}
function count(role){let n=0;for(const c of clients)if(c.role===role)n++;return n}
function toRole(role,ev,data){let n=0;for(const c of clients)if(c.role===role){sse(c,ev,data);n++}return n}
function sse(c,ev,data){try{c.res.write('event: '+ev+'\ndata: '+data+'\n\n')}catch(e){}}
function broadcast(ev,data){for(const c of clients)sse(c,ev,data)}
function announce(){broadcast('clients',JSON.stringify({screens:screens(),arpa:count('arpa'),consola:count('operador')}))}

function lutDirs(){const a=[];[DATA_DIR,path.dirname(process.execPath),process.cwd(),path.join(__dirname,'..')].forEach(function(d){const x=path.join(d,'luts');if(a.indexOf(x)<0)a.push(x)});return a}
function readBody(req,limit){
  return new Promise((res,rej)=>{const chunks=[];let n=0;
    req.on('data',d=>{n+=d.length;if(n>limit){rej(new Error('grande'));req.destroy();return}chunks.push(d)});
    req.on('end',()=>res(Buffer.concat(chunks)));req.on('error',rej)});
}
function send(res,code,body,type,extra){res.writeHead(code,Object.assign({'Content-Type':type||'text/plain; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'},extra||{}));res.end(body)}

const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x');const p=u.pathname.replace(/\/+$/,'')||'/';
  try{
    if(req.method==='OPTIONS'){return send(res,204,'','text/plain',{'Access-Control-Allow-Methods':'GET,POST,DELETE','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Private-Network':'true'})}
    /* Desde otro aparato (televisor, otra compu) la dirección corta ya abre la pantalla */
    const local=/^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress||'');
    if(req.method==='GET'&&(p==='/'||p==='/index.html')&&!local){res.writeHead(302,{Location:'/pantalla'});return res.end()}
    if(req.method==='GET'&&(p==='/'||p==='/index.html'||p==='/pantalla'||p==='/obs'||p==='/consola'||p==='/letras')){
      return send(res,200,fs.readFileSync(INDEX),'text/html; charset=utf-8');
    }
    /* Revisar ahora si hay versión nueva (la consola lo pide al abrir, y también al volver a abrir el .bat) */
    if(p==='/api/update'&&local){
      const before=updateInfo.updated,fresh=updateInfo.checked&&(Date.now()-Date.parse(updateInfo.checked))<20000;
      return (fresh?Promise.resolve():checkUpdate()).then(()=>{
        send(res,200,JSON.stringify({changed:!!updateInfo.updated&&updateInfo.updated!==before,update:updateInfo}),'application/json');
      });
    }
    if(req.method==='GET'&&VENDOR.indexOf(p.slice(1))>=0){
      const rel=p.slice(1);
      const go=f=>{res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'max-age=86400','Access-Control-Allow-Origin':'*'});fs.createReadStream(f).pipe(res)};
      const f=vendorPath(rel);if(f)return go(f);
      return fetchVendor(rel).then(go).catch(()=>send(res,404,'No existe'));
    }
    if(p==='/api/info')return send(res,200,JSON.stringify({app:'taber-screens',v:SERVER_INFO.v,server:SERVER_INFO,port:PORT,ips:ips(),screens:screens(),host:os.hostname(),update:updateInfo}),'application/json');
    if(p==='/api/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive','Access-Control-Allow-Origin':'*','X-Accel-Buffering':'no'});
      res.write('retry: 1500\n\n');
      const c={res,role:u.searchParams.get('role')||'pantalla'};clients.add(c);
      if(state)sse(c,'state',JSON.stringify(state));
      if(sync)sse(c,'sync',JSON.stringify(sync));
      if(c.role==='arpa'||c.role==='operador')sse(c,'media',JSON.stringify(mediaList()));
      announce();
      req.on('close',()=>{clients.delete(c);announce()});
      return;
    }
    if(p==='/canciones-arpa.json'){
      for(const d of [DATA_DIR,path.dirname(process.execPath),process.cwd(),path.join(__dirname,'..'),__dirname]){const f=path.join(d,'canciones-arpa.json');if(fs.existsSync(f))return send(res,200,fs.readFileSync(f),'application/json; charset=utf-8')}
      return send(res,404,'No existe');
    }
    /* Setlist de hoy: solo las canciones que eligió la consola (o mandó Arpa), para la página /letras del equipo */
    if(p==='/api/hoy'&&req.method==='GET'){
      let lib=null;try{lib=JSON.parse(fs.readFileSync(LIB,'utf8'))}catch(e){}
      const hoy=lib&&lib.hoy&&Array.isArray(lib.hoy.ids)?lib.hoy:null,songs=lib&&Array.isArray(lib.songs)?lib.songs:[];
      const out=[];
      if(hoy)hoy.ids.forEach(function(id){const s=songs.filter(function(x){return x&&x.id===id})[0];if(!s)return;const o={title:s.title||'',artist:s.artist||'',lyrics:s.lyrics||''};
        /* Video secuencia de Arpa: la página /letras la muestra con una etiqueta */
        if(s.videoSecuencia){o.videoSecuencia=true;o.video=s.video||'';o.videoId=s.videoId||'';o.videoFalta=!media.has(String(s.videoId||''))}
        out.push(o)});
      return send(res,200,JSON.stringify({at:hoy&&hoy.at||0,src:hoy&&hoy.src||'',name:hoy&&hoy.name||'',songs:out}),'application/json; charset=utf-8');
    }
    if(p==='/api/biblioteca'&&req.method==='GET'){
      if(!fs.existsSync(LIB))return send(res,404,'{}','application/json');
      return send(res,200,fs.readFileSync(LIB),'application/json; charset=utf-8');
    }
    if(p==='/api/biblioteca'&&req.method==='POST'){
      const b=await readBody(req,60e6);
      try{saveLib(b)}catch(e){return send(res,500,JSON.stringify({ok:false,error:'No se pudo guardar en '+DATA_DIR}),'application/json')}
      return send(res,200,'{"ok":true}','application/json');
    }
    /* LUTs (.cube) guardados en la carpeta del programa: se cargan una vez y salen solos en esta y en cualquier compu que use este programa */
    if(p==='/api/luts'&&req.method==='GET'){
      const out=[],seen={};
      for(const d of lutDirs()){let fl=[];try{fl=fs.readdirSync(d)}catch(e){continue}
        fl.forEach(function(f){if(!/\.cube$/i.test(f))return;const n=f.replace(/\.cube$/i,'');if(seen[n])return;seen[n]=1;try{out.push({name:n,text:fs.readFileSync(path.join(d,f),'utf8')})}catch(e){}})}
      return send(res,200,JSON.stringify({luts:out}),'application/json; charset=utf-8');
    }
    if(p==='/api/luts'&&req.method==='POST'){
      const n=String(u.searchParams.get('name')||'').replace(/[\\\/:*?"<>|]+/g,' ').trim().slice(0,80);
      const b=await readBody(req,20e6),t=b.toString('utf8');
      if(!n||!/LUT_3D_SIZE/i.test(t))return send(res,400,'{"ok":false}','application/json');
      const d=path.join(DATA_DIR,'luts');try{fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,n+'.cube'),t)}catch(e){return send(res,500,'{"ok":false}','application/json')}
      return send(res,200,'{"ok":true}','application/json');
    }
    if(p==='/api/biblias')return send(res,200,JSON.stringify(bibles()),'application/json');
    const bm=/^\/biblia\/([A-Za-z0-9_-]{1,40})\.json$/.exec(p);
    if(bm){const d=findBibleDir(),f=d&&path.join(d,bm[1]+'.json');if(f&&fs.existsSync(f))return send(res,200,fs.readFileSync(f),'application/json; charset=utf-8');return send(res,404,'No existe')}
    if(p==='/api/logo'&&req.method==='POST'){
      const b=await readBody(req,20e6);const m=/^data:(image\/[A-Za-z0-9.+-]+);base64,([\s\S]*)$/.exec(b.toString('utf8'));
      if(!m)return send(res,400,'{"ok":false}','application/json');
      logo={type:m[1],buf:Buffer.from(m[2],'base64')};return send(res,200,'{"ok":true}','application/json');
    }
    if(p==='/api/logo'&&req.method==='GET'){
      if(!logo)return send(res,404,'No existe');
      res.writeHead(200,{'Content-Type':logo.type,'Cache-Control':'max-age=31536000','Access-Control-Allow-Origin':'*'});return res.end(logo.buf);
    }
    if(p==='/api/state'&&req.method==='GET')return send(res,200,JSON.stringify(state||{}),'application/json');
    if(p==='/api/state'&&req.method==='POST'){
      const b=await readBody(req,8e6);const st=JSON.parse(b.toString('utf8'));
      /* Se acepta un estado completo (la consola) o parcial (otra computadora, p. ej. Arpa) */
      state=st.partial?Object.assign({},state||{},st,{partial:undefined}):st;
      broadcast('state',JSON.stringify(state));return send(res,200,'{"ok":true}','application/json');
    }
    if(p==='/api/deck'&&req.method==='POST'){const b=await readBody(req,200e6);deck=b;return send(res,200,'{"ok":true}','application/json')}
    if(p==='/api/deck'&&req.method==='GET')return send(res,200,deck||'',deckType);
    /* ===== Puente con Arpa =====
       Arpa manda órdenes (canción, sección, siguiente, descanso…) y la consola de Taber las hace.
       Ver servidor/PUENTE-ARPA.md */
    if(p==='/api/time')return send(res,200,JSON.stringify({t:Date.now()}),'application/json');
    if(p==='/api/arpa'&&req.method==='POST'){
      const b=await readBody(req,1e6);let cmd;try{cmd=JSON.parse(b.toString('utf8'))}catch(e){return send(res,400,JSON.stringify({ok:false,error:'JSON inválido'}),'application/json')}
      const list=Array.isArray(cmd)?cmd:[cmd];
      const n=toRole('operador','arpa',JSON.stringify(list.map(c=>Object.assign({},c,{t:Date.now()}))));
      if(!n)return send(res,409,JSON.stringify({ok:false,error:'La consola de Taber no está abierta'}),'application/json');
      return send(res,200,JSON.stringify({ok:true,consolas:n}),'application/json');
    }
    /* La consola le pide a Arpa el setlist de hoy (botón «Traer de Arpa»). Arpa contesta con la orden setlist */
    if(p==='/api/pedir-setlist'&&req.method==='POST'){
      const n=toRole('arpa','pedir-setlist',JSON.stringify({t:Date.now()}));
      return send(res,200,JSON.stringify({ok:true,arpa:n}),'application/json');
    }
    if(p==='/api/sync'&&req.method==='GET')return send(res,200,JSON.stringify(sync||{}),'application/json');
    if(p==='/api/sync'&&req.method==='POST'){
      /* {id, playing, pos, at}: pos = segundo del video en el instante "at" (hora del servidor, ms) */
      const b=await readBody(req,1e5);const j=JSON.parse(b.toString('utf8'));
      if(!j.at)j.at=Date.now();sync=j;broadcast('sync',JSON.stringify(sync));
      return send(res,200,'{"ok":true}','application/json');
    }
    if(p==='/api/media'&&req.method==='GET')return send(res,200,JSON.stringify(mediaList()),'application/json');
    if(p==='/api/media/subida'&&req.method==='GET'){
      const name=safeName(u.searchParams.get('name')),total=+(u.searchParams.get('size')||0);
      if(!(total>0))return send(res,400,'{"ok":false}','application/json');
      const id=doneId(name,total),pf=partOf(name,total);
      if(id)return send(res,200,JSON.stringify({id,url:'/media/'+id,name,done:true,have:total}),'application/json');
      return send(res,200,JSON.stringify({have:fsize(pf),busy:ups.has(pf)}),'application/json');
    }
    if(p==='/api/media'&&req.method==='POST'){
      const name=safeName(u.searchParams.get('name')||('m'+(mediaN+1)+'.bin')),total=+(u.searchParams.get('size')||0)||0;
      const clen=req.headers['content-length']!=null?+req.headers['content-length']:-1;
      try{fs.mkdirSync(MEDIA_DIR,{recursive:true})}catch(e){}
      /* Con size se puede reanudar; sin size (la consola, arpa-puente viejo) es un temporal que se borra si se corta */
      const pf=total>0?partOf(name,total):path.join(MEDIA_DIR,'.subida-'+crypto.randomBytes(6).toString('hex')+'.part');
      if(ups.has(pf))return send(res,409,JSON.stringify({ok:false,busy:true,have:fsize(pf),error:'Ese archivo ya se está subiendo'}),'application/json');
      const have=total>0?fsize(pf):0,offset=total>0?+(u.searchParams.get('offset')||0):0;
      if(offset&&offset!==have)return send(res,409,JSON.stringify({ok:false,have,error:'Hay que seguir desde '+have}),'application/json');
      if(total>0&&clen>=0&&offset+clen>total)return send(res,400,JSON.stringify({ok:false,error:'Más grande de lo dicho'}),'application/json');
      ups.add(pf);
      /* Se guarda directo al disco, sin cargarlo entero en memoria (los videos pesan) */
      let got=0,cut=false;const ws=fs.createWriteStream(pf,{flags:offset?'a':'w'});
      const closed=new Promise(ok=>{ws.on('close',ok);ws.on('error',ok)});
      const result=await new Promise(ok=>{
        let fin=false;const end=v=>{if(fin)return;fin=true;ok(v)};
        const abort=()=>{if(fin)return;cut=true;req.unpipe(ws);ws.end();end('cortada')};
        req.on('data',d=>{got+=d.length;if(got>4e9){abort();req.destroy()}});
        req.on('aborted',abort);req.on('error',abort);res.on('close',abort);
        /* Wi-Fi colgado: si en 30 s no llega nada, se corta (Node 13+ no tiene tiempo límite por su cuenta) */
        req.setTimeout(30000,()=>{abort();req.destroy()});
        ws.on('error',()=>{cut=true;end('disco')});
        ws.on('finish',()=>end('ok'));
        req.pipe(ws);
      });
      await closed;ups.delete(pf);
      const now=fsize(pf),rm=()=>{try{fs.unlinkSync(pf)}catch(e){}};
      if(result!=='ok'||cut){if(!total||result==='disco')rm();if(!res.headersSent)send(res,result==='disco'?500:400,JSON.stringify({ok:false,have:total?fsize(pf):0,error:result==='disco'?'No se pudo guardar en '+MEDIA_DIR:'Se cortó la subida'}),'application/json');return}
      if(clen>=0&&got!==clen){if(!total)rm();return send(res,400,JSON.stringify({ok:false,have:total?now:0,error:'Llegó incompleto'}),'application/json')}
      if(total>0&&now!==total){if(now>total)rm();return send(res,409,JSON.stringify({ok:false,have:now>total?0:now,error:'Falta una parte'}),'application/json')}
      const id='m'+(++mediaN),file=path.join(MEDIA_DIR,id+'-'+name);
      try{fs.renameSync(pf,file)}catch(e){rm();return send(res,500,JSON.stringify({ok:false,error:'No se pudo guardar en '+MEDIA_DIR}),'application/json')}
      const type=req.headers['content-type']||MIME[(name.split('.').pop()||'').toLowerCase()]||'application/octet-stream';
      media.set(id,{file,name,type,size:now,from:u.searchParams.get('from')||'',t:Date.now()});
      const ml=JSON.stringify(mediaList());toRole('operador','media',ml);toRole('arpa','media',ml);
      return send(res,200,JSON.stringify({id,url:'/media/'+id,name,kind:mediaKind(type,name)}),'application/json');
    }
    const md=/^\/api\/media\/(m\d+)$/.exec(p);
    /* Un video que alguna canción usa como video secuencia no se borra */
    if(md&&req.method==='DELETE'){
      let lib=null;try{lib=JSON.parse(fs.readFileSync(LIB,'utf8'))}catch(e){}
      const uses=(lib&&Array.isArray(lib.songs)?lib.songs:[]).filter(function(x){return x&&x.videoSecuencia&&String(x.videoId||'')===md[1]});
      if(uses.length)return send(res,409,JSON.stringify({ok:false,error:'Es la video secuencia de «'+(uses[0].title||'una canción')+'»: no se borra.',songs:uses.map(function(x){return x.title||''})}),'application/json; charset=utf-8');
    }
    if(md&&req.method==='DELETE'){const m=media.get(md[1]);if(m){media.delete(md[1]);try{fs.unlinkSync(m.file)}catch(e){}}const ml=JSON.stringify(mediaList());toRole('operador','media',ml);toRole('arpa','media',ml);return send(res,200,'{"ok":true}','application/json')}
    const mm=/^\/media\/(m\d+)$/.exec(p);
    if(mm&&media.has(mm[1])){
      const m=media.get(mm[1]);let size;try{size=fs.statSync(m.file).size}catch(e){return send(res,404,'No existe')}
      const range=req.headers.range,h0={'Content-Type':m.type,'Accept-Ranges':'bytes','Access-Control-Allow-Origin':'*','Cache-Control':'max-age=86400','Content-Disposition':'inline; filename="'+encodeURIComponent(m.name)+'"'};
      if(range){const r=/bytes=(\d*)-(\d*)/.exec(range)||[];let s0=r[1]?+r[1]:0,e=r[2]?+r[2]:size-1;if(!r[1]&&r[2]){s0=Math.max(0,size-(+r[2]));e=size-1}if(e>=size)e=size-1;
        if(s0>e||s0>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
        res.writeHead(206,Object.assign(h0,{'Content-Range':'bytes '+s0+'-'+e+'/'+size,'Content-Length':e-s0+1}));return fs.createReadStream(m.file,{start:s0,end:e}).pipe(res)}
      res.writeHead(200,Object.assign(h0,{'Content-Length':size}));return fs.createReadStream(m.file).pipe(res);
    }
    send(res,404,'No existe');
  }catch(e){send(res,400,'Error: '+e.message)}
});
global.TABER_HTTP=server;
/* Latido cada 15 s. Va como evento «ping» (v11) para que Arpa note una conexión muerta y se reconecte; las páginas lo ignoran */
setInterval(()=>{for(const c of clients){try{c.res.write('event: ping\ndata: {}\n\n')}catch(e){}}},15000);

server.on('error',e=>{
  if(e.code==='EADDRINUSE'){
    console.log('\nTaber Screens ya está abierto en el puerto '+PORT+'. Revisando si hay versión nueva…');
    /* El que ya está abierto revisa ahora mismo, así volver a abrir el .bat siempre trae lo último */
    let done=false;const fin=()=>{if(done)return;done=true;openBrowser();setTimeout(()=>process.exit(0),1500)};
    const rq=http.get({host:'127.0.0.1',port:PORT,path:'/api/update',timeout:20000},r=>{let b='';r.on('data',d=>{b+=d});r.on('end',()=>{
      try{const j=JSON.parse(b);console.log('   '+(j.changed?'✓ Taber se actualizó a la versión más nueva.':j.update&&j.update.msg||''))}catch(x){}
      fin()})});
    rq.on('timeout',()=>rq.destroy());rq.on('error',fin);
  }
  else{console.error(e);process.exit(1)}
});
function openBrowser(){
  const url='http://localhost:'+PORT+'/';
  const cmd=process.platform==='win32'?'start "" "'+url+'"':process.platform==='darwin'?'open "'+url+'"':'xdg-open "'+url+'"';
  exec(cmd,()=>{});
}
loadMediaDir();
server.listen(PORT,'0.0.0.0',()=>{
  const list=ips();
  console.log('\n  ==============================================');
  console.log('   TABER SCREENS está funcionando');
  console.log('  ==============================================\n');
  console.log('   Consola (esta computadora):  http://localhost:'+PORT);
  if(list.length){console.log('\n   En el navegador de cada pantalla pon:');list.forEach((a,i)=>console.log('     '+(i?'o  ':'   ')+'http://'+a+':'+PORT))}
  else console.log('\n   No encontré una red. Conecta esta computadora al Wi-Fi.');
  console.log('\n   OBS (Fuente de navegador):   http://localhost:'+PORT+'/obs');
  if(list.length)console.log('   Controlar desde otro aparato: http://'+list[0]+':'+PORT+'/consola');
  if(list.length)console.log('   Letras del setlist de hoy (celulares): http://'+list[0]+':'+PORT+'/letras');
  console.log('\n   Las pantallas tienen que estar en la misma red Wi-Fi.');
  console.log('   Las canciones se guardan en: '+LIB);
  console.log('   No cierres esta ventana mientras dure el culto.\n');
  /* Primero revisa si hay versión nueva (máx. ~15 s) y luego abre el navegador, para que ya se vea la nueva */
  console.log('   Revisando si hay versión nueva de Taber…');
  const t0=Date.now();
  checkUpdate().then(()=>{console.log('   '+updateInfo.msg+'\n');if(!process.env.NO_BROWSER)openBrowser()});
  setInterval(checkUpdate,60*60*1000);
  /* Cada hora también baja el programa nuevo, si lo hay. No se cambia a mitad del culto: se usa al volver a abrir. */
  setInterval(()=>{if(global.TABER_FETCH_SERVER)global.TABER_FETCH_SERVER().then(r=>{if(r.changed){SERVER_INFO.pending=r.v;console.log('   ✓ Hay una versión nueva del programa ('+r.v+'). Se usará al volver a abrir Taber Screens.')}})},60*60*1000);
});
}
