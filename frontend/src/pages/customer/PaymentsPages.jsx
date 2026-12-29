import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  FileText,
  History,
  Lock,
  Mail,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Button, Card, Eyebrow, Input, OrderTracker } from '../../components/ui';
import { BRAND, isOrderPayable } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  addSavedMethodApi,
  createPaymentOrderApi,
  deleteSavedMethodApi,
  downloadInvoicePdfApi,
  fetchCustomerOrderById,
  fetchCustomerOrders,
  fetchPaymentsApi,
  fetchSavedMethodsApi,
  getCustomerOrders,
  getSavedPaymentMethods,
  getTransactions,
  markPaymentFailedApi,
  recordCustomerPayment,
  savePaymentMethods,
  setDefaultMethodApi,
  validateCouponApi,
  verifyPaymentApi,
} from '../../services/customerService';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';

function txnBadgeClass(status) {
  if (status === 'Successful') return 'bg-status-completed text-status-completed-text border-[#9FD0B0]';
  if (status === 'Pending') return 'bg-status-stitching text-status-stitching-text border-[#F3C878]';
  if (status === 'Refunded') return 'bg-status-cutting text-status-cutting-text border-[#A9C9E2]';
  return 'bg-status-cancelled text-status-cancelled-text border-[#E6B3B3]';
}

export function CustomerPaymentsPage() {
  const { isFirebaseMode } = useAuth();
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getCustomerOrders()));
  const [transactions, setTransactions] = useState(() => (isFirebaseMode ? [] : getTransactions()));
  const navigate = useNavigate();

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchCustomerOrders().then(setOrders).catch(() => {});
    fetchPaymentsApi().then(setTransactions).catch(() => {});
  }, [isFirebaseMode]);

  const totalPaid = transactions
    .filter((t) => t.status === 'Successful')
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingOrders = orders.filter((o) => isOrderPayable(o));
  const awaitingAdminOrders = orders.filter(
    (o) =>
      o.price - o.paidAmount > 0 &&
      ['Pending Review', 'Under Discussion', 'Awaiting Customer Approval'].includes(
        o.negotiationStatus
      )
  );
  const outstandingBalance = pendingOrders.reduce(
    (sum, o) => sum + Math.max(0, o.price - o.paidAmount),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Payments Overview
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track balances, settle orders securely via Razorpay, and download tax invoices.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/account/payments/history">
            <Button variant="outline" size="sm">
              <History className="h-4 w-4 text-bronze" /> Payment History
            </Button>
          </Link>
          <Link to="/account/payments/methods">
            <Button variant="outline" size="sm">
              <CreditCard className="h-4 w-4 text-bronze" /> Saved Methods
            </Button>
          </Link>
          {pendingOrders.length > 0 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/account/payments/checkout')}
            >
              Make Payment <ArrowRight className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <span className="text-xs font-medium text-navy/60">Total Paid</span>
          <p className="mt-2 font-serif text-3xl font-semibold text-navy">
            ₹{totalPaid.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card>
          <span className="text-xs font-medium text-navy/60">Outstanding Balance</span>
          <p className="mt-2 font-serif text-3xl font-semibold text-bronze">
            ₹{outstandingBalance.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card>
          <span className="text-xs font-medium text-navy/60">Pending Items</span>
          <p className="mt-2 font-serif text-3xl font-semibold text-navy">
            {pendingOrders.length}
          </p>
        </Card>
        <Card>
          <span className="text-xs font-medium text-navy/60">Total Orders</span>
          <p className="mt-2 font-serif text-3xl font-semibold text-navy">{orders.length}</p>
        </Card>
      </div>

      {/* Pending Balances + Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-navy">Pending Payments</h2>
          {pendingOrders.length === 0 ? (
            <div className="mt-4 space-y-2 text-xs text-navy/65">
              <p>
                {awaitingAdminOrders.length > 0
                  ? `${awaitingAdminOrders.length} order(s) are currently awaiting tailor confirmation. Once confirmed by the studio, you can pay here.`
                  : 'All confirmed orders are currently settled.'}
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-sand/60">
              {pendingOrders.map((order) => {
                const due = order.price - order.paidAmount;
                return (
                  <div key={order.id} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <p className="text-sm font-semibold text-navy">
                        #{order.id} — {order.garmentName}
                      </p>
                      <p className="text-xs text-navy/60">
                        Paid ₹{order.paidAmount.toLocaleString('en-IN')} of ₹
                        {order.price.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-bronze">
                        ₹{due.toLocaleString('en-IN')} due
                      </p>
                      <Button
                        variant="gold"
                        size="sm"
                        className="mt-1.5"
                        onClick={() => navigate(`/account/payments/checkout?order=${order.id}`)}
                      >
                        Pay Now
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between border-b border-sand/60 pb-3">
            <h2 className="font-serif text-2xl font-semibold text-navy">Recent Transactions</h2>
            <Link
              to="/account/payments/history"
              className="text-xs font-semibold text-bronze hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="mt-4 divide-y divide-sand/60">
            {transactions.slice(0, 4).map((txn) => (
              <div key={txn.id} className="flex items-center justify-between gap-3 py-3.5 text-xs">
                <div>
                  <p className="font-semibold text-navy">{txn.description}</p>
                  <p className="text-navy/60">
                    {txn.date} • {txn.method}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-navy">₹{txn.amount.toLocaleString('en-IN')}</p>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${txnBadgeClass(
                      txn.status
                    )}`}
                  >
                    {txn.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function CustomerCheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isFirebaseMode } = useAuth();

  const [allOrders, setAllOrders] = useState(() => (isFirebaseMode ? [] : getCustomerOrders()));
  const [loadingOrders, setLoadingOrders] = useState(isFirebaseMode);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchCustomerOrders()
      .then(setAllOrders)
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [isFirebaseMode]);

  const payableOrders = useMemo(
    () => allOrders.filter((o) => isOrderPayable(o)),
    [allOrders]
  );

  const preselectedOrderId = searchParams.get('order');
  const [selectedOrderId, setSelectedOrderId] = useState('');

  useEffect(() => {
    if (preselectedOrderId && payableOrders.some((o) => o.id === preselectedOrderId)) {
      setSelectedOrderId(preselectedOrderId);
    } else if (!selectedOrderId && payableOrders[0]?.id) {
      setSelectedOrderId(payableOrders[0].id);
    }
  }, [preselectedOrderId, payableOrders, selectedOrderId]);

  const selectedOrder =
    payableOrders.find((o) => o.id === selectedOrderId) || payableOrders[0] || null;
  const outstanding = selectedOrder
    ? Math.max(0, selectedOrder.price - selectedOrder.paidAmount)
    : 0;

  const [amountMode, setAmountMode] = useState('full'); // 'full' | 'advance' | 'custom'
  const [customAmount, setCustomAmount] = useState(String(outstanding || ''));
  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [paymentCategory, setPaymentCategory] = useState('UPI');
  const [paymentDetail, setPaymentDetail] = useState('Google Pay (UPI)');
  const [step, setStep] = useState(1);
  const [processingPay, setProcessingPay] = useState(false);
  const [payError, setPayError] = useState('');

  if (loadingOrders) {
    return (
      <Card className="py-12 text-center text-xs font-semibold text-bronze">
        Loading approved order balances...
      </Card>
    );
  }

  if (!selectedOrder) {
    return (
      <Card className="py-12 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-navy">
          No Outstanding Balances
        </h1>
        <p className="mt-1 text-xs text-navy/65">
          All your studio orders are currently settled.
        </p>
        <Link to="/account/payments" className="mt-4 inline-block">
          <Button variant="primary" size="sm">Back to Payments</Button>
        </Link>
      </Card>
    );
  }

  const basePayable =
    amountMode === 'full'
      ? outstanding
      : amountMode === 'advance'
        ? Math.ceil(outstanding * 0.5)
        : Math.min(outstanding, Math.max(1, Number(customAmount) || 0));

  const finalPayable = Math.max(1, basePayable - discount);

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    if (isFirebaseMode) {
      try {
        const res = await validateCouponApi(code, basePayable);
        setDiscount(res.discount || 0);
        setCouponFeedback({ type: 'valid', text: res.message });
      } catch (err) {
        setDiscount(0);
        setCouponFeedback({ type: 'invalid', text: err.message || 'Invalid coupon code.' });
      }
      return;
    }

    setDiscount(0);
    setCouponFeedback({ type: 'invalid', text: 'Coupon validation requires active backend connection.' });
  };

  const handleConfirmPayment = async () => {
    setPayError('');
    if (!isFirebaseMode) {
      const { txn } = recordCustomerPayment({
        orderId: selectedOrder.id,
        amount: finalPayable,
        discount,
        method: `${paymentCategory} (${paymentDetail})`,
        description: `${amountMode === 'full' ? 'Balance Payment' : 'Partial Payment'} — ${
          selectedOrder.garmentName
        }`,
      });
      navigate('/account/payments/confirmation', {
        state: { txn, orderId: selectedOrder.id },
      });
      return;
    }

    setProcessingPay(true);
    let createdOrderInfo = null;
    try {
      createdOrderInfo = await createPaymentOrderApi({
        orderId: selectedOrder.id,
        amountMode,
        ...(amountMode === 'custom' ? { customAmount: Number(customAmount) || 1 } : {}),
        couponCode: couponFeedback?.type === 'valid' ? couponCode.trim().toUpperCase() : '',
        methodCategory: paymentCategory,
        methodDetail: paymentDetail,
      });

      const checkoutResult = await openRazorpayCheckout({
        keyId: createdOrderInfo.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        orderId: createdOrderInfo.razorpayOrderId,
        amountPaise: createdOrderInfo.amountPaise,
        currency: createdOrderInfo.currency,
        customerName: user?.name,
        customerEmail: user?.email,
        customerPhone: user?.phone,
        description: `Order #${selectedOrder.id} — ${selectedOrder.garmentName}`,
      });

      if (checkoutResult.status === 'dismissed') {
        const failed = await markPaymentFailedApi(
          createdOrderInfo.paymentRecordId,
          'Payment modal closed before completion'
        );
        navigate('/account/payments/confirmation', {
          state: {
            orderId: selectedOrder.id,
            statusOverride: 'Cancelled',
            txn: failed,
          },
        });
        return;
      }

      const verified = await verifyPaymentApi({
        paymentRecordId: createdOrderInfo.paymentRecordId,
        razorpay_order_id: checkoutResult.response.razorpay_order_id,
        razorpay_payment_id: checkoutResult.response.razorpay_payment_id,
        razorpay_signature: checkoutResult.response.razorpay_signature,
      });

      navigate('/account/payments/confirmation', {
        state: { txn: verified.payment, orderId: selectedOrder.id },
      });
    } catch (err) {
      if (createdOrderInfo?.paymentRecordId) {
        const failed = await markPaymentFailedApi(
          createdOrderInfo.paymentRecordId,
          err.message || 'Gateway failure'
        ).catch(() => null);
        if (failed) {
          navigate('/account/payments/confirmation', {
            state: {
              orderId: selectedOrder.id,
              statusOverride: 'Failed',
              txn: failed,
            },
          });
          return;
        }
      }
      setPayError(err.message || 'Could not start Razorpay payment.');
    } finally {
      setProcessingPay(false);
    }
  };

  const METHOD_OPTIONS = {
    UPI: ['Google Pay (UPI)', 'PhonePe UPI', 'Paytm UPI', 'BHIM UPI'],
    Card: ['Credit / Debit Card via Razorpay Checkout'],
    'Net Banking': ['HDFC Bank', 'ICICI Bank', 'SBI NetBanking'],
    Wallets: ['Amazon Pay', 'Mobikwik'],
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/account/payments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Payments
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Make Payment
          </h1>
        </div>
      </div>

      {/* Progress */}
      <Card padding="p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2 text-center text-[11px] font-semibold sm:grid-cols-4 sm:text-xs">
          {['Select & Review', 'Payment Method', 'Pay Securely', 'Confirmation'].map(
            (label, idx) => (
              <div
                key={label}
                className={`rounded-xl py-2 ${
                  step === idx + 1
                    ? 'bg-navy text-gold-light'
                    : step > idx + 1
                      ? 'bg-status-completed text-status-completed-text'
                      : 'bg-cream-light text-navy/50'
                }`}
              >
                {idx + 1}. {label}
              </div>
            )
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Step */}
        <Card className="space-y-6 lg:col-span-7">
          {step === 1 ? (
            <>
              <div>
                <h2 className="font-serif text-2xl font-semibold text-navy">
                  1. Select Approved Order Balance
                </h2>
                <div className="mt-3 space-y-2.5">
                  {payableOrders.map((order) => {
                    const due = order.price - order.paidAmount;
                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setCustomAmount(String(due));
                          setDiscount(0);
                          setCouponFeedback(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                          selectedOrder.id === order.id
                            ? 'border-gold bg-gold-pale/60 ring-2 ring-gold/30'
                            : 'border-sand bg-cream-light/50 hover:border-bronze'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold text-navy">
                            Order #{order.id} — {order.garmentName}
                          </p>
                          <p className="text-xs text-navy/60">
                            Total ₹{order.price.toLocaleString('en-IN')} • Paid ₹
                            {order.paidAmount.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <span className="font-semibold text-bronze">
                          ₹{due.toLocaleString('en-IN')} due
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-navy/70">
                  Amount to Pay (Max ₹{outstanding.toLocaleString('en-IN')})
                </h3>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                  {[
                    ['full', 'Pay Full', `₹${outstanding.toLocaleString('en-IN')}`],
                    ['advance', 'Pay 50%', `₹${Math.ceil(outstanding * 0.5).toLocaleString('en-IN')}`],
                    ['custom', 'Custom Amount', 'Up to balance'],
                  ].map(([mode, label, sub]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setAmountMode(mode)}
                      className={`rounded-xl border p-3 text-left transition ${
                        amountMode === mode
                          ? 'border-navy bg-navy text-gold-light'
                          : 'border-sand bg-white text-navy'
                      }`}
                    >
                      <span className="block text-xs font-semibold">{label}</span>
                      <span className="text-[11px] opacity-80">{sub}</span>
                    </button>
                  ))}
                </div>

                {amountMode === 'custom' ? (
                  <div className="mt-3">
                    <Input
                      type="number"
                      min={1}
                      max={outstanding}
                      label={`Enter Custom Amount (₹1 – ₹${outstanding.toLocaleString('en-IN')})`}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                    />
                  </div>
                ) : null}
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-navy/80">Coupon Code (Optional)</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter promotional code"
                    className="flex-1 rounded-xl border border-sand bg-cream-light/60 px-3.5 py-2 text-xs text-navy focus:border-gold focus:bg-white focus:outline-none"
                  />
                  <Button variant="outline" size="sm" onClick={handleApplyCoupon}>
                    Apply
                  </Button>
                </div>
                {couponFeedback ? (
                  <p
                    className={`mt-1.5 text-xs font-medium ${
                      couponFeedback.type === 'valid'
                        ? 'text-status-completed-text'
                        : 'text-status-cancelled-text'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                ) : null}
              </div>

              <div className="flex justify-end border-t border-sand/60 pt-4">
                <Button variant="primary" onClick={() => setStep(2)}>
                  Choose Payment Method <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          ) : null}

          {step >= 2 ? (
            <>
              <div>
                <h2 className="font-serif text-2xl font-semibold text-navy">
                  2. Select Payment Method
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    ['UPI', Smartphone],
                    ['Card', CreditCard],
                    ['Net Banking', ShieldCheck],
                    ['Wallets', Wallet],
                  ].map(([cat, Icon]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setPaymentCategory(cat);
                        setPaymentDetail(METHOD_OPTIONS[cat][0]);
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                        paymentCategory === cat
                          ? 'border-navy bg-navy text-gold-light'
                          : 'border-sand bg-white text-navy'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{cat}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  {METHOD_OPTIONS[paymentCategory].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPaymentDetail(opt)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold ${
                        paymentDetail === opt
                          ? 'border-gold bg-gold-pale/60 text-navy'
                          : 'border-sand bg-cream-light/50 text-navy/75'
                      }`}
                    >
                      <span>{opt}</span>
                      {paymentDetail === opt ? <Check className="h-4 w-4 text-bronze" /> : null}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-sand bg-cream-light/70 p-3.5 text-xs text-navy/75">
                <p className="flex items-center gap-1.5 font-semibold text-navy">
                  <Lock className="h-3.5 w-3.5 text-bronze" />
                  Razorpay Tokenised Security
                </p>
                <p className="mt-1">
                  Card numbers and CVVs are never stored by SHAPE. Payment confirmation is verified
                  by backend webhook/signature before marking an order paid.
                </p>
              </div>

              {payError ? (
                <div className="rounded-xl border border-[#E6B3B3] bg-status-cancelled p-3 text-xs font-medium text-status-cancelled-text">
                  {payError}
                </div>
              ) : null}

              <div className="flex flex-col-reverse gap-2 border-t border-sand/60 pt-4 sm:flex-row sm:justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <div className="flex flex-wrap gap-2">
                  {!isFirebaseMode ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate('/account/payments/confirmation', {
                          state: {
                            orderId: selectedOrder.id,
                            statusOverride: 'Failed',
                            txn: {
                              id: 'TXN-SIM-FAIL',
                              invoiceId: 'INV-PENDING',
                              orderId: selectedOrder.id,
                              amount: finalPayable,
                              method: `${paymentCategory} (${paymentDetail})`,
                              date: 'Today',
                              time: 'Just now',
                              status: 'Failed',
                            },
                          },
                        })
                      }
                    >
                      Simulate Failure
                    </Button>
                  ) : null}
                  <Button variant="gold" onClick={handleConfirmPayment} disabled={processingPay}>
                    {processingPay
                      ? 'Opening Razorpay...'
                      : `Proceed to Pay ₹${finalPayable.toLocaleString('en-IN')}`}
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </Card>

        {/* Live Payment Summary */}
        <Card className="h-fit lg:col-span-5">
          <Eyebrow>Payment Summary</Eyebrow>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-navy">
            Order #{selectedOrder.id}
          </h2>
          <p className="text-xs text-navy/65">{selectedOrder.garmentName}</p>

          <dl className="mt-5 space-y-2.5 border-t border-sand/60 pt-4 text-xs">
            <div className="flex justify-between">
              <dt className="text-navy/65">Order Total</dt>
              <dd className="font-semibold text-navy">
                ₹{selectedOrder.price.toLocaleString('en-IN')}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-navy/65">Previous Payments</dt>
              <dd className="font-semibold text-success-dark">
                - ₹{selectedOrder.paidAmount.toLocaleString('en-IN')}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-navy/65">Current Payment</dt>
              <dd className="font-semibold text-navy">
                ₹{basePayable.toLocaleString('en-IN')}
              </dd>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between text-status-completed-text">
                <dt>Coupon Discount</dt>
                <dd className="font-semibold">- ₹{discount.toLocaleString('en-IN')}</dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-sand/60 pt-2.5 text-sm font-semibold text-navy">
              <dt>Payable Now</dt>
              <dd>₹{finalPayable.toLocaleString('en-IN')}</dd>
            </div>
            <div className="flex justify-between text-xs text-bronze">
              <dt>Remaining Balance After Payment</dt>
              <dd className="font-semibold">
                ₹{Math.max(0, outstanding - finalPayable - discount).toLocaleString('en-IN')}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}

export function CustomerPaymentHistoryPage() {
  const { isFirebaseMode } = useAuth();
  const [transactions, setTransactions] = useState(() => (isFirebaseMode ? [] : getTransactions()));
  const navigate = useNavigate();

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPaymentsApi().then(setTransactions).catch(() => {});
  }, [isFirebaseMode]);

  const [tab, setTab] = useState('All');
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchTab = tab === 'All' || t.status === tab;
      const matchMethod =
        methodFilter === 'All' || t.method.toLowerCase().includes(methodFilter.toLowerCase());
      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.orderId.toLowerCase().includes(q) ||
        String(t.amount).includes(q);
      return matchTab && matchMethod && matchQuery;
    });
  }, [transactions, tab, query, methodFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/account/payments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Payments Overview
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Payment History
          </h1>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Successful', 'Pending', 'Failed', 'Refunded'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setTab(status)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === status ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order ID, Txn ID or amount..."
            className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs text-navy focus:border-gold focus:outline-none"
          />
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:outline-none"
          >
            <option value="All">Method: All</option>
            <option value="UPI">UPI</option>
            <option value="Visa">Visa</option>
            <option value="RuPay">RuPay</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center text-xs text-navy/65">
          No transactions match your current filter.
        </Card>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {filtered.map((txn) => (
              <Card key={txn.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-navy">{txn.id}</span>
                    <p className="text-[11px] text-navy/60">
                      {txn.date} • {txn.time}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${txnBadgeClass(
                      txn.status
                    )}`}
                  >
                    {txn.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-navy">{txn.description}</p>
                <p className="text-[11px] text-navy/70">
                  Order #{txn.orderId} • {txn.method}
                </p>
                <div className="flex items-center justify-between border-t border-sand/60 pt-2.5">
                  <span className="font-serif text-lg font-semibold text-navy">
                    ₹{txn.amount.toLocaleString('en-IN')}
                  </span>
                  {txn.status === 'Failed' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/account/payments/checkout')}
                    >
                      <RefreshCw className="h-3 w-3" /> Retry
                    </Button>
                  ) : (
                    <Link to={`/account/payments/invoice/${txn.invoiceId}`}>
                      <Button variant="outline" size="sm">
                        <FileText className="h-3 w-3 text-bronze" /> Invoice
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table View */}
          <Card padding="p-0" className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Transaction / Order</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-cream-light/40">
                    <td className="px-4 py-3.5 text-navy/75">
                      {txn.date}
                      <br />
                      <span className="text-[11px] text-navy/50">{txn.time}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono font-semibold text-navy">{txn.id}</span>
                      <br />
                      <Link
                        to={`/account/orders/${txn.orderId}`}
                        className="text-[11px] text-bronze hover:underline"
                      >
                        Order #{txn.orderId}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-navy">{txn.description}</td>
                    <td className="px-4 py-3.5 text-navy/75">{txn.method}</td>
                    <td className="px-4 py-3.5 font-semibold text-navy">
                      ₹{txn.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${txnBadgeClass(
                          txn.status
                        )}`}
                      >
                        {txn.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {txn.status === 'Failed' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate('/account/payments/checkout')}
                        >
                          <RefreshCw className="h-3 w-3" /> Retry
                        </Button>
                      ) : (
                        <Link to={`/account/payments/invoice/${txn.invoiceId}`}>
                          <Button variant="outline" size="sm">
                            <FileText className="h-3 w-3 text-bronze" /> Invoice
                          </Button>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

export function CustomerPaymentMethodsPage() {
  const { isFirebaseMode } = useAuth();
  const [methods, setMethods] = useState(() => (isFirebaseMode ? [] : getSavedPaymentMethods()));
  const [addOpen, setAddOpen] = useState(false);
  const [category, setCategory] = useState('UPI');
  const [label, setLabel] = useState('');
  const [identifier, setIdentifier] = useState('');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchSavedMethodsApi().then(setMethods).catch(() => {});
  }, [isFirebaseMode]);

  const handleSetDefault = async (id) => {
    if (isFirebaseMode) {
      setMethods(await setDefaultMethodApi(id));
      return;
    }
    setMethods(savePaymentMethods(methods.map((m) => ({ ...m, isDefault: m.id === id }))));
  };

  const handleRemove = async (id) => {
    if (isFirebaseMode) {
      setMethods(await deleteSavedMethodApi(id));
      return;
    }
    setMethods(savePaymentMethods(methods.filter((m) => m.id !== id)));
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const next = await addSavedMethodApi({
        category,
        label: label.trim() || `${category} Method`,
        identifier: identifier.trim(),
      });
      setMethods(next);
      setLabel('');
      setIdentifier('');
      setAddOpen(false);
      return;
    }
    const masked =
      category === 'Card'
        ? `•••• •••• •••• ${identifier.replace(/\D/g, '').slice(-4) || '0000'}`
        : identifier.trim();
    const next = [
      ...methods,
      {
        id: `pm-${Date.now()}`,
        category,
        label: label.trim() || `${category} Method`,
        masked,
        isDefault: methods.length === 0,
      },
    ];
    setMethods(savePaymentMethods(next));
    setLabel('');
    setIdentifier('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/account/payments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Payments Overview
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Saved Payment Methods
          </h1>
          <p className="mt-1 text-xs text-navy/65">
            Only tokenised masked details are shown—card numbers and CVVs are never stored.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Payment Method
        </Button>
      </div>

      {methods.length === 0 ? (
        <Card className="py-12 text-center">
          <CreditCard className="mx-auto h-8 w-8 text-bronze" />
          <p className="mt-3 text-sm font-medium text-navy">
            Your saved payment methods will appear here. Add a payment method for faster checkout.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {methods.map((pm) => (
            <Card key={pm.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-cream-card px-2.5 py-0.5 text-[11px] font-semibold text-bronze">
                    {pm.category}
                  </span>
                  {pm.isDefault ? (
                    <span className="rounded-full bg-status-completed px-2.5 py-0.5 text-[11px] font-semibold text-status-completed-text">
                      Default
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm font-semibold text-navy">{pm.label}</p>
                <p className="text-xs font-mono text-navy/65">{pm.masked}</p>
              </div>

              <div className="flex items-center gap-2">
                {!pm.isDefault ? (
                  <Button variant="outline" size="sm" onClick={() => handleSetDefault(pm.id)}>
                    Set Default
                  </Button>
                ) : null}
                <button
                  type="button"
                  onClick={() => handleRemove(pm.id)}
                  title="Remove method"
                  className="rounded-lg p-2 text-navy/50 hover:bg-cream-card hover:text-status-cancelled-text"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {addOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                Add Tokenised Method
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="mt-4 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy focus:outline-none"
                >
                  <option value="UPI">UPI ID</option>
                  <option value="Card">Card (Last 4 Digits Token)</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Wallet">Wallet</option>
                </select>
              </label>
              <Input
                label="Nickname"
                placeholder="e.g., Personal UPI or HDFC Card"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
              <Input
                label={category === 'Card' ? 'Last 4 Digits Only' : 'UPI / Handle / Account Label'}
                placeholder={category === 'Card' ? '4821' : 'name@okaxis'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Method
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CustomerPaymentConfirmationPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { isFirebaseMode } = useAuth();
  const [copied, setCopied] = useState(false);
  const [resent, setResent] = useState(false);

  const txn = state?.txn || getTransactions()[0] || {
    id: '',
    invoiceId: '',
    orderId: state?.orderId || '',
    amount: 0,
    method: 'Razorpay',
    date: '',
    time: '',
    status: state?.statusOverride || 'Successful',
  };
  const paymentStatus = state?.statusOverride || txn.status || 'Successful';
  const targetOrderId = state?.orderId || txn.orderId;
  const [remoteOrder, setRemoteOrder] = useState(null);

  useEffect(() => {
    if (!isFirebaseMode || !targetOrderId) return;
    fetchCustomerOrderById(targetOrderId).then(setRemoteOrder).catch(() => {});
  }, [isFirebaseMode, targetOrderId]);

  const order = isFirebaseMode
    ? remoteOrder
    : getCustomerOrders().find((o) => o.id === targetOrderId);

  const isSuccess = paymentStatus === 'Successful';
  const isPending = paymentStatus === 'Pending';

  const handleCopy = () => {
    navigator.clipboard?.writeText(txn.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card
        className={`bg-white text-center ${
          isSuccess
            ? 'border-status-completed'
            : isPending
              ? 'border-status-stitching'
              : 'border-status-cancelled'
        }`}
      >
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            isSuccess
              ? 'bg-status-completed text-status-completed-text'
              : isPending
                ? 'bg-status-stitching text-status-stitching-text'
                : 'bg-status-cancelled text-status-cancelled-text'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="h-8 w-8" />
          ) : isPending ? (
            <Clock className="h-8 w-8" />
          ) : (
            <AlertTriangle className="h-8 w-8" />
          )}
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold text-navy">
          {isSuccess
            ? 'Payment & Order Confirmed'
            : isPending
              ? 'Payment Verification Pending'
              : `Payment ${paymentStatus}`}
        </h1>
        <p className="mt-1 text-xs text-navy/70">
          {isSuccess
            ? `Your payment has been verified and Order #${txn.orderId} is now confirmed for tailoring.`
            : isPending
              ? `Awaiting confirmation from Razorpay for Order #${txn.orderId}.`
              : `We could not verify the payment for Order #${txn.orderId}. No funds were applied.`}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-sand bg-cream-light px-4 py-1.5 text-xs font-mono font-semibold text-navy">
          <span>Transaction ID: {txn.id}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="text-bronze hover:text-navy"
            title="Copy Transaction ID"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-sand/70 bg-cream-light/60 p-4 text-left text-xs sm:grid-cols-4">
          <div>
            <dt className="text-navy/55">Amount</dt>
            <dd className="mt-0.5 font-semibold text-navy">
              ₹{txn.amount.toLocaleString('en-IN')}
            </dd>
          </div>
          <div>
            <dt className="text-navy/55">Method</dt>
            <dd className="mt-0.5 font-semibold text-navy break-words">{txn.method}</dd>
          </div>
          <div>
            <dt className="text-navy/55">Date &amp; Time</dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {txn.date} • {txn.time}
            </dd>
          </div>
          <div>
            <dt className="text-navy/55">Status</dt>
            <dd className="mt-0.5 font-semibold text-navy">{paymentStatus}</dd>
          </div>
        </dl>

        {isSuccess ? (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-navy/65">
            <Mail className="h-4 w-4 text-bronze" />
            <span>Receipt sent to your email.</span>
            <button
              type="button"
              onClick={() => setResent(true)}
              className="font-semibold text-bronze underline"
            >
              {resent ? 'Receipt Re-sent!' : 'Resend Receipt'}
            </button>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          {!isSuccess ? (
            <Button
              variant="gold"
              size="sm"
              onClick={() => navigate(`/account/payments/checkout?order=${txn.orderId}`)}
            >
              <RefreshCw className="h-4 w-4" /> Retry Payment
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/account/payments/invoice/${txn.invoiceId}`)}
            >
              <FileText className="h-4 w-4 text-bronze" /> View Invoice
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/account/orders/${txn.orderId}`)}
          >
            View Order
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/account')}>
            Return to Dashboard
          </Button>
        </div>
      </Card>

      {order ? (
        <Card>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-bronze">
            What&apos;s Next for Order #{order.id}
          </p>
          <OrderTracker
            adminStatus={order.adminStatus}
            negotiationStatus={order.negotiationStatus}
          />
        </Card>
      ) : null}
    </div>
  );
}

export function CustomerInvoicePage() {
  const { invoiceId } = useParams();
  const { user, isFirebaseMode } = useAuth();
  const [resent, setResent] = useState(false);
  const [shared, setShared] = useState(false);
  const [transactions, setTransactions] = useState(() => (isFirebaseMode ? [] : getTransactions()));

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPaymentsApi().then(setTransactions).catch(() => {});
  }, [isFirebaseMode]);

  const txn =
    transactions.find((t) => t.invoiceId === invoiceId) ||
    transactions.find((t) => `INV-${t.orderId}` === invoiceId) ||
    transactions[0] || {
      id: invoiceId,
      invoiceId,
      orderId: '',
      description: 'Bespoke Tailoring',
      amount: 0,
      method: 'Razorpay',
      date: '',
      time: '',
      status: 'Successful',
    };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: `SHAPE Invoice ${txn.invoiceId}`, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 1800);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/account/payments/history"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Payment History
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="h-3.5 w-3.5 text-bronze" />
            {shared ? 'Link Copied' : 'Share'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setResent(true)}>
            <Mail className="h-3.5 w-3.5 text-bronze" />
            {resent ? 'Sent to Email' : 'Resend Email'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </Button>
          {isFirebaseMode && txn.id ? (
            <Button
              variant="gold"
              size="sm"
              onClick={() => downloadInvoicePdfApi(txn.id).catch(() => {})}
            >
              <Download className="h-3.5 w-3.5" /> Download PDF
            </Button>
          ) : null}
        </div>
      </div>

      <Card className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-sand pb-5 sm:flex-row">
          <div>
            <BrandLogo variant="light" size="md" />
            <p className="mt-3 text-xs text-navy/70">{BRAND.address}</p>
            <p className="text-xs text-navy/70">
              {BRAND.phone} • {BRAND.supportEmail}
            </p>
          </div>
          <div className="text-xs sm:text-right">
            <p className="font-serif text-2xl font-semibold text-navy">Tax Invoice</p>
            <p className="mt-1 font-mono font-semibold text-bronze">{txn.invoiceId}</p>
            <p className="text-navy/65">Transaction: {txn.id}</p>
            <p className="text-navy/65">Order: #{txn.orderId}</p>
            <span
              className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${txnBadgeClass(
                txn.status
              )}`}
            >
              {txn.status}
            </span>
          </div>
        </div>

        <div className="grid gap-4 text-xs sm:grid-cols-2">
          <div>
            <p className="font-semibold uppercase tracking-wider text-bronze">Bill To</p>
            <p className="mt-1 font-semibold text-navy">{user?.name || 'Customer'}</p>
            <p className="text-navy/70">{user?.email || ''}</p>
          </div>
          <div className="sm:text-right">
            <p className="font-semibold uppercase tracking-wider text-bronze">Payment Method</p>
            <p className="mt-1 font-semibold text-navy">{txn.method}</p>
            <p className="text-navy/70">
              {txn.date} • {txn.time}
            </p>
          </div>
        </div>

        <table className="w-full border-t border-b border-sand text-left text-xs">
          <thead className="bg-cream-light text-navy/70">
            <tr>
              <th className="px-3 py-2.5">Item / Description</th>
              <th className="px-3 py-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            <tr>
              <td className="px-3 py-3 font-medium text-navy">{txn.description}</td>
              <td className="px-3 py-3 text-right font-semibold text-navy">
                ₹{txn.amount.toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="flex flex-col justify-between gap-4 text-xs sm:flex-row sm:items-end">
          <div className="text-navy/65">
            <p className="font-semibold text-navy">Payment Timeline</p>
            <p className="mt-1">Initiated → Verified by Studio → Invoice Generated</p>
          </div>
          <div className="text-right">
            <span className="text-navy/60">Total Paid</span>
            <p className="font-serif text-3xl font-semibold text-navy">
              ₹{txn.amount.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
