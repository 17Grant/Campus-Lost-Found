import { prisma } from '../lib/prisma';
import { notify, sendPendingEmails, type PendingEmail } from './notifyService';
import { ALERT_THRESHOLD, findLostMatchesForFoundItem } from './vectorService';

const MAX_ALERTS_PER_ITEM = 5;

// Called after a found item is received at the desk. Notifies the owners of similar lost
// reports. Best effort: it never throws, so it cannot break the intake request.
export async function alertLostReporters(foundItemId: string): Promise<void> {
  try {
    const found = await prisma.item.findUnique({
      where: { id: foundItemId },
      select: { id: true, title: true, custodyLocation: true, reporterId: true },
    });
    if (!found) return;

    const matches = await findLostMatchesForFoundItem(
      found.id,
      ALERT_THRESHOLD,
      MAX_ALERTS_PER_ITEM * 2,
    );

    // One alert per person (their best match), and never the person who found the item
    const seen = new Set<string>([found.reporterId]);
    const unique = matches.filter((m) => {
      if (seen.has(m.reporterId)) return false;
      seen.add(m.reporterId);
      return true;
    });
    const chosen = unique.slice(0, MAX_ALERTS_PER_ITEM);
    if (chosen.length === 0) return;

    const where = found.custodyLocation ?? 'the security desk';
    const emails: PendingEmail[] = [];

    for (const m of chosen) {
      const message = `A found item that may match your lost report "${m.title}" is at ${where}: "${found.title}". Open it to check and claim it.`;
      await notify(m.reporterId, message, prisma, `/items/${found.id}`);
      emails.push({
        userId: m.reporterId,
        subject: 'A possible match for your lost item',
        message,
      });
      // Logged so the threshold can be tuned from real scores in the server logs
      console.log(
        `Watch alert: found=${found.id} lost=${m.id} similarity=${Number(m.similarity).toFixed(2)}`,
      );
    }

    await sendPendingEmails(emails);
  } catch (err) {
    console.error('Watch alerts failed:', err);
  }
}