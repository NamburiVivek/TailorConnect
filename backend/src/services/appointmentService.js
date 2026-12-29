import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

export const DEFAULT_AVAILABILITY = {
  workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  startTime: '10:30 AM',
  endTime: '08:00 PM',
  slotDurationMins: 30,
  breakWindow: '01:30 PM – 02:30 PM',
  maxPerSlot: 2,
  holidays: [],
};

const STANDARD_SLOTS = [
  '10:30 AM',
  '11:30 AM',
  '01:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
  '07:00 PM',
];

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getWeekdayShort(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAY_NAMES[utcDate.getUTCDay()];
}

function formatDisplayDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function sanitizeForCustomer(doc) {
  const { internalNotes: _hidden, ...safe } = doc;
  return safe;
}

export async function getAvailabilityConfig(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('settings').doc('availability').get();
  if (!snap.exists) return { ...DEFAULT_AVAILABILITY };
  return { ...DEFAULT_AVAILABILITY, ...snap.data() };
}

export async function saveAvailabilityConfig(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const next = {
    ...payload,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await db.collection('settings').doc('availability').set(next, { merge: true });
  return { ...DEFAULT_AVAILABILITY, ...payload };
}

export async function getAvailableSlotsForDate(dateIso, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const availability = await getAvailabilityConfig(db);
  const weekday = getWeekdayShort(dateIso);
  const isWorkingDay = availability.workingDays.includes(weekday);
  const isHoliday = (availability.holidays || []).includes(dateIso);

  if (!isWorkingDay || isHoliday) {
    return {
      date: dateIso,
      weekday,
      isWorkingDay,
      isHoliday,
      maxPerSlot: availability.maxPerSlot,
      slots: STANDARD_SLOTS.map((time) => ({
        time,
        available: false,
        bookedCount: 0,
        remainingCapacity: 0,
      })),
    };
  }

  const snap = await db.collection('appointments').where('date', '==', dateIso).get();
  const activeBookings = snap.docs
    .map((d) => d.data())
    .filter((a) => a.status !== 'Cancelled' && a.status !== 'No-Show');

  const countsBySlot = {};
  for (const apt of activeBookings) {
    countsBySlot[apt.time] = (countsBySlot[apt.time] || 0) + 1;
  }

  const maxPerSlot = Number(availability.maxPerSlot) || 1;
  return {
    date: dateIso,
    weekday,
    isWorkingDay: true,
    isHoliday: false,
    maxPerSlot,
    slots: STANDARD_SLOTS.map((time) => {
      const bookedCount = countsBySlot[time] || 0;
      const remaining = Math.max(0, maxPerSlot - bookedCount);
      return {
        time,
        available: remaining > 0,
        bookedCount,
        remainingCapacity: remaining,
      };
    }),
  };
}

export async function listAppointmentsForCaller(authContext, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  if (authContext.role === 'admin') {
    const snap = await db.collection('appointments').get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const snap = await db
    .collection('appointments')
    .where('userId', '==', authContext.uid)
    .get();
  return snap.docs.map((d) => sanitizeForCustomer({ id: d.id, ...d.data() }));
}

export async function createAppointmentRecord(authContext, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const availability = await getAvailabilityConfig(db);

  const weekday = getWeekdayShort(payload.date);
  if (!availability.workingDays.includes(weekday)) {
    throw new ApiError(
      400,
      `Studio is closed on ${weekday} (${payload.date}). Please pick an open working day.`,
      'STUDIO_CLOSED'
    );
  }
  if ((availability.holidays || []).includes(payload.date)) {
    throw new ApiError(
      400,
      `${payload.date} is marked as a studio holiday.`,
      'STUDIO_HOLIDAY'
    );
  }

  const isAdmin = authContext.role === 'admin';
  const targetUserId = isAdmin && payload.userId ? payload.userId : authContext.uid;
  let customerName = payload.customerName;
  if (!customerName) {
    const userSnap = await db.collection('users').doc(targetUserId).get();
    customerName =
      (userSnap.exists ? userSnap.data()?.name : null) ||
      authContext.email?.split('@')[0] ||
      'Customer';
  }

  const aptId = `APT-${Math.floor(420 + Math.random() * 9500)}`;
  const aptRef = db.collection('appointments').doc(aptId);
  const maxPerSlot = Number(availability.maxPerSlot) || 1;
  const shopSnap = await db.collection('settings').doc('shop').get();
  const studioAddress = shopSnap.exists ? shopSnap.data()?.address || 'SHAPE Studio' : 'SHAPE Studio';

  const created = await db.runTransaction(async (tx) => {
    const dateQuery = db.collection('appointments').where('date', '==', payload.date);
    const snap = await tx.get(dateQuery);
    const activeInSlot = snap.docs
      .map((d) => d.data())
      .filter(
        (a) =>
          a.time === payload.time &&
          a.status !== 'Cancelled' &&
          a.status !== 'No-Show'
      );

    if (activeInSlot.length >= maxPerSlot) {
      throw new ApiError(
        409,
        `Slot ${payload.time} on ${payload.date} is fully booked (max ${maxPerSlot} per slot).`,
        'SLOT_CONFLICT'
      );
    }

    const initialStatus = isAdmin ? 'Confirmed' : 'Pending Confirmation';
    const record = {
      id: aptId,
      appointmentNumber: aptId,
      userId: targetUserId,
      customerName,
      type: payload.type,
      date: payload.date,
      displayDate: formatDisplayDate(payload.date),
      time: payload.time,
      studio: studioAddress,
      orderId: payload.orderId || '',
      relatedOrder: payload.relatedOrder || (payload.orderId ? `Order #${payload.orderId}` : 'New Custom Garment'),
      notes: payload.notes || '',
      internalNotes: '',
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          changedBy: isAdmin ? 'admin' : 'customer',
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    tx.set(aptRef, record);
    return record;
  });

  return isAdmin ? created : sanitizeForCustomer(created);
}

export async function updateAppointmentRecord(authContext, appointmentId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const isAdmin = authContext.role === 'admin';
  const ref = db.collection('appointments').doc(appointmentId);

  const updated = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new ApiError(404, 'Appointment not found.', 'APPOINTMENT_NOT_FOUND');
    }

    const current = { id: snap.id, ...snap.data() };
    if (!isAdmin && current.userId !== authContext.uid) {
      throw new ApiError(403, 'You cannot modify another customer appointment.', 'FORBIDDEN');
    }

    // Customers may only cancel or reschedule (never mark Completed / Confirmed / No-Show or edit internalNotes)
    if (!isAdmin) {
      if (payload.internalNotes !== undefined) {
        throw new ApiError(403, 'Internal notes are restricted to tailors.', 'FORBIDDEN');
      }
      if (payload.status && !['Cancelled', 'Pending Confirmation', 'Upcoming'].includes(payload.status)) {
        throw new ApiError(403, 'Customers may only cancel or reschedule appointments.', 'FORBIDDEN');
      }
    }

    const nextDate = payload.date || current.date;
    const nextTime = payload.time || current.time;
    const isRescheduling = Boolean(payload.date || payload.time) && (nextDate !== current.date || nextTime !== current.time);

    if (isRescheduling) {
      const availability = await getAvailabilityConfig(db);
      const weekday = getWeekdayShort(nextDate);
      if (!availability.workingDays.includes(weekday) || (availability.holidays || []).includes(nextDate)) {
        throw new ApiError(400, `Studio is unavailable on ${nextDate}.`, 'STUDIO_UNAVAILABLE');
      }
      const sameDateSnap = await tx.get(db.collection('appointments').where('date', '==', nextDate));
      const activeInSlot = sameDateSnap.docs
        .filter((d) => d.id !== appointmentId)
        .map((d) => d.data())
        .filter(
          (a) =>
            a.time === nextTime &&
            a.status !== 'Cancelled' &&
            a.status !== 'No-Show'
        );
      const maxPerSlot = Number(availability.maxPerSlot) || 1;
      if (activeInSlot.length >= maxPerSlot) {
        throw new ApiError(409, `Slot ${nextTime} on ${nextDate} is already full.`, 'SLOT_CONFLICT');
      }
    }

    const nextStatus = payload.status || (isRescheduling && !isAdmin ? 'Pending Confirmation' : current.status);
    const nextHistory = [...(current.statusHistory || [])];
    if (nextStatus !== current.status || isRescheduling) {
      nextHistory.push({
        status: nextStatus,
        date: nextDate,
        time: nextTime,
        changedBy: isAdmin ? 'admin' : 'customer',
        timestamp: new Date().toISOString(),
      });
    }

    const nextDoc = {
      ...current,
      date: nextDate,
      displayDate: formatDisplayDate(nextDate),
      time: nextTime,
      status: nextStatus,
      ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
      ...(isAdmin && payload.internalNotes !== undefined
        ? { internalNotes: payload.internalNotes }
        : {}),
      statusHistory: nextHistory,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    tx.set(ref, nextDoc, { merge: true });
    return nextDoc;
  });

  return isAdmin ? updated : sanitizeForCustomer(updated);
}
