import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { listNotificationsSchema, markReadSchema } from '../schemas/notification.schema';

const router = Router();
router.use(requireAuth);

// Cheap endpoint the navbar bell polls
router.get('/unread-count', async (req, res) => {
  const count = await prisma.notification.count({
    where: { userId: req.user!.id, readAt: null },
  });
  res.json({ count });
});

router.get('/', validate(listNotificationsSchema, 'query'), async (req, res) => {
  const { limit } = res.locals.query as { limit: number };
  const userId = req.user!.id;

  const [notifications, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { id: true, message: true, href: true, readAt: true, createdAt: true },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  res.json({ notifications, unreadCount });
});

router.post('/read', validate(markReadSchema), async (req, res) => {
  const { ids } = req.body as { ids?: string[] };

  // userId is always part of the filter, so nobody can touch another user's notifications
  const result = await prisma.notification.updateMany({
    where: { userId: req.user!.id, readAt: null, ...(ids ? { id: { in: ids } } : {}) },
    data: { readAt: new Date() },
  });

  res.json({ updated: result.count });
});

export default router;