import os, json
FILES = {}
FILES['package.json'] = json.dumps({'name':'real-time-chat-app','version':'1.0.0','main':'server.js','scripts':{'start':'node server.js','test':'node --test'},'dependencies':{'express':'^4.19.2','socket.io':'^4.7.5'},'devDependencies':{'socket.io-client':'^4.7.5'}}, indent=2)
FILES['server.js'] = r'''
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
const rooms = new Map(); // room -> { users: Map, history: [] }
function roomState(name) {
  if (!rooms.has(name)) rooms.set(name, { users: new Map(), history: [] });
  return rooms.get(name);
}
io.on('connection', (socket) => {
  socket.on('join', ({ name, room }) => {
    name = String(name || 'Guest').slice(0, 30);
    room = String(room || 'general').slice(0, 30);
    socket.data.name = name; socket.data.room = room;
    socket.join(room);
    const state = roomState(room);
    state.users.set(socket.id, name);
    socket.emit('history', state.history.slice(-50));
    io.to(room).emit('presence', [...state.users.values()]);
    socket.to(room).emit('system', name + ' joined');
  });
  socket.on('message', (text) => {
    const room = socket.data.room; if (!room) return;
    const msg = { name: socket.data.name, text: String(text || '').slice(0, 500), at: new Date().toISOString() };
    if (!msg.text.trim()) return;
    const state = roomState(room);
    state.history.push(msg); state.history = state.history.slice(-100);
    io.to(room).emit('message', msg);
  });
  socket.on('typing', () => {
    if (socket.data.room) socket.to(socket.data.room).emit('typing', socket.data.name);
  });
  socket.on('disconnect', () => {
    const room = socket.data.room; if (!room) return;
    const state = roomState(room);
    state.users.delete(socket.id);
    io.to(room).emit('presence', [...state.users.values()]);
    socket.to(room).emit('system', socket.data.name + ' left');
  });
});
if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log('Chat on port ' + port));
}
module.exports = { app, server, io };
'''
FILES['public/index.html'] = r'''
<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>
<title>Real-time Chat</title><style>body{font-family:system-ui;max-width:720px;margin:20px auto;padding:0 12px}#msgs{border:1px solid #ccc;height:50vh;overflow:auto;padding:10px;border-radius:8px}input,button{padding:10px;margin:4px 0}</style></head>
<body><h1>💬 Real-time Chat</h1><p>Rooms, presence and typing indicators with Socket.IO.</p>
<input id='name' placeholder='Your name'> <input id='room' placeholder='Room' value='general'> <button id='join'>Join</button>
<p id='presence'></p><div id='msgs'></div><p id='typing'></p>
<input id='text' placeholder='Message' style='width:75%'> <button id='send'>Send</button>
<script src='/socket.io/socket.io.js'></script><script>
const socket = io(); const msgs = document.getElementById('msgs');
function add(t){ const d=document.createElement('div'); d.textContent=t; msgs.appendChild(d); msgs.scrollTop=msgs.scrollHeight; }
document.getElementById('join').onclick=()=>socket.emit('join',{name:document.getElementById('name').value,room:document.getElementById('room').value});
document.getElementById('send').onclick=()=>{const i=document.getElementById('text');socket.emit('message',i.value);i.value='';};
document.getElementById('text').oninput=()=>socket.emit('typing');
socket.on('history',h=>h.forEach(m=>add(m.name+': '+m.text)));
socket.on('message',m=>add(m.name+': '+m.text));
socket.on('system',add);
socket.on('presence',u=>document.getElementById('presence').textContent='Online: '+u.join(', '));
let timer; socket.on('typing',n=>{document.getElementById('typing').textContent=n+' is typing...';clearTimeout(timer);timer=setTimeout(()=>document.getElementById('typing').textContent='',1500);});
</script></body></html>
'''
FILES['test/chat.test.js'] = r'''
const test = require('node:test');
const assert = require('node:assert');
const { io: client } = require('socket.io-client');
const { server } = require('../server');
test('two clients exchange messages in a room', async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const a = client('http://localhost:' + port);
  const b = client('http://localhost:' + port);
  await Promise.all([a, b].map(s => new Promise(r => s.on('connect', r))));
  a.emit('join', { name: 'Asha', room: 'test' });
  b.emit('join', { name: 'Ravi', room: 'test' });
  const received = new Promise(r => b.on('message', r));
  await new Promise(r => setTimeout(r, 100));
  a.emit('message', 'hello room');
  const msg = await received;
  assert.strictEqual(msg.name, 'Asha');
  assert.strictEqual(msg.text, 'hello room');
  a.close(); b.close();
  await new Promise(r => server.close(r));
});
'''
FILES['render.yaml'] = 'services:\n  - type: web\n    name: real-time-chat-app\n    runtime: node\n    plan: free\n    buildCommand: npm install\n    startCommand: npm start\n'
FILES['README.md'] = r'''
# Real-time Chat App

Rooms, presence (online users), typing indicators and last-50 message
history per room. Node.js + Express + Socket.IO, vanilla JS frontend.

## Run
npm install && npm start   # http://localhost:3000

## Test
npm test  (two Socket.IO clients join a room and exchange a message)

## Deploy
render.yaml is included for Render free web service (npm install / npm start).

## Honest limitations
History and presence are in-memory: they reset on restart and do not
scale across multiple server instances. No accounts/authentication;
names are self-chosen. Add Redis adapter + a database for production.
'''
for path, content in FILES.items():
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    open(path, 'w').write(content.lstrip('\n'))
print('wrote', list(FILES))
