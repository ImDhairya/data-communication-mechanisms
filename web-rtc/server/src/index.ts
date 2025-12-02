import { Server } from 'socket.io'


const io = new Server(8000, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
})

const emailToSocketIdMap = new Map();
const socketIdToEmailMap = new Map();


io.on("connection", (socket) => {
  console.log("Socket connected", socket.id)
  socket.on("room:join", data => {
    const { email, room } = data
    console.log(data)
    emailToSocketIdMap.set(email, socket.id)
    socketIdToEmailMap.set(socket.id, email)
    socket.join(room)
    socket.to(room).emit(`user:joined`, { email, id: socket.id })
    // socket.emit("room:join", data)
    io.to(socket.id).emit("room:join", data)
  })


  socket.on("user:call", ({ to, offer }) => {
    io.to(to).emit("incoming:call", { from: socket.id, offer })
  })
  

  socket.on("call:accepted", ({ to, answer }) => {
    io.to(to).emit("call:accepted", { from: socket.id, answer })
  })

  socket.on("peer:negotiationneeded", ({ to, offer }) => {
    io.to(to).emit("peer:negotiationneeded", { from: socket.id, offer })
  })


  socket.on("peer:negotiationdone", ({ to, answer }) => {
    console.log(socket.id, "peer:negotiationdone", answer)
    io.to(to).emit("peer:negotiationfinal", { from: socket.id, answer })
  })


})



