import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { sendNotificationEmail } from './emailService';

type Db = PrismaClient | Prisma.TransactionClient;

export interface PendingEmail {
  userId: string;
  subject: string;
  message: string;
}

// Stores an in-app notification, optionally linking to a page in the app (e.g. /items/<id>).
// Safe to call inside a transaction.
export async function notify(
  userId: string,
  message: string,
  db: Db = prisma,
  href?: string,
): Promise<void> {
  await db.notification.create({ data: { userId, message, href } });
}

// Emails are sent only after the database transaction has committed, never inside it.
// Delivery is best effort: failures are logged and never affect the request.
export async function sendPendingEmails(emails: PendingEmail[]): Promise<void> {
  if (emails.length === 0) return;
  try {
    const userIds = [...new Set(emails.map((e) => e.userId))];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, email: true },
    });
    const emailById = new Map(users.map((u) => [u.id, u.email]));

    const results = await Promise.allSettled(
      emails.map((e) => {
        const to = emailById.get(e.userId);
        return to ? sendNotificationEmail(to, e.subject, e.message) : Promise.resolve();
      }),
    );
    for (const r of results) {
      if (r.status === 'rejected') console.error('Notification email failed:', r.reason);
    }
  } catch (err) {
    console.error('Notification emails could not be sent:', err);
  }
}