const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('./auth');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const SECRET = process.env.JWT_SECRET || 'chat-dev-secret-change-me';
app.use(express.json());
app.use(express.static('public'));
let Message = null, User = null, mongoReady = false;
if (process.env.MONGODB_URI) { try { const mongoose = require('mongoose'); Message = mongoose.models.Message || mongoose.model('Message', new mongoose.Schema({ room: String, name: String, text: String, at: { type: Date, default: Date.now } })); User = mongoose.models.ChatUser || mongoose.model('ChatUser', new mongoose.Schema({ email: { type: String, unique: true }, passwordHash: String })); mongoose.connect(process.env.MONGODB_URI).then(() => { mongoReady = true; console.log('MongoDB connected'); }).catch((e) => console.error('MongoDB unavailable, using memory:', e.message)); } catch (e) { console.error('mongoose unavailable:', e.message); } }
const users = new Map();
app.get('/health', (req, res) => res.json({ status: 'ok', storage: mongoReady ? 'mongodb' : 'in-memory' }));
app.post('/api/auth/register', async (req, res) => { const email = String(req.body.email || '').trim().toLowerCase(); const password = String(req.body.password || ''); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 8) return res.status(400).json({ error: 'Valid email and 8+ character password required' }); if (mongoReady) { if (await User.findOne({ email })) return res.status(409).json({ error: 'Account exists' }); await User.create({ email, passwordHash: hashPassword(password) }); } else { if (users.has(email)) return res.status(409).json({ error: 'Account exists' }); users.set(email, { email, passwordHash: hashPassword(password) }); } res.status(201).json({ email, token: signToken({ email }, SECRET), storage: mongoReady ? 'mongodb' : 'in-memory (resets on restart)' }); });
app.post('/api/auth/login', async (req, res) => { const email = String(req.body.email || '').trim().toLowerCase(); const user = mongoReady ? await User.findOne({ email }) : users.get(email); if (!user || !verifyPassword(String(req.body.password || ''), user.passwordHash)) return res.status(401).json({ error: 'Invalid credentials' }); res.json({ email, token: signToken({ email }, SECRET) }); });
const rooms = new Map();
function roomState(name) { if (!rooms.has(name)) rooms.set(name, { users: new Map(), history: [] }); return rooms.get(name); }
io.on('connection', (socket) => {
  const auth = verifyToken(socket.handshake.auth && socket.handshake.auth.token, SECRET);
  socket.on('join', async ({ name, room }) => { name = auth ? auth.email : String(name || 'Guest').slice(0, 30); room = String(room || 'general').slice(0, 40); socket.data.name = name; socket.data.room = room; socket.join(room); const state = roomState(room); state.users.set(socket.id, name); let history = state.history.slice(-50); if (mongoReady) { try { const docs = await Message.find({ room }).sort({ at: -1 }).limit(50); history = docs.reverse().map((d) => ({ name: d.name, text: d.text, at: d.at })); } catch {} } socket.emit('history', history); io.to(room).emit('presence', [...state.users.values()]); socket.to(room).emit('system', name + ' joined'); });
  socket.on('message', async (text) => { const room = socket.data.room; if (!room) return; const msg = { name: socket.data.name || 'Guest', text: String(text || '').slice(0, 1000), at: new Date() }; if (!msg.text.trim()) return; const state = roomState(room); state.history.push(msg); state.history = state.history.slice(-50); if (mongoReady) { try { await Message.create({ room, ...msg }); } catch {} } io.to(room).emit('message', msg); });
  socket.on('typing', () => { if (socket.data.room) socket.to(socket.data.room).emit('typing', socket.data.name); });
  socket.on('disconnect', () => { const room = socket.data.room; if (!room) return; const state = roomState(room); state.users.delete(socket.id); io.to(room).emit('presence', [...state.users.values()]); socket.to(room).emit('system', (socket.data.name || 'Guest') + ' left'); });
});
if (require.main === module) server.listen(process.env.PORT || 3000, () => console.log('Chat running'));
module.exports = { app, server };
