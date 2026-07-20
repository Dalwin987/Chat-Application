const User = require('../model/user.js');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // Store user ID with socket
    socket.on('setup', (userId) => {
      socket.join(userId);
      socket.userId = userId;
      // Update online status
      User.findByIdAndUpdate(userId, { online: true }).exec();
      io.emit('user-online', userId);
    });

    // Join a conversation room
    socket.on('join-conversation', (convId) => {
      socket.join(convId);
      console.log(`Socket ${socket.id} joined room ${convId}`);
    });

    // Typing indicator
    socket.on('typing', ({ conversationId, senderId }) => {
      socket.to(conversationId).emit('typing', { conversationId, senderId });
    });

    socket.on('stop-typing', ({ conversationId, senderId }) => {
      socket.to(conversationId).emit('stop-typing', { conversationId, senderId });
    });

    // New message
    socket.on('send-message', (message) => {
      const conversationId = message.conversation;
      socket.to(conversationId).emit('receive-message', message);
      // Also send to sender's own socket for read receipt update
      socket.emit('message-sent', message);
    });

    // Mark message as read
    socket.on('mark-read', ({ conversationId, userId }) => {
      socket.to(conversationId).emit('read-receipt', { conversationId, userId });
    });

    // Disconnect
    socket.on('disconnect', () => {
      if (socket.userId) {
        User.findByIdAndUpdate(socket.userId, { online: false }).exec();
        io.emit('user-offline', socket.userId);
      }
      console.log('Client disconnected:', socket.id);
    });
  });
};