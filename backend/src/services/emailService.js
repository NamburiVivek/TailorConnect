import { Resend } from 'resend';
import { env, hasResendCredentials } from '../config/env.js';

let resendInstance = null;
let lastApiKey = '';

function getResendClient() {
  if (!hasResendCredentials()) return null;
  if (!resendInstance || lastApiKey !== env.resend.apiKey) {
    resendInstance = new Resend(env.resend.apiKey);
    lastApiKey = env.resend.apiKey;
  }
  return resendInstance;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const STAGE_LABELS = {
  pending: 'Pending Review',
  cutting: 'Fabric Cutting',
  stitching: 'In Stitching',
  finishing: 'Finishing & Pressing',
  quality_check: 'Quality Check',
  completed: 'Ready for Collection / Delivery',
  cancelled: 'Cancelled',
};

export function formatStageLabel(stageKey = '') {
  return STAGE_LABELS[stageKey] || String(stageKey || 'Updated');
}

/**
 * Sends a transactional email via Resend when RESEND_API_KEY and a valid sender email
 * are configured. Never throws on missing config; returns { sent: boolean, skippedReason?, id? }.
 */
export async function sendTransactionalEmail({ to, subject, html, text }, clientOverride = null) {
  const client = clientOverride || getResendClient();
  if (!client) {
    return { sent: false, skippedReason: 'RESEND_UNCONFIGURED' };
  }
  const fromEmail = String(env.resend.fromEmail || '').trim();
  if (!fromEmail || !fromEmail.includes('@')) {
    console.warn('[emailService] Skipping email: RESEND_FROM_EMAIL is missing or not a valid email address.');
    return { sent: false, skippedReason: 'FROM_EMAIL_INVALID' };
  }
  if (!to || (Array.isArray(to) && to.length === 0)) {
    return { sent: false, skippedReason: 'RECIPIENT_MISSING' };
  }

  const res = await client.emails.send({
    from: fromEmail,
    to: Array.isArray(to) ? to : [to],
    subject,
    html: html || `<p>${escapeHtml(text || subject)}</p>`,
    text,
  });

  if (res?.error) {
    throw new Error(res.error.message || 'Resend email failed');
  }

  return { sent: true, id: res?.data?.id || 'sent' };
}

async function safeSend(emailSender, payload) {
  try {
    return await emailSender(payload);
  } catch (err) {
    console.warn('[emailService] Non-blocking email error:', err?.message || err);
    return { sent: false, error: err?.message || 'Email failed' };
  }
}

export async function sendRegistrationOtpEmail(
  { to, name, otp },
  emailSender = sendTransactionalEmail
) {
  if (!to) {
    return { sent: false, skippedReason: 'RECIPIENT_MISSING' };
  }
  const safeName = escapeHtml(name || 'Customer');
  const safeOtp = escapeHtml(otp);
  return emailSender({
    to,
    subject: 'Your SHAPE Account Verification OTP',
    text: `Hello ${name || 'Customer'}, your SHAPE verification OTP is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family:Georgia,serif;color:#00131E;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E6DEC8;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#00131E;">Verify Your Email Address</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#334155;">
          Hello ${safeName}, enter this 6-digit verification code to complete your SHAPE Custom Tailoring registration:
        </p>
        <div style="margin:20px 0;padding:14px 20px;background:#FAF6EE;border:1px solid #D9B775;border-radius:10px;text-align:center;font-family:monospace;font-size:28px;font-weight:bold;letter-spacing:8px;color:#00131E;">
          ${safeOtp}
        </div>
        <p style="font-family:Arial,sans-serif;font-size:12px;color:#64748B;">
          This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}

export async function sendLoginOtpEmail(
  { to, name, otp },
  emailSender = sendTransactionalEmail
) {
  if (!to) {
    return { sent: false, skippedReason: 'RECIPIENT_MISSING' };
  }
  const safeName = escapeHtml(name || 'Customer');
  const safeOtp = escapeHtml(otp);
  return emailSender({
    to,
    subject: 'Your SHAPE Sign-In Verification OTP',
    text: `Hello ${name || 'Customer'}, your SHAPE sign-in verification OTP is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family:Georgia,serif;color:#00131E;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E6DEC8;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#00131E;">Sign-In Verification Code</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#334155;">
          Hello ${safeName}, enter this 6-digit verification code to finish signing in to your SHAPE account:
        </p>
        <div style="margin:20px 0;padding:14px 20px;background:#FAF6EE;border:1px solid #D9B775;border-radius:10px;text-align:center;font-family:monospace;font-size:28px;font-weight:bold;letter-spacing:8px;color:#00131E;">
          ${safeOtp}
        </div>
        <p style="font-family:Arial,sans-serif;font-size:12px;color:#64748B;">
          This code expires in 10 minutes. If you did not attempt to sign in, please reset your password immediately.
        </p>
      </div>
    `,
  });
}

export async function sendAccountCreatedEmail(
  { to, name },
  emailSender = sendTransactionalEmail
) {
  if (!to) return { sent: false, skippedReason: 'RECIPIENT_MISSING' };
  const safeName = escapeHtml(name || 'Customer');
  return safeSend(emailSender, {
    to,
    subject: 'Welcome to SHAPE Atelier — Your Account Is Ready',
    text: `Hello ${name || 'Customer'}, welcome to SHAPE Custom Tailoring Studio! Your customer account is ready. Log in to save your measurements, place custom orders, and book studio appointments.`,
    html: `
      <div style="font-family:Georgia,serif;color:#00131E;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E6DEC8;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#00131E;">Welcome to SHAPE Atelier, ${safeName}</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#334155;">
          Your bespoke customer account has been created successfully.
        </p>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#334155;">
          You can now record your measurements, submit custom garment orders, book fitting appointments, and track stitching progress from your portal.
        </p>
        <p style="font-family:Arial,sans-serif;font-size:12px;color:#785B3C;margin-top:20px;">
          SHAPE — Made to Measure
        </p>
      </div>
    `,
  });
}

export async function sendOrderPlacedEmails(
  { order, adminEmail },
  emailSender = sendTransactionalEmail
) {
  const results = { customer: null, admin: null };
  const orderId = escapeHtml(order.id);
  const garment = escapeHtml(order.garmentName || order.garment || 'Custom Garment');
  const fabric = escapeHtml(order.fabric || 'Selected Fabric');
  const priceText = `₹${Number(order.price || order.estimatedPrice || 0).toLocaleString('en-IN')}`;
  const customerName = escapeHtml(order.customerName || 'Customer');

  if (order.customerEmail) {
    results.customer = await safeSend(emailSender, {
      to: order.customerEmail,
      subject: `SHAPE Order #${order.id} Received — Pending Tailor Confirmation`,
      text: `Hello ${order.customerName || 'Customer'}, we received your order #${order.id} (${order.garmentName}, ${order.fabric}, est. ${priceText}). Our tailor is reviewing your order and will confirm the final price before payment opens.`,
      html: `
        <div style="font-family:Georgia,serif;color:#00131E;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E6DEC8;border-radius:12px;">
          <h2 style="margin:0 0 12px;">Order #${orderId} Submitted</h2>
          <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#334155;">
            Hello ${customerName}, thank you for placing your bespoke order with SHAPE.
          </p>
          <ul style="font-family:Arial,sans-serif;font-size:13px;line-height:1.7;color:#1E293B;">
            <li><strong>Garment:</strong> ${garment}</li>
            <li><strong>Fabric:</strong> ${fabric}</li>
            <li><strong>Estimated Total:</strong> ${priceText}</li>
            <li><strong>Status:</strong> Pending Tailor Confirmation</li>
          </ul>
          <p style="font-family:Arial,sans-serif;font-size:13px;line-height:1.6;color:#334155;">
            Once our master tailor confirms your order and final price, payment will unlock in your Customer Portal.
          </p>
        </div>
      `,
    });
  }

  const targetAdmin = String(adminEmail || env.initialAdminEmail || '').trim();
  if (targetAdmin) {
    results.admin = await safeSend(emailSender, {
      to: targetAdmin,
      subject: `New SHAPE Order #${order.id} — ${order.garmentName || 'Custom Order'}`,
      text: `New custom order #${order.id} placed by ${order.customerName || 'Customer'} (${order.customerEmail || 'no email'}). Garment: ${order.garmentName}, Fabric: ${order.fabric}, Estimated: ${priceText}. Open Admin Orders to review and confirm.`,
      html: `
        <div style="font-family:Georgia,serif;color:#00131E;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E6DEC8;border-radius:12px;">
          <h2 style="margin:0 0 12px;">New Order Placed: #${orderId}</h2>
          <ul style="font-family:Arial,sans-serif;font-size:13px;line-height:1.7;color:#1E293B;">
            <li><strong>Customer:</strong> ${customerName} (${escapeHtml(order.customerEmail || 'N/A')})</li>
            <li><strong>Garment:</strong> ${garment}</li>
            <li><strong>Fabric:</strong> ${fabric}</li>
            <li><strong>Estimated Price:</strong> ${priceText}</li>
            <li><strong>Target Delivery:</strong> ${escapeHtml(order.displayDue || order.dueDate || 'Within 14 Days')}</li>
          </ul>
          <p style="font-family:Arial,sans-serif;font-size:13px;color:#334155;">
            Review the requirements in <strong>Admin → Orders</strong> and confirm the final price to notify the customer for payment.
          </p>
        </div>
      `,
    });
  }

  return results;
}

export async function sendOrderStatusUpdateEmail(
  { order, statusTitle, note },
  emailSender = sendTransactionalEmail
) {
  if (!order?.customerEmail) return { sent: false, skippedReason: 'RECIPIENT_MISSING' };
  const orderId = escapeHtml(order.id);
  const garment = escapeHtml(order.garmentName || order.garment || 'Custom Garment');
  const title = escapeHtml(statusTitle || formatStageLabel(order.adminStatus || order.status));
  const detailNote = escapeHtml(note || '');
  const totalText = `₹${Number(order.price || 0).toLocaleString('en-IN')}`;
  const balanceText = `₹${Math.max(0, Number(order.balanceDue ?? (order.price - order.paidAmount)) || 0).toLocaleString('en-IN')}`;

  return safeSend(emailSender, {
    to: order.customerEmail,
    subject: `SHAPE Order #${order.id} Update — ${statusTitle || formatStageLabel(order.adminStatus || order.status)}`,
    text: `Hello ${order.customerName || 'Customer'}, your order #${order.id} (${order.garmentName}) status has been updated to: ${statusTitle}. ${note || ''} Total: ${totalText}, Balance due: ${balanceText}.`,
    html: `
      <div style="font-family:Georgia,serif;color:#00131E;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E6DEC8;border-radius:12px;">
        <h2 style="margin:0 0 12px;">Order #${orderId} Update: ${title}</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#334155;">
          Hello ${escapeHtml(order.customerName || 'Customer')}, there is a new update on your order for <strong>${garment}</strong>.
        </p>
        <ul style="font-family:Arial,sans-serif;font-size:13px;line-height:1.7;color:#1E293B;">
          <li><strong>Status:</strong> ${title}</li>
          <li><strong>Order Total:</strong> ${totalText}</li>
          <li><strong>Balance Due:</strong> ${balanceText}</li>
        </ul>
        ${detailNote ? `<p style="font-family:Arial,sans-serif;font-size:13px;color:#334155;">${detailNote}</p>` : ''}
        <p style="font-family:Arial,sans-serif;font-size:12px;color:#785B3C;margin-top:20px;">
          Check your SHAPE Customer Portal for live order tracking and payments.
        </p>
      </div>
    `,
  });
}
