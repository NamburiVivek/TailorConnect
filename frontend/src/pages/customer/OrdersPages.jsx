import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  FileText,
  MessageSquare,
  Plus,
  Ruler,
  Scissors,
  Search,
  Send,
  Wrench,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Eyebrow, OrderTracker, StatusChip } from '../../components/ui';
import { isOrderPayable, mapAdminStatusToCustomer } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  addOrderAlterationOrMessage,
  addOrderMessageApi,
  fetchCustomerOrderById,
  fetchCustomerOrders,
  fetchCustomerQuotationsApi,
  getCustomerOrders,
  respondQuotationApi,
} from '../../services/customerService';

const ORDER_TABS = ['All Orders', 'In Progress', 'Ready for Pickup', 'Completed'];

export function CustomerOrdersPage() {
  const { isFirebaseMode } = useAuth();
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getCustomerOrders()));
  const [loading, setLoading] = useState(isFirebaseMode);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchCustomerOrders()
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isFirebaseMode]);

  const [activeTab, setActiveTab] = useState('All Orders');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = orders.filter((order) => {
      const mapped = mapAdminStatusToCustomer(order.adminStatus);
      const matchTab =
        activeTab === 'All Orders' ||
        (activeTab === 'In Progress' && order.adminStatus !== 'completed') ||
        (activeTab === 'Ready for Pickup' && order.adminStatus === 'completed') ||
        (activeTab === 'Completed' && mapped.stepIndex === 3);

      const matchQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.garmentName.toLowerCase().includes(q) ||
        order.fabric.toLowerCase().includes(q);

      return matchTab && matchQuery;
    });

    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    return list;
  }, [orders, activeTab, query, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track stitching milestones, garment details, and invoices for every custom order.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => navigate('/account/orders/new')}>
          <Plus className="h-4 w-4" /> Create Custom Order
        </Button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {ORDER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab
                  ? 'bg-navy text-gold-light shadow-sm'
                  : 'bg-cream-light text-navy/75 hover:text-navy'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bronze" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Order ID or garment..."
              className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-9 pr-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:bg-white focus:outline-none sm:w-56"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort orders"
            className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
          >
            <option value="newest">Sort: Latest First</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="price-asc">Price: Low to High</option>
          </select>
        </div>
      </div>

      {/* Order List */}
      {loading ? (
        <Card className="py-10 text-center text-xs font-semibold text-bronze">
          Loading your bespoke orders...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="text-center">
          <p className="font-serif text-xl font-semibold text-navy">No matching orders</p>
          <p className="mt-1 text-xs text-navy/65">
            Try switching tabs or exploring collections to place a bespoke order.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const customerView = mapAdminStatusToCustomer(
              order.adminStatus,
              order.negotiationStatus
            );
            const balance = Math.max(0, order.price - order.paidAmount);
            const canPay = isOrderPayable(order);
            return (
              <Card key={order.id} className="transition hover:border-gold">
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-20 w-20 shrink-0 items-end rounded-xl bg-gradient-to-br ${order.swatch} p-2.5 text-[11px] font-semibold text-gold-light`}
                    >
                      #{order.id}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-serif text-2xl font-semibold text-navy">
                          {order.garmentName}
                        </h2>
                        <StatusChip
                          status={order.adminStatus}
                          label={customerView.badgeLabel}
                          className={customerView.chipClass}
                        />
                      </div>
                      <p className="mt-1 text-xs text-navy/65">
                        Ordered: {order.date} • Due: {order.dueDate} • {order.fabric}
                      </p>
                      <div className="mt-3">
                        <OrderTracker
                          adminStatus={order.adminStatus}
                          negotiationStatus={order.negotiationStatus}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-sand/60 pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="font-serif text-2xl font-semibold text-navy">
                        ₹{order.price.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs font-medium text-bronze">
                        {balance > 0
                          ? canPay
                            ? `Payable: ₹${balance.toLocaleString('en-IN')}`
                            : 'Awaiting Tailor Confirmation'
                          : 'Fully Paid'}
                      </p>
                    </div>
                    <Link to={`/account/orders/${order.id}`}>
                      <Button variant="primary" size="sm">
                        View Details <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CustomerOrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { isFirebaseMode } = useAuth();
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getCustomerOrders()));
  const [remoteOrder, setRemoteOrder] = useState(null);
  const [linkedQuote, setLinkedQuote] = useState(null);
  const [loading, setLoading] = useState(isFirebaseMode);
  const [modalMode, setModalMode] = useState(null); // 'alteration' | 'message' | null
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (!isFirebaseMode) return;
    let active = true;
    Promise.all([fetchCustomerOrderById(orderId), fetchCustomerQuotationsApi()])
      .then(([ord, quotes]) => {
        if (!active) return;
        setRemoteOrder(ord);
        if (ord?.activeQuotationId) {
          setLinkedQuote(quotes.find((q) => q.id === ord.activeQuotationId) || null);
        } else {
          setLinkedQuote(quotes.find((q) => q.orderId === orderId) || null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseMode, orderId]);

  const order = isFirebaseMode
    ? remoteOrder
    : orders.find((o) => o.id === orderId) || orders[0];

  if (loading) {
    return (
      <Card className="py-12 text-center text-xs font-semibold text-bronze">
        Loading order details...
      </Card>
    );
  }

  if (!order) {
    return (
      <Card className="py-12 text-center">
        <p className="font-serif text-xl font-semibold text-navy">Order not found</p>
        <Link to="/account/orders" className="mt-4 inline-block">
          <Button variant="primary" size="sm">Back to My Orders</Button>
        </Link>
      </Card>
    );
  }

  const customerView = mapAdminStatusToCustomer(order.adminStatus, order.negotiationStatus);
  const balance = Math.max(0, order.price - order.paidAmount);
  const canPay = isOrderPayable(order);

  const handleQuotationDecision = async (decision) => {
    if (!linkedQuote) return;
    await respondQuotationApi(linkedQuote.id, { decision });
    const [ord, quotes] = await Promise.all([
      fetchCustomerOrderById(orderId),
      fetchCustomerQuotationsApi(),
    ]);
    setRemoteOrder(ord);
    setLinkedQuote(quotes.find((q) => q.id === linkedQuote.id) || null);
  };

  const handleSubmitModal = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    if (isFirebaseMode) {
      const updated = await addOrderMessageApi(order.id, {
        text: noteText.trim(),
        isAlteration: modalMode === 'alteration',
      });
      setRemoteOrder(updated);
      setNoteText('');
      setModalMode(null);
      return;
    }
    const updated = addOrderAlterationOrMessage(order.id, {
      text: noteText.trim(),
      isAlteration: modalMode === 'alteration',
    });
    setOrders(updated);
    setNoteText('');
    setModalMode(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-semibold text-navy">
              Order #{order.id} — {order.garmentName}
            </h1>
            <StatusChip
              status={order.adminStatus}
              label={customerView.badgeLabel}
              className={customerView.chipClass}
            />
          </div>
          <p className="mt-1 text-xs text-navy/65">
            Ordered on {order.date} • Estimated Completion: {order.dueDate}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {balance > 0 && canPay ? (
            <Button
              variant="gold"
              size="sm"
              onClick={() => navigate(`/account/payments/checkout?order=${order.id}`)}
            >
              <CreditCard className="h-4 w-4" /> Pay ₹{balance.toLocaleString('en-IN')}
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/account/payments/invoice/INV-${order.id}`)}
          >
            <FileText className="h-4 w-4 text-bronze" /> Download Invoice
          </Button>
        </div>
      </div>

      {/* Progress Card */}
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
              Tailoring Progress
            </p>
            <p className="mt-1 text-sm text-navy/75">
              Current Stage: <strong className="text-navy">{customerView.label}</strong>
            </p>
          </div>
          <OrderTracker
            adminStatus={order.adminStatus}
            negotiationStatus={order.negotiationStatus}
          />
        </div>
      </Card>

      {balance > 0 &&
      ['Pending Review', 'Under Discussion'].includes(order.negotiationStatus) ? (
        <Card className="border-sand bg-cream-light">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <Eyebrow>Awaiting Tailor Confirmation</Eyebrow>
              <h2 className="mt-1 font-serif text-xl font-semibold text-navy">
                Estimated Price: ₹{Number(order.price || 0).toLocaleString('en-IN')}
              </h2>
              <p className="mt-0.5 text-xs text-navy/70">
                Our tailor is reviewing your order details. Once the tailor confirms the order and final price, payment will unlock here and your order will be confirmed upon payment.
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {balance > 0 && order.negotiationStatus === 'Awaiting Payment' ? (
        <Card className="border-gold bg-gold-pale/40">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Eyebrow>Tailor Confirmed • Payment Required</Eyebrow>
              <h2 className="mt-1 font-serif text-xl font-semibold text-navy">
                Pay ₹{balance.toLocaleString('en-IN')} to Confirm Your Order
              </h2>
              <p className="mt-0.5 text-xs text-navy/70">
                The studio has confirmed your order &amp; final price. Complete your Razorpay payment to confirm this order for tailoring.
              </p>
            </div>
            <Button
              variant="gold"
              size="sm"
              onClick={() => navigate(`/account/payments/checkout?order=${order.id}`)}
            >
              <CreditCard className="h-4 w-4" /> Pay Now
            </Button>
          </div>
        </Card>
      ) : null}

      {linkedQuote && linkedQuote.status === 'Sent' ? (
        <Card className="border-gold bg-gold-pale/40">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Eyebrow>Quotation Ready for Review • {linkedQuote.id}</Eyebrow>
              <h2 className="mt-1 font-serif text-xl font-semibold text-navy">
                Agreed Final Price: ₹{Number(linkedQuote.finalTotal || order.price).toLocaleString('en-IN')}
              </h2>
              <p className="mt-0.5 text-xs text-navy/70">
                Review the tailor&apos;s agreed price and confirm to proceed to payment.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => handleQuotationDecision('Rejected')}>
                Request Price Revision
              </Button>
              <Button variant="gold" size="sm" onClick={() => handleQuotationDecision('Accepted')}>
                <Check className="h-4 w-4" /> Accept Quotation
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Garment & Measurements */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <div className="flex items-center gap-2 border-b border-sand/60 pb-3">
              <Scissors className="h-4 w-4 text-bronze" />
              <h2 className="font-serif text-xl font-semibold text-navy">Garment Specification</h2>
            </div>
            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-sand/60 bg-cream-light/60 p-3">
                <dt className="text-navy/55">Category</dt>
                <dd className="mt-0.5 font-semibold text-navy">{order.category}</dd>
              </div>
              <div className="rounded-xl border border-sand/60 bg-cream-light/60 p-3">
                <dt className="text-navy/55">Selected Fabric</dt>
                <dd className="mt-0.5 font-semibold text-navy">{order.fabric}</dd>
              </div>
              <div className="rounded-xl border border-sand/60 bg-cream-light/60 p-3">
                <dt className="text-navy/55">Fit &amp; Occasion</dt>
                <dd className="mt-0.5 font-semibold text-navy">
                  {order.fit} • {order.occasion}
                </dd>
              </div>
              <div className="rounded-xl border border-sand/60 bg-cream-light/60 p-3">
                <dt className="text-navy/55">Selected Design</dt>
                <dd className="mt-0.5 font-semibold text-navy">{order.designTitle}</dd>
              </div>
            </dl>
            {order.referenceImages?.length ? (
              <div className="mt-4 border-t border-sand/60 pt-3">
                <p className="mb-2 text-xs font-semibold text-navy/70">Reference Images</p>
                <div className="flex flex-wrap gap-2.5">
                  {order.referenceImages.map((img, i) => (
                    <a
                      key={`${img.url}-${i}`}
                      href={img.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block h-16 w-16 overflow-hidden rounded-xl border border-sand"
                    >
                      <img src={img.url} alt={img.name || 'Reference'} className="h-full w-full object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-sand/60 pb-3">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-bronze" />
                <h2 className="font-serif text-xl font-semibold text-navy">
                  Measurements Used ({order.measurementDate})
                </h2>
              </div>
              <Link
                to="/account/measurements"
                className="text-xs font-semibold text-bronze hover:underline"
              >
                Full Measurements →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {Object.entries(order.measurementsSnapshot).map(([key, val]) => (
                <div
                  key={key}
                  className="rounded-xl border border-sand/70 bg-cream-light/60 p-2.5 text-center text-xs"
                >
                  <span className="block capitalize text-navy/55">{key}</span>
                  <span className="mt-0.5 block font-semibold text-navy">{val}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Actions */}
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-navy">Need an adjustment?</h3>
              <p className="text-xs text-navy/65">
                Message your tailor directly or log an alteration request.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setModalMode('message')}>
                <MessageSquare className="h-3.5 w-3.5 text-bronze" /> Message Tailor
              </Button>
              <Button variant="primary" size="sm" onClick={() => setModalMode('alteration')}>
                <Wrench className="h-3.5 w-3.5" /> Request Alteration
              </Button>
            </div>
          </Card>
        </div>

        {/* Status Timeline & Messages */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <div className="flex items-center gap-2 border-b border-sand/60 pb-3">
              <Clock className="h-4 w-4 text-bronze" />
              <h2 className="font-serif text-xl font-semibold text-navy">Order Timeline</h2>
            </div>

            <div className="mt-4 space-y-4">
              {order.timeline.map((event, idx) => (
                <div key={`${event.stage}-${idx}`} className="relative flex gap-3 pb-1">
                  <div className="mt-1 flex flex-col items-center">
                    <span className="h-2.5 w-2.5 rounded-full bg-bronze ring-4 ring-gold/20" />
                    {idx < order.timeline.length - 1 ? (
                      <span className="mt-1 h-full w-px bg-sand" />
                    ) : null}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-navy">{event.stage}</p>
                    <p className="text-[11px] text-bronze">{event.time}</p>
                    <p className="mt-0.5 text-xs text-navy/70">{event.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-serif text-xl font-semibold text-navy">Tailor Notes &amp; Messages</h2>
            {order.messages.length === 0 ? (
              <p className="mt-2 text-xs text-navy/60">
                No messages yet. Use &ldquo;Message Tailor&rdquo; to share fit preferences.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {order.messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border p-3 text-xs ${
                      msg.sender === 'Customer'
                        ? 'border-gold/40 bg-gold-pale/40'
                        : 'border-sand/70 bg-cream-light'
                    }`}
                  >
                    <div className="flex justify-between font-semibold text-navy">
                      <span>{msg.sender}</span>
                      <span className="text-[10px] font-normal text-navy/55">{msg.time}</span>
                    </div>
                    <p className="mt-1 text-navy/80">{msg.text}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Alteration / Message Modal */}
      {modalMode ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                {modalMode === 'alteration' ? 'Request Alteration' : 'Message Your Tailor'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitModal} className="mt-4 space-y-4">
              <textarea
                rows={4}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={
                  modalMode === 'alteration'
                    ? 'Describe the adjustment (e.g., taper waist by 1 cm, shorten sleeve by 0.5 cm)...'
                    : 'Write a note for your master tailor...'
                }
                className="w-full rounded-xl border border-sand bg-white p-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setModalMode(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  <Send className="h-3.5 w-3.5" /> Submit
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
