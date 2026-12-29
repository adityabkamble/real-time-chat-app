# Real-time Chat App

Rooms, presence (online users), typing indicators and last-50 message
history per room. Node.js + Express + Socket.IO, vanilla JS frontend.

## Run
npm install && npm start   # http://localhost:3000

## Test
npm test  (two Socket.IO clients join a room and exchange a message)

## Deploy
Live demo: https://real-time-chat-app-cl1i.onrender.com/ (free tier may take a short time to wake). render.yaml is included for Render. Set MONGODB_URI for MongoDB persistence and JWT_SECRET in production; the current live demo has MONGODB_URI configured, so message history and registered users persist in MongoDB Atlas across restarts (verified 2026-12-29 by sending a message, restarting the Render service, rejoining the room and seeing the history).

## Honest limitations
Presence is in-memory and does not scale across multiple server instances. Guest chat works without an account; optional JWT register/login is available, and guest display names are self-chosen. Add a Redis adapter for multi-instance production. Without MONGODB_URI, the app falls back to in-memory storage that resets on restart.

## Screenshot
![Live app](https://image.thum.io/get/width/900/https://real-time-chat-app-cl1i.onrender.com/)

## Architecture
`vanilla-JS client ⇄ Socket.IO events (join room, message, typing, presence) ⇄ Express/Node server with MongoDB-backed message/user persistence when MONGODB_URI is set`

## Differentiator
Real-time transport engineering — rooms, presence and typing indicators over WebSockets — rather than AI chat; the AI chatbot in this portfolio is the separate document-RAG project.

## Tests
1 Node test in `test/chat.test.js` (two Socket.IO clients join a room and exchange a message), run in CI.
