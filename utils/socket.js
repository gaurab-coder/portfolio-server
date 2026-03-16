/**
 * @desc Socket.IO event handlers for real-time notifications
 * @usage Handles user connections, private room joining, and disconnections
 * @param {Server} io - Socket.IO server instance
 */

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(
      'Socket connected:',
      socket.id,
      'UserId:',
      socket.user?.id || 'unknown'
    );

    /**
     * @desc Join user to their own private socket room
     * @event 'join'
     * @param {string} userId - ID of the user
     */
    socket.on('join', (userId) => {
      if (!socket.user || userId !== socket.user.id) {
        socket.emit('error', { message: 'Unauthorized to join this room' });
        return;
      }

      socket.join(userId);
      console.log(`User ${userId} joined private socket room`);
    });

    /**
     * @desc Handle socket disconnection
     * @event 'disconnect'
     */
    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};
