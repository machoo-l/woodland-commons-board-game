import express from 'express';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const app=express();const http=createServer(app);
const io=new Server(http,{cors:{origin:true,methods:['GET','POST']},pingTimeout:20000,pingInterval:25000});
app.get('/health',(_,res)=>res.json({ok:true,service:'woodland-commons'}));
app.use(express.static(path.join(__dirname,'../dist')));
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'../dist/index.html')));
const rooms=new Map();
const cleanName=s=>String(s||'Forest Friend').trim().slice(0,18)||'Forest Friend';
function snapshot(room){return {code:room.code,players:room.players,game:room.game,hostId:room.hostId};}
function broadcast(room){io.to(room.code).emit('room:update',snapshot(room));}
io.on('connection',socket=>{
 socket.on('room:create',({name},ack=()=>{})=>{
  let code;do{code=Math.random().toString(36).slice(2,6).toUpperCase()}while(rooms.has(code));
  const p={id:socket.id,name:cleanName(name),resources:{berry:2,wood:2,leaf:2},animals:[],trees:0,score:0,connected:true};
  const room={code,hostId:socket.id,players:[p],game:{round:1,turn:0,log:[`${p.name} started a woodland.`],started:false}};
  rooms.set(code,room);socket.join(code);ack({ok:true,room:snapshot(room)});
 });
 socket.on('room:join',({code,name},ack=()=>{})=>{
  const room=rooms.get(String(code||'').toUpperCase());if(!room)return ack({ok:false,error:'That room code was not found.'});
  if(room.game.started)return ack({ok:false,error:'This woodland has already started.'});
  if(room.players.length>=4)return ack({ok:false,error:'This room is full (4 players maximum).'});
  const p={id:socket.id,name:cleanName(name),resources:{berry:2,wood:2,leaf:2},animals:[],trees:0,score:0,connected:true};
  room.players.push(p);room.game.log.push(`${p.name} joined the woodland.`);socket.join(room.code);broadcast(room);ack({ok:true,room:snapshot(room)});
 });
 socket.on('game:start',(_,ack=()=>{})=>{
  const room=[...rooms.values()].find(r=>r.players.some(p=>p.id===socket.id));
  if(!room||room.hostId!==socket.id)return ack({ok:false,error:'Only the host can start.'});
  room.game.started=true;room.game.log.push('The woodland season begins.');broadcast(room);ack({ok:true});
 });
 socket.on('game:action',(action,ack=()=>{})=>{
  const room=[...rooms.values()].find(r=>r.players.some(p=>p.id===socket.id));if(!room||!room.game.started)return ack({ok:false,error:'Game is not active.'});
  const idx=room.players.findIndex(p=>p.id===socket.id);if(idx!==room.game.turn)return ack({ok:false,error:'Wait for your turn.'});
  const p=room.players[idx];const result=applyAction(p,action);
  if(!result.ok)return ack(result);
  room.game.log.push(`${p.name} ${result.message}`);room.game.turn=(room.game.turn+1)%room.players.length;
  if(room.game.turn===0)room.game.round++;
  broadcast(room);ack({ok:true});
 });
 socket.on('disconnect',()=>{
  for(const room of rooms.values()){const p=room.players.find(x=>x.id===socket.id);if(p){p.connected=false;room.game.log.push(`${p.name} wandered out of range.`);broadcast(room);}}
 });
});
function applyAction(p,a){
 const cost={gather:{},plant:{wood:2,leaf:1},adopt:{berry:2,leaf:1},trade:{wood:1}};
 if(!['gather','plant','adopt','trade'].includes(a?.type))return {ok:false,error:'Unknown action.'};
 if(a.type==='gather'){const r=['berry','wood','leaf'][Math.floor(Math.random()*3)];p.resources[r]++;return {ok:true,message:`gathered 1 ${r}.`};}
 if(a.type==='trade'){if(p.resources.wood<1)return {ok:false,error:'You need 1 wood to trade.'};p.resources.wood--;p.resources.berry+=2;return {ok:true,message:'traded 1 wood for 2 berries.'};}
 for(const [r,n] of Object.entries(cost[a.type]))if(p.resources[r]<n)return {ok:false,error:`Not enough ${r}.`};
 for(const [r,n] of Object.entries(cost[a.type]))p.resources[r]-=n;
 if(a.type==='plant'){p.trees++;p.score+=2;return {ok:true,message:'planted a tree (+2 points).'};}
 p.animals.push(a.animal||'fox');p.score+=3;return {ok:true,message:`welcomed a ${a.animal||'fox'} (+3 points).`};
}
const port=Number(process.env.PORT)||3000;http.listen(port,'0.0.0.0',()=>console.log(`Woodland Commons listening on ${port}`));
