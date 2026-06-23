const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || '*',
      credentials: true,
    },
  });

  // Authenticate each socket connection using the JWT passed in the handshake.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication token missing.'));
    }
    try {
      const decoded = verifyToken(token);
      socket.userId = decoded.sub;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token.'));
    }
  });

  io.on('connection', (socket) => {
    // Each user gets a private room so tasks only broadcast to their own sessions
    // (e.g. multiple open tabs or devices logged in as the same user).
    socket.join(`user:${socket.userId}`);

    socket.on('disconnect', () => {
      // No-op for now; room membership is cleaned up automatically by socket.io.
    });
  });

  return io;
}

module.exports = initSocket;
