import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { createRoom, joinRoom, roomAction, roomView, roomCode, accessToken, RoomError } from '../server/live-engine.mjs';

const pathFor=code=>`crc-live/room-${code}.json`;
const options={access:'private',contentType:'application/json',cacheControlMaxAge:60};
const queue=new Map();

function reply(res,status,data) {
  res.setHeader('Cache-Control','private, no-store');
  return res.status(status).json(data);
}

async function readRoom(code) {
  const file=await get(pathFor(code),{access:'private',useCache:false});
  if(!file||file.statusCode!==200) throw new RoomError('Kode sesi tidak ditemukan.',404);
  const room=await new Response(file.stream).json();
  if(room.expiresAt<=Date.now()) throw new RoomError('Sesi ini sudah kedaluwarsa.',404);
  return {room,etag:file.blob.etag};
}

async function mutate(code,edit) {
  const previous=queue.get(code)??Promise.resolve();
  const next=previous.catch(()=>{}).then(async()=>{
    for(let attempt=0;attempt<10;attempt++) {
      const {room,etag}=await readRoom(code);
      if(edit(room)===false) return room;
      try {
        await put(pathFor(code),JSON.stringify(room),{...options,allowOverwrite:true,ifMatch:etag});
        return room;
      } catch(error) {
        if(!(error instanceof BlobPreconditionFailedError)) throw error;
        await new Promise(resolve=>setTimeout(resolve,25+Math.random()*30*(attempt+1)));
      }
    }
    throw new RoomError('Jawaban ramai masuk. Coba sekali lagi.',503);
  });
  queue.set(code,next);
  try {return await next;} finally {if(queue.get(code)===next) queue.delete(code);}
}

export default async function handler(req,res) {
  try {
    if(req.method!=='GET'&&req.method!=='POST') return reply(res,405,{error:'Metode ini tidak tersedia.'});
    const body=req.method==='POST'?(typeof req.body==='string'?JSON.parse(req.body):req.body)??{}:{};
    if(body.type==='create') {
      const code=roomCode(),token=accessToken(),room=createRoom(code,token);
      await put(pathFor(code),JSON.stringify(room),options);
      return reply(res,201,{token,room:roomView(room,token)});
    }
    const code=String(req.method==='GET'?req.query.code??'':body.code??'').trim().toUpperCase();
    if(!/^[A-Z2-9]{6}$/.test(code)) throw new RoomError('Masukkan kode sesi enam karakter.');
    if(body.type==='join') {
      const token=accessToken();
      const room=await mutate(code,room=>{joinRoom(room,body.alias,token);});
      return reply(res,200,{token,room:roomView(room,token)});
    }
    const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{48})$/)?.[1];
    if(!token) throw new RoomError('Sesi pada perangkat ini tidak tersedia.',403);
    const room=req.method==='GET'?(await readRoom(code)).room:await mutate(code,room=>roomAction(room,token,body));
    return reply(res,200,{room:roomView(room,token)});
  } catch(error) {
    if(error instanceof RoomError) return reply(res,error.status,{error:error.message});
    if(error instanceof SyntaxError) return reply(res,400,{error:'Data kuis tidak valid.'});
    console.error('CRC Live storage error',error?.name??'Unknown');
    return reply(res,503,{error:'Kuis live sedang sulit terhubung. Coba lagi sebentar.'});
  }
}
