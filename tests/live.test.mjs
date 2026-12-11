import assert from 'node:assert/strict';
import { createRoom, joinRoom, roomAction, roomView } from '../server/live-engine.mjs';

const host='host-test', alfa='alfa-test', beta='beta-test';
const room=createRoom('ABC234',host);
assert.throws(()=>roomAction(room,host,{type:'next',round:-1}),/Tunggu peserta/);
joinRoom(room,'Alfa',alfa);
joinRoom(room,'Beta',beta);
assert.throws(()=>joinRoom(room,'alfa','different'),/sudah dipakai/);
assert.throws(()=>roomView(room,'unknown'),/Gabung/);
assert.throws(()=>roomAction(room,alfa,{type:'next',round:-1}),/Hanya host/);
assert.equal(roomAction(room,host,{type:'next',round:-1}),true);
assert.equal(Object.hasOwn(roomView(room,alfa).question,'a'),false);
assert.throws(()=>roomAction(room,alfa,{type:'answer',round:0,answer:'0'}),/format/);
assert.equal(roomAction(room,alfa,{type:'answer',round:0,answer:0}),true);
assert.equal(roomAction(room,alfa,{type:'answer',round:0,answer:0}),false);
assert.equal(roomView(room,alfa).answer.correct,true);
assert.equal(roomView(room,beta).answer,null);
assert.throws(()=>roomAction(room,host,{type:'next',round:-1}),/berganti/);
roomAction(room,beta,{type:'answer',round:0,answer:1});
assert.equal(roomView(room,host).answered,2);
assert.deepEqual(roomView(room,host).leaderboard.map(x=>[x.alias,x.score]),[['Alfa',100],['Beta',0]]);
const rest=[0,'0110',1,[2,0,1],'01',1,6,1,0];
for(const [i,answer] of rest.entries()) {
  roomAction(room,host,{type:'next',round:i});
  roomAction(room,alfa,{type:'answer',round:i+1,answer});
}
roomAction(room,host,{type:'next',round:9});
assert.equal(roomView(room,host).status,'finished');
assert.equal(roomView(room,host).leaderboard[0].score,1000);
assert.throws(()=>roomView(room,host,room.expiresAt),/kedaluwarsa/);

const previous=createRoom('DEF567',host);
delete previous.bank;
joinRoom(previous,'Alfa',alfa);
for (let round=-1;round<5;round++) roomAction(previous,host,{type:'next',round});
assert.equal(roomView(previous,alfa).question.length,7);
roomAction(previous,alfa,{type:'answer',round:5,answer:'1011000'});
assert.equal(roomView(previous,alfa).answer.correct,true);
