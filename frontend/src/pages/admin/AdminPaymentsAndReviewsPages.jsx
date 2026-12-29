import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  EyeOff,
  Plus,
  Send,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  deleteAdminReviewApi,
  exportCsvRows,
  fetchAdminNotificationsApi,
  fetchAdminPaymentsApi,
  fetchAdminReviewsApi,
  getAdminNotifications,
  getAdminPayments,
  getAdminReviews,
  moderateAdminReviewApi,
  recordOfflinePaymentApi,
  saveAdminNotifications,
  saveAdminPayments,
  saveAdminReviews,
  sendAdminNotificationApi,
} from '../../services/adminService';

export function AdminPaymentsPage() {
  const { isFirebaseMode } = useAuth();
  const [payments, setPayments] = useState(() => (isFirebaseMode ? [] : getAdminPayments()));
  const [tab, setTab] = useState('All');
  const [recordOpen, setRecordOpen] = useState(false);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminPaymentsApi().then(setPayments).catch(() => {});
  }, [isFirebaseMode]);
  const [form, setForm] = useState({
    orderId: '',
    customerName: '',
    amount: '',
    type: 'Advance',
    method: 'Studio Cash',
  });

  const filtered = useMemo(
    () =>
      payments.filter(
        (p) =>
          tab === 'All' ||
          p.status === tab ||
          p.adminStatus === tab ||
          p.type === tab
      ),
    [payments, tab]
  );

  const receivedTotal = payments
    .filter((p) => p.status === 'Received' || p.status === 'Successful')
    .reduce((s, p) => s + p.amount, 0);
  const pendingTotal = payments
    .filter((p) => p.status === 'Pending')
    .reduce((s, p) => s + p.amount, 0);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const entry = await recordOfflinePaymentApi({
        orderId: form.orderId,
        customerName: form.customerName,
        amount: Number(form.amount) || 0,
        type: form.type,
        method: form.method,
      });
      setPayments([entry, ...payments]);
      setRecordOpen(false);
      return;
    }
    const entry = {
      id: `PAY-${Math.floor(810 + Math.random() * 180)}`,
      ...form,
      amount: Number(form.amount) || 0,
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      status: form.type === 'Refunds' ? 'Refunds' : 'Received',
    };
    setPayments(saveAdminPayments([entry, ...payments]));
    setRecordOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Studio Ledger</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Payments (Admin)
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track verified Razorpay receipts, record walk-in cash payments, and issue refunds.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportCsvRows(
                'shape-payments.csv',
                ['Payment ID', 'Order', 'Customer', 'Date', 'Type', 'Method', 'Amount', 'Status'],
                filtered.map((p) => [p.id, p.orderId, p.customerName, p.date, p.type, p.method, p.amount, p.status])
              )
            }
          >
            <Download className="h-4 w-4 text-bronze" /> Export
          </Button>
          <Button variant="primary" size="sm" onClick={() => setRecordOpen(true)}>
            <Plus className="h-4 w-4" /> Record Payment
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Total Records</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{payments.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Received</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-completed-text">
            ₹{receivedTotal.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Pending</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-bronze">
            ₹{pendingTotal.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Advances Logged</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">
            {payments.filter((p) => p.type === 'Advance').length}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {['All', 'Received', 'Pending', 'Advance', 'Refunds'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              tab === t ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Mobile Payment Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((p) => (
          <Card key={p.id} className="space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-navy">{p.id}</p>
                <p className="text-xs font-semibold text-navy">{p.customerName}</p>
                <p className="text-[11px] text-bronze">Order #{p.orderId} • {p.date}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                  p.status === 'Received'
                    ? 'bg-status-completed text-status-completed-text'
                    : p.status === 'Pending'
                      ? 'bg-status-stitching text-status-stitching-text'
                      : 'bg-status-cutting text-status-cutting-text'
                }`}
              >
                {p.status}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-sand/60 pt-2 text-xs">
              <span className="text-navy/70">{p.method}</span>
              <span className="font-serif text-lg font-semibold text-navy">
                ₹{p.amount.toLocaleString('en-IN')}
              </span>
            </div>
          </Card>
        ))}
      </div>

      <Card padding="p-0" className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
            <tr>
              <th className="px-4 py-3">Payment ID</th>
              <th className="px-4 py-3">Customer &amp; Order</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3.5 font-mono font-semibold text-navy">{p.id}</td>
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-navy">{p.customerName}</p>
                  <p className="text-[11px] text-bronze">Order #{p.orderId}</p>
                </td>
                <td className="px-4 py-3.5 text-navy/75">{p.date}</td>
                <td className="px-4 py-3.5 text-navy/75">{p.method}</td>
                <td className="px-4 py-3.5 font-semibold text-navy">
                  ₹{p.amount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.status === 'Received'
                        ? 'bg-status-completed text-status-completed-text'
                        : p.status === 'Pending'
                          ? 'bg-status-stitching text-status-stitching-text'
                          : 'bg-status-cutting text-status-cutting-text'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {recordOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                Record Studio Payment / Refund
              </h3>
              <button
                type="button"
                onClick={() => setRecordOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="mt-4 space-y-3.5">
              <Input
                label="Order ID"
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                required
              />
              <Input
                label="Customer Name"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Amount (₹)"
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy/80">Entry Type</span>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    <option value="Advance">Advance</option>
                    <option value="Full">Full Balance</option>
                    <option value="Refunds">Refund</option>
                  </select>
                </label>
              </div>
              <Input
                label="Payment Method"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setRecordOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Record
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminReviewsPage() {
  const { isFirebaseMode } = useAuth();
  const [reviews, setReviews] = useState(() => (isFirebaseMode ? [] : getAdminReviews()));
  const [tab, setTab] = useState('All');
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminReviewsApi().then(setReviews).catch(() => {});
  }, [isFirebaseMode]);

  const filtered = reviews.filter((r) => tab === 'All' || r.status === tab);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const setStatus = async (id, status) => {
    if (isFirebaseMode) {
      const updated = await moderateAdminReviewApi(id, { status });
      setReviews(reviews.map((r) => (r.id === id ? updated : r)));
      return;
    }
    setReviews(saveAdminReviews(reviews.map((r) => (r.id === id ? { ...r, status } : r))));
  };

  const toggleFeatured = async (id) => {
    const target = reviews.find((r) => r.id === id);
    if (isFirebaseMode) {
      const updated = await moderateAdminReviewApi(id, { featured: !target?.featured });
      setReviews(reviews.map((r) => (r.id === id ? updated : r)));
      return;
    }
    setReviews(saveAdminReviews(reviews.map((r) => (r.id === id ? { ...r, featured: !r.featured } : r))));
  };

  const deleteReview = async (id) => {
    if (isFirebaseMode) {
      await deleteAdminReviewApi(id);
      setReviews(reviews.filter((r) => r.id !== id));
      return;
    }
    setReviews(saveAdminReviews(reviews.filter((r) => r.id !== id)));
  };

  const saveReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    if (isFirebaseMode) {
      const updated = await moderateAdminReviewApi(replyTarget.id, { reply: replyText.trim() });
      setReviews(reviews.map((r) => (r.id === replyTarget.id ? updated : r)));
      setReplyTarget(null);
      setReplyText('');
      return;
    }
    setReviews(
      saveAdminReviews(
        reviews.map((r) => (r.id === replyTarget.id ? { ...r, reply: replyText.trim() } : r))
      )
    );
    setReplyTarget(null);
    setReplyText('');
  };

  return (
    <div className="space-y-6">
      <div>
        <Eyebrow>Client Feedback</Eyebrow>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Reviews Moderation
        </h1>
        <p className="mt-1 text-sm text-navy/70">
          Only Published reviews appear on the public website; feature highlights on the homepage.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Total Reviews</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{reviews.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Average Rating</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-bronze">{avgRating} / 5</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Published</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-completed-text">
            {reviews.filter((r) => r.status === 'Published').length}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Pending Moderation</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">
            {reviews.filter((r) => r.status === 'Pending').length}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {['All', 'Published', 'Pending', 'Hidden'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              tab === t ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((rev) => (
          <Card key={rev.id} className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-navy">{rev.customerName}</span>
                  <span className="text-xs text-bronze">• {rev.product}</span>
                  {rev.featured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold-pale px-2.5 py-0.5 text-[10px] font-semibold text-bronze">
                      <Sparkles className="h-3 w-3" /> Featured
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 flex items-center gap-1 text-gold">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                  <span className="ml-2 text-[11px] text-navy/55">{rev.date}</span>
                </div>
              </div>

              <span className="rounded-full border border-sand bg-cream-light px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                {rev.status}
              </span>
            </div>

            <p className="text-sm text-navy/85">&ldquo;{rev.comment}&rdquo;</p>

            {rev.reply ? (
              <div className="rounded-xl border border-sand/70 bg-cream-light px-3.5 py-2 text-xs text-navy/80">
                <strong className="text-bronze">Studio Reply:</strong> {rev.reply}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 border-t border-sand/60 pt-3">
              {rev.status !== 'Published' ? (
                <Button variant="primary" size="sm" onClick={() => setStatus(rev.id, 'Published')}>
                  <Check className="h-3.5 w-3.5" /> Publish
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setStatus(rev.id, 'Hidden')}>
                  <EyeOff className="h-3.5 w-3.5" /> Hide
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => toggleFeatured(rev.id)}>
                {rev.featured ? 'Unfeature' : 'Feature on Home'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setReplyTarget(rev);
                  setReplyText(rev.reply || '');
                }}
              >
                Reply
              </Button>
              <Button variant="ghost" size="sm" onClick={() => deleteReview(rev.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {replyTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                Reply to {replyTarget.customerName}
              </h3>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveReply} className="mt-4 space-y-4">
              <textarea
                rows={4}
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your public studio response..."
                className="w-full rounded-xl border border-sand bg-white p-3 text-xs text-navy focus:border-gold focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setReplyTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Reply
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const NOTIFICATION_TEMPLATES = [
  {
    id: 'tpl-1',
    type: 'Order Status Update',
    channel: 'WhatsApp',
    title: 'Your garment has entered Stitching stage at SHAPE Studio',
    sampleRecipient: '',
  },
  {
    id: 'tpl-2',
    type: 'Appointment Reminder',
    channel: 'Email',
    title: 'Reminder: Trial Fitting tomorrow at SHAPE Atelier',
    sampleRecipient: '',
  },
  {
    id: 'tpl-3',
    type: 'Ready for Collection',
    channel: 'WhatsApp',
    title: 'Your bespoke order passed Quality Check and is ready for pickup',
    sampleRecipient: '',
  },
  {
    id: 'tpl-4',
    type: 'Review Request',
    channel: 'Email',
    title: 'How did your SHAPE bespoke garment fit? Share your review',
    sampleRecipient: '',
  },
];

export function AdminNotificationsPage() {
  const { isFirebaseMode } = useAuth();
  const [items, setItems] = useState(() => (isFirebaseMode ? [] : getAdminNotifications()));
  const [tab, setTab] = useState('All');
  const [composeOpen, setComposeOpen] = useState(false);
  const [duplicateAlert, setDuplicateAlert] = useState('');
  const [form, setForm] = useState({
    type: 'Order Status Update',
    title: '',
    recipient: '',
    channel: 'Email',
    scheduled: false,
  });

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminNotificationsApi().then(setItems).catch(() => {});
  }, [isFirebaseMode]);

  const filtered = items.filter((n) => tab === 'All' || n.status === tab);

  const handleUseTemplate = (tpl) => {
    setForm({
      type: tpl.type,
      title: tpl.title,
      recipient: tpl.sampleRecipient,
      channel: tpl.channel,
      scheduled: false,
    });
    setDuplicateAlert('');
    setComposeOpen(true);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      try {
        const created = await sendAdminNotificationApi(form);
        setItems([created, ...items]);
        setDuplicateAlert('');
        setComposeOpen(false);
        setForm({ ...form, title: '', recipient: '' });
      } catch (err) {
        setDuplicateAlert(err.message || 'Could not send notification.');
      }
      return;
    }

    const isDuplicate = items.some(
      (n) =>
        n.recipient.toLowerCase() === form.recipient.trim().toLowerCase() &&
        n.title.toLowerCase() === form.title.trim().toLowerCase() &&
        n.channel === form.channel
    );
    if (isDuplicate) {
      setDuplicateAlert('Duplicate guard: An identical notification was already sent to this recipient.');
      return;
    }

    const created = {
      id: `NTF-${Date.now()}`,
      type: form.type,
      title: form.title,
      recipient: form.recipient,
      channel: form.channel,
      date: form.scheduled ? 'Scheduled • Tomorrow 09:00 AM' : 'Just now',
      status: form.scheduled ? 'Scheduled' : 'Delivered',
    };
    setItems(saveAdminNotifications([created, ...items]));
    setDuplicateAlert('');
    setComposeOpen(false);
    setForm({ ...form, title: '', recipient: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Client Messaging</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Notifications Center
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Send or schedule Email, WhatsApp, and In-app alerts for orders, fittings, and pickups.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={() => setComposeOpen(true)}>
          <Send className="h-4 w-4" /> Send Notification
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {['All', 'Delivered', 'Scheduled', 'Templates'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              tab === t ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Templates' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {NOTIFICATION_TEMPLATES.map((tpl) => (
            <Card key={tpl.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full bg-cream-card px-2.5 py-0.5 font-semibold text-bronze">
                    {tpl.channel}
                  </span>
                  <span className="text-navy/60">{tpl.type}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy">{tpl.title}</p>
                <p className="mt-1 text-xs text-navy/60">Sample: {tpl.sampleRecipient}</p>
              </div>
              <div className="flex justify-end border-t border-sand/60 pt-3">
                <Button variant="outline" size="sm" onClick={() => handleUseTemplate(tpl)}>
                  Use Template
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <Card key={n.id} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-cream-card px-2.5 py-0.5 font-semibold text-bronze">
                    {n.channel}
                  </span>
                  <span className="text-navy/60">{n.type}</span>
                </div>
                <p className="mt-1.5 font-semibold text-navy">{n.title}</p>
                <p className="text-xs text-navy/65">
                  To: {n.recipient} • {n.date}
                </p>
              </div>
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                  n.status === 'Delivered'
                    ? 'bg-status-completed text-status-completed-text'
                    : 'bg-status-cutting text-status-cutting-text'
                }`}
              >
                {n.status}
              </span>
            </Card>
          ))}
        </div>
      )}

      {composeOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Compose Notification</h3>
              <button
                type="button"
                onClick={() => {
                  setComposeOpen(false);
                  setDuplicateAlert('');
                }}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {duplicateAlert ? (
              <p className="mt-3 rounded-xl bg-status-cancelled px-3 py-2 text-xs font-medium text-status-cancelled-text">
                {duplicateAlert}
              </p>
            ) : null}
            <form onSubmit={handleSend} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy/80">Type</span>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    <option>Order Status Update</option>
                    <option>Appointment Reminder</option>
                    <option>Ready for Collection</option>
                    <option>Review Request</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy/80">Channel</span>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    <option>Email</option>
                    <option>WhatsApp</option>
                    <option>In-app</option>
                  </select>
                </label>
              </div>
              <Input
                label="Recipient"
                placeholder="Customer Name or Order ID"
                value={form.recipient}
                onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                required
              />
              <Input
                label="Message / Title"
                placeholder="Your bespoke suit is ready for trial fitting!"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <label className="flex items-center gap-2 text-xs text-navy">
                <input
                  type="checkbox"
                  checked={form.scheduled}
                  onChange={(e) => setForm({ ...form, scheduled: e.target.checked })}
                  className="h-4 w-4 accent-navy"
                />
                Schedule for tomorrow morning instead of sending immediately
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setComposeOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {form.scheduled ? 'Schedule' : 'Send Now'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
