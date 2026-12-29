import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import { onboardCustomerAccount } from '../src/services/customerAccountService.js';
import {
  sendLoginOtp,
  sendRegistrationOtp,
  verifyLoginOtp,
  verifyRegistrationOtp,
} from '../src/services/otpService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createFakeFirestore() {
  const store = { users: new Map(), measurements: new Map(), email_otps: new Map() };
  let autoId = 1;

  return {
    store,
    collection(name) {
      if (!store[name]) store[name] = new Map();
      return {
        doc(id) {
          const docId = id || `auto-${autoId++}`;
          return {
            id: docId,
            path: `${name}/${docId}`,
            async get() {
              const data = store[name]?.get(docId);
              return { exists: Boolean(data), data: () => data };
            },
            async set(data, opts) {
              const existing = opts?.merge ? store[name].get(docId) || {} : {};
              store[name].set(docId, { ...existing, ...data });
            },
            async delete() {
              store[name].delete(docId);
            },
          };
        },
      };
    },
    batch() {
      const ops = [];
      return {
        set(ref, data, _opts) {
          ops.push(() => {
            const [col, id] = ref.path.split('/');
            if (!store[col]) store[col] = new Map();
            const existing = store[col].get(id) || {};
            store[col].set(id, { ...existing, ...data });
          });
        },
        async commit() {
          ops.forEach((fn) => fn());
        },
      };
    },
  };
}

test('POST /api/customers/onboard persists customer profile and measurements while blocking role escalation', async () => {
  const fakeDb = createFakeFirestore();
  const sentEmails = [];
  const mockEmailSender = async (mail) => {
    sentEmails.push(mail);
    return { sent: true, id: `mail-${sentEmails.length}` };
  };
  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'valid-cust') {
      return { uid: 'uid-cust-1', email: 'priya@example.com', email_verified: true };
    }
    throw new Error('Bad token');
  });

  let deletedOrphanUid = null;
  const mockAuthAdmin = {
    async getUserByEmail(emailArg) {
      if (emailArg === 'orphan@example.com' && !deletedOrphanUid) {
        return { uid: 'orphan-uid-1', email: 'orphan@example.com', customClaims: {} };
      }
      if (emailArg === 'active@example.com') {
        return { uid: 'active-uid-1', email: 'active@example.com', customClaims: {} };
      }
      const err = new Error('Not found');
      err.code = 'auth/user-not-found';
      throw err;
    },
    async deleteUser(uidArg) {
      deletedOrphanUid = uidArg;
    },
  };
  await fakeDb.collection('users').doc('active-uid-1').set({ uid: 'active-uid-1', email: 'active@example.com' });

  const app = createApp({
    verifyFirebaseToken: mockVerify,
    otpDeps: {
      sendRegistrationOtp: (payload) =>
        sendRegistrationOtp(payload, {
          dbOverride: fakeDb,
          adminAuthOverride: mockAuthAdmin,
          emailSender: mockEmailSender,
        }),
      verifyRegistrationOtp: (payload) =>
        verifyRegistrationOtp(payload, {
          dbOverride: fakeDb,
          adminAuthOverride: mockAuthAdmin,
        }),
      sendLoginOtp: (payload) =>
        sendLoginOtp(payload, { dbOverride: fakeDb, emailSender: mockEmailSender }),
      verifyLoginOtp: (payload) => verifyLoginOtp(payload, { dbOverride: fakeDb }),
    },
    customerDeps: {
      onboardCustomerAccount: (authCtx, payload) =>
        onboardCustomerAccount(authCtx, payload, fakeDb, { emailSender: mockEmailSender }),
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // Active account (Auth + Firestore) blocked from registration OTP -> 409
    const activeBlocked = await fetch(`${baseUrl}/api/auth/register-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Active User',
        email: 'active@example.com',
        phone: '+91 98765 43210',
      }),
    });
    assert.equal(activeBlocked.status, 409);

    // Orphaned Auth account (deleted from Firestore) can send OTP & cleans up Auth upon verification
    const orphanOtp = await fetch(`${baseUrl}/api/auth/register-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Orphan User',
        email: 'orphan@example.com',
        phone: '+91 98765 43210',
      }),
    });
    assert.equal(orphanOtp.status, 200);
    const orphanCode = sentEmails.find((m) => m.to === 'orphan@example.com').text.match(/\b(\d{6})\b/)[1];
    const orphanVerify = await fetch(`${baseUrl}/api/auth/register-otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'orphan@example.com', otp: orphanCode }),
    });
    assert.equal(orphanVerify.status, 200);
    assert.equal(deletedOrphanUid, 'orphan-uid-1');

    // 0. Invalid phone rejected when sending OTP -> 400
    const badPhoneOtp = await fetch(`${baseUrl}/api/auth/register-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Sharma',
        email: 'priya@example.com',
        phone: '123',
      }),
    });
    assert.equal(badPhoneOtp.status, 400);

    // 0b. Send OTP -> Verify wrong OTP (400) -> Verify real OTP (200 + verificationToken)
    const sendOtpRes = await fetch(`${baseUrl}/api/auth/register-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Sharma',
        email: 'priya@example.com',
        phone: '+91 98765 43210',
      }),
    });
    assert.equal(sendOtpRes.status, 200);
    const otpEmail = sentEmails.find((m) => m.to === 'priya@example.com' && m.subject.includes('OTP'));
    assert.ok(otpEmail);
    const extractedOtp = otpEmail.text.match(/\b(\d{6})\b/)[1];

    const wrongOtpRes = await fetch(`${baseUrl}/api/auth/register-otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'priya@example.com', otp: '000000' }),
    });
    assert.equal(wrongOtpRes.status, 400);

    const verifyOtpRes = await fetch(`${baseUrl}/api/auth/register-otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'priya@example.com', otp: extractedOtp }),
    });
    assert.equal(verifyOtpRes.status, 200);
    const verificationToken = (await verifyOtpRes.json()).data.verificationToken;
    assert.ok(verificationToken);

    // Unauthenticated -> 401
    const unauth = await fetch(`${baseUrl}/api/customers/onboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Priya' }),
    });
    assert.equal(unauth.status, 401);

    // Invalid body -> 400
    const bad = await fetch(`${baseUrl}/api/customers/onboard`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-cust',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: '' }),
    });
    assert.equal(bad.status, 400);

    // Valid onboarding with spoofed role attempt -> role forced to 'customer'
    const res = await fetch(`${baseUrl}/api/customers/onboard`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-cust',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Priya Sharma',
        phone: '+91 98765 43210',
        otpVerificationToken: verificationToken,
        role: 'admin',
        measurements: { unit: 'cm', chest: '90', waist: '72' },
        stylePreferences: {
          styles: ['Traditional'],
          garments: ['Lehengas & Sarees'],
          fit: 'Regular Fit',
          fabrics: ['Silk'],
          colours: ['Burgundy'],
        },
      }),
    });
    const json = await res.json();
    assert.equal(res.status, 201);
    assert.equal(json.data.profile.role, 'customer');
    assert.equal(fakeDb.store.users.get('uid-cust-1').role, 'customer');
    assert.equal(fakeDb.store.users.get('uid-cust-1').phone, '+91 98765 43210');
    assert.equal(fakeDb.store.users.get('uid-cust-1').emailOtpVerified, true);
    assert.equal(fakeDb.store.email_otps.has('priya@example.com'), false);
    assert.equal(fakeDb.store.measurements.size, 1);

    // Welcome email sent once on first onboarding (plus 1 OTP email earlier = 2 total)
    assert.equal(sentEmails.filter((m) => /Welcome/i.test(m.subject)).length, 1);

    // Repeat onboarding sync does not duplicate account-created email
    await fetch(`${baseUrl}/api/customers/onboard`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-cust',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Priya Sharma', phone: '+91 98765 43210' }),
    });
    assert.equal(sentEmails.filter((m) => /Welcome/i.test(m.subject)).length, 1);

    // Login OTP: unauthenticated blocked -> 401; authenticated sends OTP; wrong rejected -> 400; valid -> 200
    const unauthLoginOtp = await fetch(`${baseUrl}/api/auth/login-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Priya' }),
    });
    assert.equal(unauthLoginOtp.status, 401);

    const sendLoginOtpRes = await fetch(`${baseUrl}/api/auth/login-otp/send`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-cust',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Priya Sharma' }),
    });
    assert.equal(sendLoginOtpRes.status, 200);
    const loginOtpMail = sentEmails.find(
      (m) => m.to === 'priya@example.com' && /Sign-In/i.test(m.subject)
    );
    assert.ok(loginOtpMail);
    const loginCode = loginOtpMail.text.match(/\b(\d{6})\b/)[1];

    const badLoginVerify = await fetch(`${baseUrl}/api/auth/login-otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'priya@example.com', otp: '000000' }),
    });
    assert.equal(badLoginVerify.status, 400);

    const okLoginVerify = await fetch(`${baseUrl}/api/auth/login-otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'priya@example.com', otp: loginCode }),
    });
    assert.equal(okLoginVerify.status, 200);
    assert.equal(fakeDb.store.login_otps?.has('priya@example.com'), false);
  } finally {
    await close();
  }
});
