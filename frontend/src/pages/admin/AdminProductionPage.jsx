import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckSquare,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';
import { Button, Card, Eyebrow, StatusChip } from '../../components/ui';
import { ADMIN_ORDER_STATUSES } from '../../constants/tailoring';
import { getAdminOrders, saveAdminOrders } from '../../services/adminService';

const STAGES = ['cutting', 'stitching', 'finishing', 'quality_check', 'completed'];

const QC_ITEMS = [
  ['measurements', 'Measurements match order profile'],
  ['stitching', 'Seam strength & stitch tension verified'],
  ['fabric', 'Fabric grain, nap & pattern alignment clean'],
  ['accessories', 'Buttons, zips, hooks & trims secured'],
  ['finishing', 'Lining, hemming & steam press complete'],
  ['customerInstructions', 'Custom design notes & monogram verified'],
];

export function AdminProductionPage() {
  const [orders, setOrders] = useState(() => getAdminOrders());
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list'
  const [qcOrder, setQcOrder] = useState(null);

  const stageOrders = useMemo(
    () =>
      STAGES.reduce((acc, st) => {
        acc[st] = orders.filter((o) => o.status === st);
        return acc;
      }, {}),
    [orders]
  );

  const moveStage = (orderId, nextStage) => {
    const next = orders.map((o) => (o.id === orderId ? { ...o, status: nextStage } : o));
    setOrders(saveAdminOrders(next));
    if (qcOrder?.id === orderId) setQcOrder({ ...qcOrder, status: nextStage });
  };

  const toggleQcItem = (orderId, key) => {
    const next = orders.map((o) => {
      if (o.id !== orderId) return o;
      const updated = {
        ...o,
        qcChecklist: { ...o.qcChecklist, [key]: !o.qcChecklist?.[key] },
      };
      if (qcOrder?.id === orderId) setQcOrder(updated);
      return updated;
    });
    setOrders(saveAdminOrders(next));
  };

  const completionPercent = (status) => {
    const map = { pending: 10, cutting: 25, stitching: 50, finishing: 75, quality_check: 90, completed: 100 };
    return map[status] || 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Workshop Board</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Production Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track garments across Cutting, In Stitching, Finishing, Quality Check, and Completed.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-sand bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'kanban' ? 'bg-navy text-gold-light' : 'text-navy/70'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'list' ? 'bg-navy text-gold-light' : 'text-navy/70'
            }`}
          >
            <List className="h-3.5 w-3.5" /> List &amp; Progress
          </button>
        </div>
      </div>

      {/* Stage Overview Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STAGES.map((st) => (
          <Card key={st} padding="p-4" className="flex items-center justify-between">
            <div>
              <StatusChip status={st} />
              <p className="mt-2 font-serif text-2xl font-semibold text-navy">
                {stageOrders[st].length}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* Kanban Board */}
      {viewMode === 'kanban' ? (
        <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-5">
          {STAGES.map((stage, stageIdx) => (
            <div
              key={stage}
              className="flex min-h-[340px] flex-col rounded-2xl border border-sand bg-cream-card/60 p-3"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <StatusChip status={stage} />
                <span className="text-xs font-semibold text-navy/60">
                  {stageOrders[stage].length}
                </span>
              </div>

              <div className="space-y-3">
                {stageOrders[stage].map((order) => {
                  const isDueSoon = order.dueDate <= '2026-12-18' && stage !== 'completed';
                  const nextStage = STAGES[stageIdx + 1];
                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-sand bg-white p-3.5 shadow-sm"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono font-semibold text-bronze">#{order.id}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            order.priority === 'Urgent'
                              ? 'bg-status-cancelled text-status-cancelled-text'
                              : order.priority === 'High'
                                ? 'bg-status-stitching text-status-stitching-text'
                                : 'bg-cream-light text-navy/70'
                          }`}
                        >
                          {order.priority}
                        </span>
                      </div>

                      <p className="mt-2 text-xs font-semibold text-navy">{order.garment}</p>
                      <p className="text-[11px] text-navy/60">{order.customerName}</p>

                      {isDueSoon ? (
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-status-pending-text">
                          <AlertTriangle className="h-3 w-3" /> Due {order.displayDue}
                        </p>
                      ) : (
                        <p className="mt-2 text-[11px] text-navy/55">Due {order.displayDue}</p>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-sand/60 pt-2.5">
                        <button
                          type="button"
                          onClick={() => setQcOrder(order)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-bronze hover:underline"
                        >
                          <CheckSquare className="h-3.5 w-3.5" /> QC
                        </button>
                        {nextStage ? (
                          <button
                            type="button"
                            onClick={() => moveStage(order.id, nextStage)}
                            className="inline-flex items-center gap-1 rounded-lg bg-navy px-2 py-1 text-[11px] font-semibold text-gold-light hover:bg-navy-700"
                          >
                            Next <ArrowRight className="h-3 w-3" />
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-status-completed-text">
                            Ready
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Completion</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3 text-right">QC Checklist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {orders.map((o) => {
                const pct = completionPercent(o.status);
                return (
                  <tr key={o.id}>
                    <td className="px-4 py-3.5 font-semibold text-navy">
                      #{o.id} — {o.garment}
                    </td>
                    <td className="px-4 py-3.5 text-navy/75">{o.customerName}</td>
                    <td className="px-4 py-3.5">
                      <StatusChip status={o.status} />
                    </td>
                    <td className="px-4 py-3.5 w-44">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream-card">
                          <div className="h-full bg-gold-gradient" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="font-semibold text-navy">{pct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-navy/75">{o.displayDue}</td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="outline" size="sm" onClick={() => setQcOrder(o)}>
                        Open QC
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Quality Check Checklist Modal */}
      {qcOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-navy">
                  QC Checklist — #{qcOrder.id}
                </h3>
                <p className="text-xs text-navy/65">{qcOrder.garment}</p>
              </div>
              <button
                type="button"
                onClick={() => setQcOrder(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {QC_ITEMS.map(([key, label]) => {
                const checked = Boolean(qcOrder.qcChecklist?.[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleQcItem(qcOrder.id, key)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium ${
                      checked
                        ? 'border-[#9FD0B0] bg-status-completed text-status-completed-text'
                        : 'border-sand bg-white text-navy'
                    }`}
                  >
                    <span>{label}</span>
                    {checked ? <Check className="h-4 w-4" /> : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-sand/70 pt-4">
              <span className="text-xs text-navy/65">
                Current: <strong>{ADMIN_ORDER_STATUSES[qcOrder.status]?.label}</strong>
              </span>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  moveStage(qcOrder.id, 'completed');
                  setQcOrder(null);
                }}
              >
                Mark Completed
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
