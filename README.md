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
