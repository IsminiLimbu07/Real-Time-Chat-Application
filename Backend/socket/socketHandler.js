// socket/socketHandler.js
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Message from '../models/Message.js';

const connectedUsers = new Map();

export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid token'));
  }
};

export const handleSocketConnection = (io) => {
  io.on('connection', async (socket) => {
    try {
      console.log(`🔌 User ${socket.user.username} connected (${socket.id})`);
      
      connectedUsers.set(socket.user._id.toString(), {
        socketId: socket.id,
        username: socket.user.username,
        userId: socket.user._id.toString(),
        avatar: socket.user.avatar,
        connectedAt: new Date()
      });

      await User.findByIdAndUpdate(socket.user._id, { 
        isOnline: true,
        lastSeen: new Date()
      });

      socket.join('general');

      const onlineUsers = Array.from(connectedUsers.values());
      io.emit('users_online', onlineUsers);

      socket.emit('connection_success', {
        message: 'Connected to chat server',
        user: socket.user,
        onlineUsers
      });

      socket.on('join_room', async (room) => {
        try {
          socket.join(room);
          socket.emit('joined_room', { room, success: true });
          console.log(`📁 ${socket.user.username} joined room: ${room}`);
        } catch (error) {
          socket.emit('error', { message: 'Failed to join room' });
        }
      });

      socket.on('leave_room', (room) => {
        socket.leave(room);
        socket.emit('left_room', { room });
        console.log(`📁 ${socket.user.username} left room: ${room}`);
      });

      socket.on('send_message', async (data) => {
        try {
          const { content, messageType = 'text', fileName, fileUrl, room = 'general' } = data;

          if (!content || content.trim().length === 0) {
            socket.emit('error', { message: 'Message content is required' });
            return;
          }

          const message = new Message({
            sender: socket.user._id,
            content: content.trim(),
            messageType,
            fileName,
            fileUrl,
            room
          });

          await message.save();
          await message.populate('sender', 'username avatar isOnline');

          console.log(`💬 New message in ${room}: ${socket.user.username}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`);

          io.to(room).emit('new_message', message);
        } catch (error) {
          console.error('Send message error:', error);
          socket.emit('error', { message: 'Failed to send message' });
        }
      });

      socket.on('typing', (data) => {
        const { room = 'general', isTyping } = data;
        
        socket.to(room).emit('user_typing', {
          userId: socket.user._id,
          username: socket.user.username,
          isTyping
        });
      });

      socket.on('add_reaction', async (data) => {
        try {
          const { messageId, emoji, room = 'general' } = data;

          if (!messageId || !emoji) {
            socket.emit('error', { message: 'Message ID and emoji are required' });
            return;
          }

          const message = await Message.findById(messageId);
          if (!message) {
            socket.emit('error', { message: 'Message not found' });
            return;
          }

          const existingReactionIndex = message.reactions.findIndex(
            r => r.user.toString() === socket.user._id.toString() && r.emoji === emoji
          );

          if (existingReactionIndex > -1) {
            message.reactions.splice(existingReactionIndex, 1);
            console.log(`➖ ${socket.user.username} removed reaction ${emoji} from message`);
          } else {
            message.reactions.push({
              user: socket.user._id,
              emoji,
              createdAt: new Date()
            });
            console.log(`➕ ${socket.user.username} added reaction ${emoji} to message`);
          }

          await message.save();
          await message.populate('reactions.user', 'username');

          io.to(room).emit('message_updated', message);
        } catch (error) {
          console.error('Add reaction error:', error);
          socket.emit('error', { message: 'Failed to add reaction' });
        }
      });

      socket.on('disconnect', async (reason) => {
        try {
          console.log(`🔌 User ${socket.user.username} disconnected (${reason})`);
          
          connectedUsers.delete(socket.user._id.toString());

          await User.findByIdAndUpdate(socket.user._id, { 
            isOnline: false,
            lastSeen: new Date()
          });

          const onlineUsers = Array.from(connectedUsers.values());
          io.emit('users_online', onlineUsers);
        } catch (error) {
          console.error('Disconnect error:', error);
        }
      });

      socket.on('error', (error) => {
        console.error('Socket error:', error);
      });

    } catch (error) {
      console.error('Connection error:', error);
      socket.emit('error', { message: 'Connection failed' });
    }
  });
};

export { connectedUsers };