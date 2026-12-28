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
## Screenshot
![Live app](https://image.thum.io/get/width/900/https://real-time-chat-app-cl1i.onrender.com/)

## Architecture

`vanilla-JS client ⇄ Socket.IO events (join room, message, typing, presence) ⇄ Express/Node server with in-memory rooms and last-50-message history per room`

## Differentiator

Real-time transport engineering — rooms, presence and typing indicators over WebSockets — rather than AI chat; the AI chatbot in this portfolio is the separate document-RAG project.

## Tests

1 Node test in `test/chat.test.js` (two Socket.IO clients join a room and exchange a message), run in CI.
