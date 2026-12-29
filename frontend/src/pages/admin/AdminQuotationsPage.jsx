import { useEffect, useMemo, useState } from 'react';
import { Check, FileText, Plus, Printer, Send, X } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  fetchAdminQuotationsApi,
  getQuotations,
  saveQuotations,
  updateAdminQuotationApi,
} from '../../services/adminService';

const QT_TABS = ['All', 'Requests', 'Sent', 'Accepted', 'Rejected', 'Expired'];

export function AdminQuotationsPage() {
  const { isFirebaseMode } = useAuth();
  const [quotations, setQuotations] = useState(() => (isFirebaseMode ? [] : getQuotations()));
  const [tab, setTab] = useState('All');
  const [activeQt, setActiveQt] = useState(null);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminQuotationsApi().then(setQuotations).catch(() => {});
  }, [isFirebaseMode]);

  const calcTotals = (qt) => {
    const subtotal = qt.items.reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
    const afterDiscount = Math.max(0, subtotal - (qt.discount || 0));
    const tax = Math.round((afterDiscount * (qt.taxRate || 0)) / 100);
    const total = afterDiscount + tax;
    const advance = Math.round((total * (qt.advancePercent || 50)) / 100);
    return { subtotal, tax, total, advance };
  };

  const filtered = useMemo(
    () => quotations.filter((q) => tab === 'All' || q.status === tab),
    [quotations, tab]
  );

  const updateQtStatus = async (id, status) => {
    if (isFirebaseMode) {
      const target = quotations.find((q) => q.id === id);
      const updated = await updateAdminQuotationApi(id, {
        items: target?.items,
        discount: target?.discount,
        taxRate: target?.taxRate,
        advancePercent: target?.advancePercent,
        status,
      });
      setQuotations(quotations.map((q) => (q.id === id ? updated : q)));
      if (activeQt?.id === id) setActiveQt(updated);
      return;
    }
    const next = quotations.map((q) => (q.id === id ? { ...q, status } : q));
    setQuotations(saveQuotations(next));
    if (activeQt?.id === id) setActiveQt({ ...activeQt, status });
  };

  const updateLineItem = (idx, field, val) => {
    if (!activeQt) return;
    const nextItems = activeQt.items.map((line, i) =>
      i === idx ? { ...line, [field]: field === 'label' ? val : Number(val) || 0 } : line
    );
    const updated = { ...activeQt, items: nextItems };
    setActiveQt(updated);
    if (isFirebaseMode) {
      setQuotations(quotations.map((q) => (q.id === updated.id ? updated : q)));
    } else {
      setQuotations(saveQuotations(quotations.map((q) => (q.id === updated.id ? updated : q))));
    }
  };

  const addLineItem = () => {
    if (!activeQt) return;
    const updated = {
      ...activeQt,
      items: [...activeQt.items, { label: 'Extra Material / Alteration', qty: 1, unitPrice: 800 }],
    };
    setActiveQt(updated);
    if (isFirebaseMode) {
      setQuotations(quotations.map((q) => (q.id === updated.id ? updated : q)));
    } else {
      setQuotations(saveQuotations(quotations.map((q) => (q.id === updated.id ? updated : q))));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Pricing &amp; Approvals</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Quotations Builder
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Review custom requests, itemise stitching &amp; fabric costs, and lock payment until accepted.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {QT_TABS.map((t) => (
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((qt) => {
          const { total, advance } = calcTotals(qt);
          return (
            <Card key={qt.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-bronze">{qt.id}</span>
                  <span className="rounded-full bg-cream-card px-2.5 py-0.5 font-semibold text-navy">
                    {qt.status}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-xl font-semibold text-navy">{qt.garment}</h2>
                <p className="mt-1 text-xs text-navy/70">
                  {qt.customerName} • {qt.fabric}
                </p>
                <p className="text-[11px] text-navy/55">Target Delivery: {qt.deliveryDate}</p>

                <div className="mt-4 rounded-xl bg-cream-light p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-navy/60">Final Quote</span>
                    <span className="font-semibold text-navy">₹{total.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="mt-1 flex justify-between text-bronze">
                    <span>Advance ({qt.advancePercent}%)</span>
                    <span className="font-semibold">₹{advance.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3">
                <Button variant="primary" size="sm" onClick={() => setActiveQt(qt)}>
                  <FileText className="h-3.5 w-3.5" /> Open Builder
                </Button>
                {qt.status === 'Requests' ? (
                  <Button variant="outline" size="sm" onClick={() => updateQtStatus(qt.id, 'Sent')}>
                    <Send className="h-3.5 w-3.5" /> Send
                  </Button>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Interactive Quotation Builder Modal */}
      {activeQt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-navy">
                  {activeQt.id} — {activeQt.garment}
                </h3>
                <p className="text-xs text-navy/65">
                  Client: {activeQt.customerName} • Status: <strong>{activeQt.status}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQt(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {activeQt.items.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <div className="col-span-6">
                    <Input
                      value={line.label}
                      onChange={(e) => updateLineItem(idx, 'label', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      step="0.5"
                      value={line.qty}
                      onChange={(e) => updateLineItem(idx, 'qty', e.target.value)}
                    />
                  </div>
                  <div className="col-span-4">
                    <Input
                      type="number"
                      value={line.unitPrice}
                      onChange={(e) => updateLineItem(idx, 'unitPrice', e.target.value)}
                    />
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addLineItem}>
                <Plus className="h-3.5 w-3.5" /> Add Charge Row
              </Button>
            </div>

            {(() => {
              const { subtotal, tax, total, advance } = calcTotals(activeQt);
              return (
                <div className="mt-5 rounded-xl border border-sand bg-white p-4 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-bronze">
                    <span>Discount</span>
                    <span>- ₹{(activeQt.discount || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST ({activeQt.taxRate}%)</span>
                    <span>₹{tax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between border-t border-sand pt-2 text-sm font-semibold text-navy">
                    <span>Final Quotation Total</span>
                    <span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-bronze font-semibold">
                    <span>Advance Required ({activeQt.advancePercent}%)</span>
                    <span>₹{advance.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-sand/70 pt-4">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" /> Print PDF
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateQtStatus(activeQt.id, 'Sent')}
                >
                  <Send className="h-3.5 w-3.5" /> Send to Customer
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => updateQtStatus(activeQt.id, 'Accepted')}
                >
                  <Check className="h-3.5 w-3.5" /> Mark Accepted
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
