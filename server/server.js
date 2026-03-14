require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const userRoutes = require('./routes/users');
const { verifySocketToken } = require('./utils/auth');

const app = express();
const server = http.createServer(app);

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    credentials: true
  }
});

app.set('io', io);

const onlineUsers = new Map();

const getOnlineUsersPayload = () =>
  Array.from(onlineUsers.entries()).map(([id, value]) => ({
    id,
    username: value.username
  }));

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true
  })
);
app.use(express.json());
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);

io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) {
    return next(new Error('No token'));
  }

  try {
    const user = verifySocketToken(token);
    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log('User connected', socket.user.id);

  const { id, username } = socket.user;
  let entry = onlineUsers.get(id);
  if (!entry) {
    entry = { username, sockets: new Set() };
    onlineUsers.set(id, entry);
  }
  entry.sockets.add(socket.id);
  io.emit('online_users', getOnlineUsersPayload());

  let currentRoom = 'general';
  socket.join(currentRoom);

  socket.on('join_room', (roomName) => {
    const room = (roomName || '').trim() || 'general';
    if (currentRoom) {
      socket.leave(currentRoom);
    }
    currentRoom = room;
    socket.join(currentRoom);
  });

  socket.on('send_message', async (data) => {
    try {
      const Message = require('./models/Message');
      const msg = await Message.create({
        sender: socket.user.id,
        text: data.text,
        type: 'text',
        room: data.room || currentRoom || 'general'
      });
      const populated = await msg.populate('sender', 'username');
      io.to(populated.room).emit('new_message', populated);
    } catch (err) {
      console.error('Error saving message', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected', socket.user.id);

    const userEntry = onlineUsers.get(id);
    if (userEntry) {
      userEntry.sockets.delete(socket.id);
      if (userEntry.sockets.size === 0) {
        onlineUsers.delete(id);
      }
    }
    io.emit('online_users', getOnlineUsersPayload());
  });
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error', err);
  });

