#!/usr/bin/env node
/* Taber Screens · servidor para conectar las pantallas por IP (misma red Wi-Fi).
   No necesita instalar nada más que Node.js (o usar TaberScreens.exe, que ya lo trae).
   - http://localhost:7777          → la consola (Taber)
   - http://IP-DE-ESTA-PC:7777/pantalla → en el navegador de cada pantalla o televisor
   - http://localhost:7777/obs      → Fuente de navegador en OBS (letras con fondo transparente)
   Otra computadora (por ejemplo Arpa) puede mandar órdenes con POST /api/state. */
'use strict';
const http=require('http'),https=require('https'),crypto=require('crypto'),fs=require('fs'),path=require('path'),os=require('os'),{exec}=require('child_process');

const PORT=+(process.env.PORT||process.argv[2]||7777);
/* Busca index.html: junto al programa (para actualizar sin reconstruir), o el que viene adentro */
function findIndex(){
  const near=[path.join(path.dirname(process.execPath),'index.html'),path.join(process.cwd(),'index.html'),path.join(__dirname,'..','index.html'),path.join(__dirname,'index.html')];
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
  }).catch(e=>{updateInfo.ok=false;updateInfo.msg='No se pudo revisar si hay versión nueva ('+e.message+'). Se usa la que ya está.'});
}

/* Biblias en el formato de Arpa: carpeta "biblia" junto al programa (copiada de Stageline/utilities/biblia) */
function findBibleDir(){
  const near=[path.join(path.dirname(process.execPath),'biblia'),path.join(process.cwd(),'biblia'),path.join(__dirname,'..','biblia'),path.join(__dirname,'biblia')];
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
/* Canciones, prédica y ajustes: se guardan en biblioteca.json, en la misma carpeta del programa.
   Así no se pierden aunque se borre el navegador, y cualquiera puede añadir canciones. */
const DATA_DIR=process.pkg?path.dirname(process.execPath):path.join(__dirname,'..');
const LIB=path.join(DATA_DIR,'biblioteca.json');
function saveLib(buf){
  JSON.parse(buf.toString('utf8'));
  try{if(fs.existsSync(LIB))fs.copyFileSync(LIB,path.join(DATA_DIR,'biblioteca-respaldo.json'))}catch(e){}
  const tmp=LIB+'.tmp';fs.writeFileSync(tmp,buf);fs.renameSync(tmp,LIB);
}
const media=new Map();let mediaN=0;
const clients=new Set();

function ips(){
  const out=[];const nets=os.networkInterfaces();
  for(const name of Object.keys(nets)){for(const n of nets[name]||[]){if((n.family==='IPv4'||n.family===4)&&!n.internal){
    const score=/^192\.168\./.test(n.address)?0:/^10\./.test(n.address)?1:/^172\.(1[6-9]|2\d|3[01])\./.test(n.address)?2:3;
    const virt=/vmware|virtual|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth/i.test(name)?10:0;
    out.push({a:n.address,s:score+virt})}}}
  return out.sort((x,y)=>x.s-y.s).map(x=>x.a);
}
function screens(){let n=0;for(const c of clients)if(c.role!=='operador')n++;return n}
function sse(c,ev,data){try{c.res.write('event: '+ev+'\ndata: '+data+'\n\n')}catch(e){}}
function broadcast(ev,data){for(const c of clients)sse(c,ev,data)}
function announce(){broadcast('clients',JSON.stringify({screens:screens()}))}

function readBody(req,limit){
  return new Promise((res,rej)=>{const chunks=[];let n=0;
    req.on('data',d=>{n+=d.length;if(n>limit){rej(new Error('grande'));req.destroy();return}chunks.push(d)});
    req.on('end',()=>res(Buffer.concat(chunks)));req.on('error',rej)});
}
function send(res,code,body,type,extra){res.writeHead(code,Object.assign({'Content-Type':type||'text/plain; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'},extra||{}));res.end(body)}

const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x');const p=u.pathname.replace(/\/+$/,'')||'/';
  try{
    if(req.method==='OPTIONS'){return send(res,204,'','text/plain',{'Access-Control-Allow-Methods':'GET,POST','Access-Control-Allow-Headers':'Content-Type'})}
    /* Desde otro aparato (televisor, otra compu) la dirección corta ya abre la pantalla */
    const local=/^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress||'');
    if(req.method==='GET'&&(p==='/'||p==='/index.html')&&!local){res.writeHead(302,{Location:'/pantalla'});return res.end()}
    if(req.method==='GET'&&(p==='/'||p==='/index.html'||p==='/pantalla'||p==='/obs'||p==='/consola')){
      return send(res,200,fs.readFileSync(INDEX),'text/html; charset=utf-8');
    }
    if(p==='/api/info')return send(res,200,JSON.stringify({app:'taber-screens',v:2,port:PORT,ips:ips(),screens:screens(),host:os.hostname(),update:updateInfo}),'application/json');
    if(p==='/api/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive','Access-Control-Allow-Origin':'*','X-Accel-Buffering':'no'});
      res.write('retry: 1500\n\n');
      const c={res,role:u.searchParams.get('role')||'pantalla'};clients.add(c);
      if(state)sse(c,'state',JSON.stringify(state));
      announce();
      req.on('close',()=>{clients.delete(c);announce()});
      return;
    }
    if(p==='/canciones-arpa.json'){
      for(const d of [path.dirname(process.execPath),process.cwd(),path.join(__dirname,'..'),__dirname]){const f=path.join(d,'canciones-arpa.json');if(fs.existsSync(f))return send(res,200,fs.readFileSync(f),'application/json; charset=utf-8')}
      return send(res,404,'No existe');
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
    if(p==='/api/biblias')return send(res,200,JSON.stringify(bibles()),'application/json');
    const bm=/^\/biblia\/([A-Za-z0-9_-]{1,40})\.json$/.exec(p);
    if(bm){const d=findBibleDir(),f=d&&path.join(d,bm[1]+'.json');if(f&&fs.existsSync(f))return send(res,200,fs.readFileSync(f),'application/json; charset=utf-8');return send(res,404,'No existe')}
    if(p==='/api/state'&&req.method==='GET')return send(res,200,JSON.stringify(state||{}),'application/json');
    if(p==='/api/state'&&req.method==='POST'){
      const b=await readBody(req,8e6);const st=JSON.parse(b.toString('utf8'));
      /* Se acepta un estado completo (la consola) o parcial (otra computadora, p. ej. Arpa) */
      state=st.partial?Object.assign({},state||{},st,{partial:undefined}):st;
      broadcast('state',JSON.stringify(state));return send(res,200,'{"ok":true}','application/json');
    }
    if(p==='/api/deck'&&req.method==='POST'){const b=await readBody(req,200e6);deck=b;return send(res,200,'{"ok":true}','application/json')}
    if(p==='/api/deck'&&req.method==='GET')return send(res,200,deck||'',deckType);
    if(p==='/api/media'&&req.method==='POST'){
      const b=await readBody(req,800e6);const id='m'+(++mediaN);
      media.set(id,{buf:b,type:req.headers['content-type']||'application/octet-stream'});
      if(media.size>12){const first=media.keys().next().value;media.delete(first)}
      return send(res,200,JSON.stringify({url:'/media/'+id}),'application/json');
    }
    const mm=/^\/media\/(m\d+)$/.exec(p);
    if(mm&&media.has(mm[1])){
      const m=media.get(mm[1]),size=m.buf.length,range=req.headers.range;
      if(range){const r=/bytes=(\d*)-(\d*)/.exec(range)||[];let s=r[1]?+r[1]:0,e=r[2]?+r[2]:size-1;if(e>=size)e=size-1;
        res.writeHead(206,{'Content-Type':m.type,'Content-Range':'bytes '+s+'-'+e+'/'+size,'Accept-Ranges':'bytes','Content-Length':e-s+1});return res.end(m.buf.subarray(s,e+1))}
      res.writeHead(200,{'Content-Type':m.type,'Content-Length':size,'Accept-Ranges':'bytes'});return res.end(m.buf);
    }
    send(res,404,'No existe');
  }catch(e){send(res,400,'Error: '+e.message)}
});
setInterval(()=>{for(const c of clients){try{c.res.write(': ping\n\n')}catch(e){}}},15000);

server.on('error',e=>{
  if(e.code==='EADDRINUSE'){console.log('\nTaber Screens ya está abierto en el puerto '+PORT+'. Abriendo el navegador…');openBrowser();setTimeout(()=>process.exit(0),1500)}
  else{console.error(e);process.exit(1)}
});
function openBrowser(){
  const url='http://localhost:'+PORT+'/';
  const cmd=process.platform==='win32'?'start "" "'+url+'"':process.platform==='darwin'?'open "'+url+'"':'xdg-open "'+url+'"';
  exec(cmd,()=>{});
}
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
  console.log('\n   Las pantallas tienen que estar en la misma red Wi-Fi.');
  console.log('   Las canciones se guardan en: '+LIB);
  console.log('   No cierres esta ventana mientras dure el culto.\n');
  /* Primero revisa si hay versión nueva (máx. ~15 s) y luego abre el navegador, para que ya se vea la nueva */
  console.log('   Revisando si hay versión nueva de Taber…');
  const t0=Date.now();
  checkUpdate().then(()=>{console.log('   '+updateInfo.msg+'\n');if(!process.env.NO_BROWSER)openBrowser()});
  setInterval(checkUpdate,60*60*1000);
});
