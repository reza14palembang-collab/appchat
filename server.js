// Minimal WebRTC signaling server
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });
const rooms = new Map();
wss.on('connection', ws => {
  let room = null;
  ws.on('message', m => {
    try {
      const d = JSON.parse(m);
      if (d.type === 'join') {
        room = d.room;
        if (!rooms.has(room)) rooms.set(room, new Set());
        rooms.get(room).add(ws);
        ws.id = d.id; ws.nick = d.nickname;
        broadcast(room, { type: 'peers', peers: [...rooms.get(room)].filter(x => x !== ws).map(x => ({ id: x.id, nickname: x.nick })) });
      }
      if (room) broadcast(room, d, ws);
    } catch {}
  });
  ws.on('close', () => {
    if (room && rooms.has(room)) {
      rooms.get(room).delete(ws);
      if (rooms.get(room).size === 0) rooms.delete(room);
      else broadcast(room, { type: 'peers', peers: [...rooms.get(room)].map(x => ({ id: x.id, nickname: x.nick })) });
    }
  });
});
function broadcast(room, data, skip) {
  if (!rooms.has(room)) return;
  for (const c of rooms.get(room)) if (c !== skip && c.readyState === 1) c.send(JSON.stringify(data));
}