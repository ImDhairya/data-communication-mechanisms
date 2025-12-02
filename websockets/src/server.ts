import { createServer } from 'node:http';
import express from 'express';
import { Server } from 'socket.io'

const app = express();
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*"
  }
})

const ROOM = "group"

io.on('connection', (socket) => {
  console.log("A user is connected.", socket.id)

  socket.on('joinRoom', async (
    userName
  ) => {
    console.log(userName, " is joining the group.")
    await socket.join(ROOM)


    // send to all including the user that has joined the group
    io.to(ROOM).emit("roomNotice", userName)


    // broadcast, sending to everyone other than the onejoing i.e. broadcasting.
    socket.to(ROOM).emit("roomNotice", userName)
  })


  socket.on('chatMessage', (message) => {
    console.log(typeof message)
    socket.to(ROOM).emit("chatMessage", message)
  })
})

server.listen(3000, () => {
  console.log('server running at http://localhost:3000');
});
