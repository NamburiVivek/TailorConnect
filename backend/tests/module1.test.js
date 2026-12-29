import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import {
  createVerifyFirebaseToken,
  extractBearerToken,
  resolveRoleFromClaims,
} from '../src/middleware/auth.js';
import { assignInitialAdminClaim } from '../src/scripts/setAdminClaim.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('extractBearerToken parses valid and malformed Authorization headers', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('bearer token123'), 'token123');
  assert.equal(extractBearerToken('Basic xyz'), null);
  assert.equal(extractBearerToken('Bearer'), null);
  assert.equal(extractBearerToken(''), null);
});

test('resolveRoleFromClaims requires both role=admin and admin=true custom claims', () => {
  assert.equal(resolveRoleFromClaims({ role: 'admin', admin: true }), 'admin');
  assert.equal(resolveRoleFromClaims({ role: 'admin', admin: false }), 'customer');
  assert.equal(resolveRoleFromClaims({ role: 'admin' }), 'customer');
  assert.equal(resolveRoleFromClaims({ email: 'viveknamburi95@gmail.com' }), 'customer');
});

test('GET /api/health returns structured healthy response', async () => {
  const app = createApp();
  const { baseUrl, close } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.service, 'shape-backend');
    assert.equal(body.data.firebaseProjectId, env.firebase.projectId);
  } finally {
    await close();
  }
});

test('Unknown route returns 404 JSON error', async () => {
  const app = createApp();
  const { baseUrl, close } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.code, 'ROUTE_NOT_FOUND');
  } finally {
    await close();
  }
});

test('Auth and RBAC middleware enforce token verification and admin isolation', async () => {
  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'customer-token') {
      return { uid: 'cust-1', email: 'customer@example.com', email_verified: true };
    }
    if (token === 'spoofed-admin-token') {
      return { uid: 'cust-2', email: 'viveknamburi95@gmail.com', role: 'admin' }; // missing admin:true claim
    }
    if (token === 'real-admin-token') {
      return {
        uid: 'admin-1',
        email: 'viveknamburi95@gmail.com',
        email_verified: true,
        role: 'admin',
        admin: true,
      };
    }
    const err = new Error('Token expired');
    err.code = 'auth/id-token-expired';
    throw err;
  });

  const app = createApp({ verifyFirebaseToken: mockVerify });
  const { baseUrl, close } = await startTestServer(app);

  try {
    // 1. Missing token -> 401
    const noAuth = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(noAuth.status, 401);

    // 2. Invalid/expired token -> 401
    const badAuth = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer invalid-token' },
    });
    assert.equal(badAuth.status, 401);

    // 3. Valid customer token -> 200 role=customer
    const custMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer customer-token' },
    });
    const custMeJson = await custMe.json();
    assert.equal(custMe.status, 200);
    assert.equal(custMeJson.data.role, 'customer');

    // 4. Customer attempting admin route -> 403
    const custAdmin = await fetch(`${baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: 'Bearer customer-token' },
    });
    assert.equal(custAdmin.status, 403);

    // 5. Email match without full admin custom claims -> 403
    const spoofAdmin = await fetch(`${baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: 'Bearer spoofed-admin-token' },
    });
    assert.equal(spoofAdmin.status, 403);

    // 6. Real admin token -> 200
    const realAdmin = await fetch(`${baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: 'Bearer real-admin-token' },
    });
    const realAdminJson = await realAdmin.json();
    assert.equal(realAdmin.status, 200);
    assert.equal(realAdminJson.data.authorized, true);
    assert.equal(realAdminJson.data.role, 'admin');

    // 7. Validation middleware rejects invalid portal payload -> 400
    const badBody = await fetch(`${baseUrl}/api/auth/verify-session`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer customer-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ portal: 'superadmin' }),
    });
    assert.equal(badBody.status, 400);
    const badBodyJson = await badBody.json();
    assert.equal(badBodyJson.code, 'VALIDATION_ERROR');
  } finally {
    await close();
  }
});

test('assignInitialAdminClaim refuses unauthorized email addresses', async () => {
  await assert.rejects(
    () => assignInitialAdminClaim('attacker@example.com'),
    /Refusing admin claim assignment/
  );
});
