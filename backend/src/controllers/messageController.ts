import { Request, Response, NextFunction } from 'express';
import { Conversation, Message } from '../models/Message';
import User from '../models/User';
import { AppError } from '../middleware/error';
import { getIO } from '../utils/socketRegistry';

// ── Get Conversations ───────────────────────
export const getConversations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const conversations = await Conversation.find({
      participants: req.userId,
      isActive: true,
    })
      .sort({ lastMessageAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('participants', 'username firstName lastName avatar isVerified lastSeen')
      .populate('listing', 'title images price status')
      .populate('lastMessage');

    const total = await Conversation.countDocuments({
      participants: req.userId,
      isActive: true,
    });

    // Add unread count for current user
    const processedConversations = conversations.map((conv) => {
      const unread = conv.unreadCounts?.get(req.userId!) || 0;
      return {
        ...conv.toJSON(),
        unreadCount: unread,
      };
    });

    res.json({
      success: true,
      data: { conversations: processedConversations },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get or Create Conversation ──────────────
export const getOrCreateConversation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { participantId, listingId } = req.body;
    const currentUserId = req.userId!;

    if (participantId === currentUserId) {
      throw new AppError('Cannot create conversation with yourself', 400);
    }

    const participant = await User.findById(participantId);
    if (!participant) {
      throw new AppError('User not found', 404);
    }

    // Check for existing conversation
    let conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, participantId] },
      ...(listingId && { listing: listingId }),
    })
      .populate('participants', 'username firstName lastName avatar isVerified lastSeen')
      .populate('listing', 'title images price status')
      .populate('lastMessage');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [currentUserId, participantId],
        listing: listingId,
        unreadCounts: new Map([[currentUserId, 0], [participantId, 0]]),
      });

      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'username firstName lastName avatar isVerified lastSeen')
        .populate('listing', 'title images price status');
    }

    res.json({
      success: true,
      data: { conversation },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Messages ────────────────────────────
export const getMessages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found', 404);
    }

    if (!conversation.participants.some((p) => p.toString() === req.userId)) {
      throw new AppError('Not authorized to view this conversation', 403);
    }

    const [messages, populatedConversation] = await Promise.all([
      Message.find({
        conversation: conversationId,
        isDeleted: false,
      })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('sender', 'username firstName lastName avatar'),
      Conversation.findById(conversationId)
        .populate('participants', 'username firstName lastName avatar isVerified lastSeen')
        .populate({
          path: 'listing',
          select: 'title images price status seller',
        }),
    ]);

    const total = await Message.countDocuments({
      conversation: conversationId,
      isDeleted: false,
    });

    // Mark messages as read
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.userId },
        readBy: { $ne: req.userId },
      },
      { $addToSet: { readBy: req.userId } }
    );

    // Reset unread count
    conversation.unreadCounts?.set(req.userId!, 0);
    await conversation.save();

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
        conversation: populatedConversation,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Send Message ────────────────────────────
export const sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { conversationId } = req.params;
    const { content, type = 'text', metadata } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found', 404);
    }

    if (!conversation.participants.some((p) => p.toString() === req.userId)) {
      throw new AppError('Not authorized', 403);
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.userId,
      content,
      type,
      metadata,
      readBy: [req.userId],
    });

    // Update conversation
    conversation.lastMessage = message._id as any;
    conversation.lastMessageAt = new Date();

    // Increment unread for other participants
    for (const participantId of conversation.participants) {
      if (participantId.toString() !== req.userId) {
        const current = conversation.unreadCounts?.get(participantId.toString()) || 0;
        conversation.unreadCounts?.set(participantId.toString(), current + 1);
      }
    }
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username firstName lastName avatar');

    // Broadcast in real-time to everyone in the conversation room so the
    // other participant sees the message without polling.
    try {
      const io = getIO();
      if (io && populatedMessage) {
        io.to(`conversation:${conversationId}`).emit('message:new', populatedMessage);
      }
    } catch (e) {
      // Don't fail the request if broadcast fails
    }

    res.status(201).json({
      success: true,
      data: { message: populatedMessage },
    });
  } catch (error) {
    next(error);
  }
};

// ── Delete Message ──────────────────────────
export const deleteMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const message = await Message.findById(req.params.messageId);

    if (!message) {
      throw new AppError('Message not found', 404);
    }

    if (message.sender.toString() !== req.userId) {
      throw new AppError('Not authorized', 403);
    }

    message.isDeleted = true;
    message.content = 'This message was deleted';
    await message.save();

    res.json({
      success: true,
      message: 'Message deleted.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Unread Count ────────────────────────
export const getUnreadCount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const conversations = await Conversation.find({
      participants: req.userId,
      isActive: true,
    });

    let totalUnread = 0;
    for (const conv of conversations) {
      totalUnread += conv.unreadCounts?.get(req.userId!) || 0;
    }

    res.json({
      success: true,
      data: { unreadCount: totalUnread },
    });
  } catch (error) {
    next(error);
  }
};
