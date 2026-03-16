 const mongoose = require('mongoose');
const { createServer } = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const dbConnect = require('./config/db');
const { verifyAccessToken } = require('./utils/jwt');
const socketHandlers = require('./utils/socket');



const PORT = process.env.PORT || 5000;

(async () => {
  await dbConnect();

  const httpServer = createServer(app);

  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: {
      origin: true,
      credentials: true,
    },
  }); 

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('No token'));

      const decoded = verifyAccessToken(token);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Socket auth failed'));
    }
  });

  socketHandlers(io);
  global.io = io;

  global.sendNotification = (userId, notification) => {
    io.to(userId).emit('notification:new', notification);
  };

  global.updateUnreadCount = (userId, count) => {
    io.to(userId).emit('notification:count', count);
  };

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });

  const shutdown = async () => {
    console.log('Graceful shutdown...');
    await mongoose.disconnect();
    io.close(() => process.exit(0));
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
})();
