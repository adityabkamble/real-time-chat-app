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
