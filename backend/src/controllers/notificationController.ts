import { Request, Response, NextFunction } from 'express';
import Notification from '../models/Notification';
import { AppError } from '../middleware/error';

// ── Get Notifications ───────────────────────
export const getNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 30;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Notification.countDocuments({ user: req.userId }),
      Notification.countDocuments({ user: req.userId, isRead: false }),
    ]);

    res.json({
      success: true,
      data: { notifications, unreadCount },
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Mark as Read ────────────────────────────
export const markAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { notificationId } = req.params;
    await Notification.findOneAndUpdate(
      { _id: notificationId, user: req.userId },
      { isRead: true }
    );
    res.json({ success: true, message: 'Marked as read.' });
  } catch (error) {
    next(error);
  }
};

// ── Mark All as Read ────────────────────────
export const markAllAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await Notification.updateMany(
      { user: req.userId, isRead: false },
      { isRead: true }
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};

// ── Delete Notification ─────────────────────
export const deleteNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.notificationId, user: req.userId });
    res.json({ success: true, message: 'Notification deleted.' });
  } catch (error) {
    next(error);
  }
};
