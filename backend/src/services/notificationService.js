import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';
import { sendTransactionalEmail } from './emailService.js';

export async function listNotificationsForCaller(authContext, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap =
    authContext.role === 'admin'
      ? await db.collection('notifications').get()
      : await db.collection('notifications').where('userId', '==', authContext.uid).get();

  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function sendAdminNotification(
  payload,
  { dbOverride = null, emailSender = sendTransactionalEmail } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const existingSnap = await db.collection('notifications').get();
  const isDuplicate = existingSnap.docs.some((d) => {
    const n = d.data();
    return (
      String(n.recipient || '').toLowerCase() === payload.recipient.trim().toLowerCase() &&
      String(n.title || '').toLowerCase() === payload.title.trim().toLowerCase() &&
      n.channel === payload.channel
    );
  });

  if (isDuplicate) {
    throw new ApiError(
      409,
      'Duplicate guard: An identical notification was already sent to this recipient.',
      'DUPLICATE_NOTIFICATION'
    );
  }

  let deliveryResult = { sent: false };
  if (!payload.scheduled && payload.channel === 'Email' && payload.toEmail) {
    deliveryResult = await emailSender({
      to: payload.toEmail,
      subject: `SHAPE Atelier — ${payload.title}`,
      text: payload.message || payload.title,
    }).catch((err) => ({ sent: false, error: err.message }));
  }

  const id = `NTF-${Date.now()}`;
  const now = admin.firestore.FieldValue.serverTimestamp();
  const record = {
    id,
    userId: payload.userId || '',
    type: payload.type,
    title: payload.title,
    message: payload.message || payload.title,
    recipient: payload.recipient,
    channel: payload.channel,
    date: payload.scheduled ? 'Scheduled • Tomorrow 09:00 AM' : 'Just now',
    status: payload.scheduled ? 'Scheduled' : 'Delivered',
    deliveryMeta: deliveryResult,
    read: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('notifications').doc(id).set(record);
  return record;
}
