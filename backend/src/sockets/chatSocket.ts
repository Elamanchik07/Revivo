import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import config from '../config';
import { Message, Conversation } from '../models/Message';
import User from '../models/User';
import { logger } from '../utils/logger';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

const onlineUsers = new Map<string, string>(); // userId -> socketId

export const initializeSocket = (io: SocketIOServer): void => {
  // ── Authentication Middleware ──────────────
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, config.jwt.accessSecret) as { userId: string };
      const user = await User.findById(decoded.userId);
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    onlineUsers.set(userId, socket.id);
    logger.info(`Socket connected: ${userId}`);

    // Broadcast online status
    io.emit('user:online', { userId });

    // Update last seen
    User.findByIdAndUpdate(userId, { lastSeen: new Date() }).catch(() => {});

    // ── Join Conversation ───────────────────
    socket.on('join:conversation', async ({ conversationId }) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;
        if (!conversation.participants.some((p) => p.toString() === userId)) return;
        
        socket.join(`conversation:${conversationId}`);
        logger.debug(`User ${userId} joined conversation ${conversationId}`);
      } catch (error) {
        logger.error('Join conversation error:', error);
      }
    });

    // ── Leave Conversation ──────────────────
    socket.on('leave:conversation', ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // ── Send Message ────────────────────────
    socket.on('message:send', async ({ conversationId, content, type = 'text', metadata }) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;
        if (!conversation.participants.some((p) => p.toString() === userId)) return;

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          content,
          type,
          metadata,
          readBy: [userId],
        });

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'username firstName lastName avatar');

        // Update conversation
        conversation.lastMessage = message._id as any;
        conversation.lastMessageAt = new Date();

        for (const participantId of conversation.participants) {
          if (participantId.toString() !== userId) {
            const current = conversation.unreadCounts?.get(participantId.toString()) || 0;
            conversation.unreadCounts?.set(participantId.toString(), current + 1);
          }
        }
        await conversation.save();

        // Emit to conversation room
        io.to(`conversation:${conversationId}`).emit('message:new', populatedMessage);

        // Emit notification to offline participants
        for (const participantId of conversation.participants) {
          const pid = participantId.toString();
          if (pid !== userId) {
            const participantSocketId = onlineUsers.get(pid);
            if (participantSocketId) {
              io.to(participantSocketId).emit('notification:new', {
                type: 'message',
                title: 'New Message',
                body: content.substring(0, 100),
                data: { conversationId },
              });
            }
          }
        }
      } catch (error) {
        logger.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // ── Read Message ────────────────────────
    socket.on('message:read', async ({ conversationId, messageId }) => {
      try {
        await Message.findByIdAndUpdate(messageId, {
          $addToSet: { readBy: userId },
        });

        // Reset unread count
        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          conversation.unreadCounts?.set(userId, 0);
          await conversation.save();
        }

        io.to(`conversation:${conversationId}`).emit('message:read:update', {
          messageId,
          readBy: [userId],
        });
      } catch (error) {
        logger.error('Read message error:', error);
      }
    });

    // ── Typing Indicators ───────────────────
    socket.on('typing:start', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        isTyping: true,
      });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        isTyping: false,
      });
    });

    // ── Disconnect ──────────────────────────
    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('user:offline', { userId });
      User.findByIdAndUpdate(userId, { lastSeen: new Date() }).catch(() => {});
      logger.info(`Socket disconnected: ${userId}`);
    });
  });
};

export const getOnlineUsers = (): Map<string, string> => onlineUsers;
