// TurnoPro EU - servidor de retransmision (sin dependencias).
// Solo reenvia mensajes cifrados de extremo a extremo; no puede leer los datos.
const http=require('http');
const PORT=Number(process.env.PORT)||8787,MAX_DEV=8,TTL=16*36e5,MAX_BODY=2e6,MAX_ITEMS=80,MAX_ROOMS=500;
const rooms=new Map();
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store'};
const okId=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s),okDev=s=>typeof s==='string'&&/^[0-9a-f]{8,32}$/.test(s);
const ev=(res,name,data)=>{try{res.write('event: '+name+'\ndata: '+data+'\n\n')}catch(e){}};
const pres=r=>{for(const c of r.clients.values())ev(c,'presence',String(r.clients.size))};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),id=u.searchParams.get('room'),dev=u.searchParams.get('dev');
  if(req.method==='OPTIONS'){res.writeHead(204,H);return res.end()}
  if(u.pathname==='/'||u.pathname==='/health'){res.writeHead(200,{...H,'Content-Type':'text/plain'});return res.end('TurnoPro relay ok')}
  if(!okId(id)){res.writeHead(400,H);return res.end('room')}
  if(u.pathname==='/info'){
    const r=rooms.get(id);res.writeHead(200,{...H,'Content-Type':'application/json'});
    return res.end(JSON.stringify({n:r?r.clients.size:0,has:!!(r&&okDev(dev)&&r.clients.has(dev))}));
  }
  if(u.pathname==='/events'&&req.method==='GET'){
    if(!okDev(dev)){res.writeHead(400,H);return res.end('dev')}
    let r=rooms.get(id);
    if(!r){if(rooms.size>=MAX_ROOMS){res.writeHead(503,H);return res.end('lleno')}r={clients:new Map(),items:new Map(),last:Date.now()};rooms.set(id,r)}
    if(!r.clients.has(dev)&&r.clients.size>=MAX_DEV){res.writeHead(429,H);return res.end('sala llena')}
    res.writeHead(200,{...H,'Content-Type':'text/event-stream','Connection':'keep-alive','X-Accel-Buffering':'no'});
    const old=r.clients.get(dev);if(old){try{old.end()}catch(e){}}
    r.clients.set(dev,res);r.last=Date.now();
    for(const [pid,c] of r.items)ev(res,'item',JSON.stringify({pid,c}));
    ev(res,'ready','1');pres(r);
    const ka=setInterval(()=>{try{res.write(': ka\n\n')}catch(e){}},20000);
    req.on('close',()=>{clearInterval(ka);if(r.clients.get(dev)===res){r.clients.delete(dev);pres(r)}});
    return;
  }
  if(u.pathname==='/send'&&req.method==='POST'){
    const r=rooms.get(id);let n=0;const parts=[];
    req.on('data',d=>{n+=d.length;if(n>MAX_BODY){res.writeHead(413,H);res.end();req.destroy()}else parts.push(d)});
    req.on('end',()=>{
      if(n>MAX_BODY)return;
      try{
        const m=JSON.parse(Buffer.concat(parts).toString('utf8'));
        if(!r||!okDev(m.dev)||!r.clients.has(m.dev)){res.writeHead(403,H);return res.end()}
        if(typeof m.pid!=='string'||m.pid.length>64||typeof m.c!=='string'){res.writeHead(400,H);return res.end()}
        if(!r.items.has(m.pid)&&r.items.size>=MAX_ITEMS){res.writeHead(413,H);return res.end()}
        r.items.set(m.pid,m.c);r.last=Date.now();
        const d=JSON.stringify({pid:m.pid,c:m.c});
        for(const [k,c] of r.clients){if(k!==m.dev)ev(c,'item',d)}
        res.writeHead(204,H);res.end();
      }catch(e){res.writeHead(400,H);res.end()}
    });
    return;
  }
  res.writeHead(404,H);res.end();
});
// Los datos cifrados se borran de la memoria 16 horas despues de la ultima actividad.
setInterval(()=>{const now=Date.now();for(const [id,r] of rooms){if(now-r.last>TTL){r.items.clear();if(!r.clients.size)rooms.delete(id)}}},600000).unref();
if(require.main===module)server.listen(PORT,()=>console.log('TurnoPro relay escuchando en el puerto '+PORT));
module.exports=server;
