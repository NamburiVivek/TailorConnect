import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckSquare,
  Edit3,
  LayoutGrid,
  List,
  Lock,
  X,
} from 'lucide-react';
import { Button, Card, Eyebrow, Input, StatusChip } from '../../components/ui';
import { ADMIN_ORDER_STATUSES } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  fetchAdminOrdersApi,
  getAdminOrders,
  saveAdminOrders,
  updateAdminOrderApi,
} from '../../services/adminService';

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
  const { isFirebaseMode } = useAuth();
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getAdminOrders()));
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list' | 'timeline'
  const [qcOrder, setQcOrder] = useState(null);
  const [editTask, setEditTask] = useState(null);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminOrdersApi().then(setOrders).catch(() => {});
  }, [isFirebaseMode]);

  const stageOrders = useMemo(
    () =>
      STAGES.reduce((acc, st) => {
        acc[st] = orders.filter((o) => o.status === st);
        return acc;
      }, {}),
    [orders]
  );

  const sortedByDeadline = useMemo(
    () => [...orders].sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1)),
    [orders]
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const tomorrowIso = useMemo(
    () => new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    []
  );

  const dueSoonCount = orders.filter(
    (o) =>
      o.status !== 'completed' &&
      o.status !== 'cancelled' &&
      /^\d{4}-\d{2}-\d{2}$/.test(o.dueDate || '') &&
      o.dueDate <= tomorrowIso
  ).length;

  const moveStage = async (orderId, nextStage) => {
    if (isFirebaseMode) {
      const updated = await updateAdminOrderApi(orderId, { status: nextStage });
      setOrders(orders.map((o) => (o.id === orderId ? updated : o)));
      if (qcOrder?.id === orderId) setQcOrder(updated);
      return;
    }
    const next = orders.map((o) => (o.id === orderId ? { ...o, status: nextStage } : o));
    setOrders(saveAdminOrders(next));
    if (qcOrder?.id === orderId) setQcOrder({ ...qcOrder, status: nextStage });
  };

  const toggleQcItem = async (orderId, key) => {
    const target = orders.find((o) => o.id === orderId);
    const nextChecklist = { ...(target?.qcChecklist || {}), [key]: !target?.qcChecklist?.[key] };
    if (isFirebaseMode) {
      const updated = await updateAdminOrderApi(orderId, { qcChecklist: nextChecklist });
      setOrders(orders.map((o) => (o.id === orderId ? updated : o)));
      if (qcOrder?.id === orderId) setQcOrder(updated);
      return;
    }
    const next = orders.map((o) => {
      if (o.id !== orderId) return o;
      const updated = {
        ...o,
        qcChecklist: nextChecklist,
      };
      if (qcOrder?.id === orderId) setQcOrder(updated);
      return updated;
    });
    setOrders(saveAdminOrders(next));
  };

  const handleSaveTaskEdit = async (e) => {
    e.preventDefault();
    if (!editTask) return;
    if (isFirebaseMode) {
      const updated = await updateAdminOrderApi(editTask.id, {
        status: editTask.status,
        priority: editTask.priority,
        dueDate: editTask.dueDate,
        internalNotes: editTask.internalNotes,
      });
      setOrders(orders.map((o) => (o.id === editTask.id ? updated : o)));
      setEditTask(null);
      return;
    }
    const next = orders.map((o) =>
      o.id === editTask.id
        ? {
            ...o,
            status: editTask.status,
            priority: editTask.priority,
            dueDate: editTask.dueDate,
            displayDue: editTask.dueDate,
            internalNotes: editTask.internalNotes,
          }
        : o
    );
    setOrders(saveAdminOrders(next));
    setEditTask(null);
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
            Track garments across Kanban, List, and Schedule Timeline views with QC checklists and internal tailor notes.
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
            <List className="h-3.5 w-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'timeline' ? 'bg-navy text-gold-light' : 'text-navy/70'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" /> Timeline
          </button>
        </div>
      </div>

      {/* Stage & Insights Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {STAGES.map((st) => (
          <Card key={st} padding="p-4">
            <StatusChip status={st} />
            <p className="mt-2 font-serif text-2xl font-semibold text-navy">
              {stageOrders[st].length}
            </p>
          </Card>
        ))}
        <Card padding="p-4" className="border-[#F5C5B6] bg-status-pending/40">
          <span className="text-xs font-semibold text-status-pending-text">Due Soon / Overdue</span>
          <p className="mt-2 font-serif text-2xl font-semibold text-status-pending-text">
            {dueSoonCount}
          </p>
        </Card>
      </div>

      {/* Kanban View */}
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
                  const isDueSoon =
                    /^\d{4}-\d{2}-\d{2}$/.test(order.dueDate || '') &&
                    order.dueDate <= todayIso &&
                    stage !== 'completed';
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

                      {order.internalNotes ? (
                        <p className="mt-2 flex items-start gap-1 rounded-lg bg-cream-light px-2 py-1 text-[10px] text-navy/75">
                          <Lock className="mt-0.5 h-3 w-3 shrink-0 text-bronze" />
                          <span className="line-clamp-2">{order.internalNotes}</span>
                        </p>
                      ) : null}

                      {isDueSoon ? (
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-status-pending-text">
                          <AlertTriangle className="h-3 w-3" /> Due {order.displayDue}
                        </p>
                      ) : (
                        <p className="mt-2 text-[11px] text-navy/55">Due {order.displayDue}</p>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-sand/60 pt-2.5">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setQcOrder(order)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-bronze hover:underline"
                          >
                            <CheckSquare className="h-3.5 w-3.5" /> QC
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditTask({ ...order })}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/70 hover:text-navy"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                        </div>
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
      ) : null}

      {/* List View */}
      {viewMode === 'list' ? (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Completion</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3 text-right">Actions</th>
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
                    <td className="px-4 py-3.5 font-semibold text-bronze">{o.priority}</td>
                    <td className="px-4 py-3.5">
                      <StatusChip status={o.status} />
                    </td>
                    <td className="w-44 px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream-card">
                          <div className="h-full bg-gold-gradient" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="font-semibold text-navy">{pct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-navy/75">{o.displayDue}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => setEditTask({ ...o })}>
                          Notes / Edit
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setQcOrder(o)}>
                          QC
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : null}

      {/* Schedule / Timeline View */}
      {viewMode === 'timeline' ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-sand/70 pb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-navy">
                Deadline &amp; Stage Timeline
              </h2>
              <p className="text-xs text-navy/60">
                Chronological workshop schedule ordered by target delivery date
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-bronze">
              <Lock className="h-3.5 w-3.5" /> Internal notes visible to tailors only
            </span>
          </div>

          <div className="space-y-3">
            {sortedByDeadline.map((order) => {
              const pct = completionPercent(order.status);
              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-sand/80 bg-cream-light/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-bronze">
                          #{order.id}
                        </span>
                        <span className="text-sm font-semibold text-navy">{order.garment}</span>
                        <StatusChip status={order.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-navy/65">
                        {order.customerName} • Priority: <strong>{order.priority}</strong> • Due:{' '}
                        <strong>{order.displayDue}</strong>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditTask({ ...order })}>
                        <Edit3 className="h-3.5 w-3.5" /> Edit Deadline &amp; Notes
                      </Button>
                    </div>
                  </div>

                  {/* Stage progress bar */}
                  <div className="mt-3 grid grid-cols-5 gap-1.5">
                    {STAGES.map((st, idx) => {
                      const currentIdx = STAGES.indexOf(order.status);
                      const filled = currentIdx >= idx;
                      return (
                        <div key={st} className="space-y-1">
                          <div
                            className={`h-2 rounded-full ${
                              filled ? 'bg-gold-gradient' : 'bg-sand/70'
                            }`}
                          />
                          <span className="block text-[10px] font-medium text-navy/65">
                            {ADMIN_ORDER_STATUSES[st].label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {order.internalNotes ? (
                    <p className="mt-2.5 text-xs text-navy/75">
                      <strong className="text-bronze">Internal Note:</strong> {order.internalNotes}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] font-semibold text-navy/60">{pct}% complete</p>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* Edit Production Task (Priority, Deadline, Stage, Internal Notes) */}
      {editTask ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-navy">
                  Edit Task — #{editTask.id}
                </h3>
                <p className="text-xs text-navy/65">{editTask.garment}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditTask(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTaskEdit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block font-semibold text-navy/80">Stage</span>
                  <select
                    value={editTask.status}
                    onChange={(e) => setEditTask({ ...editTask, status: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 font-semibold text-navy"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {ADMIN_ORDER_STATUSES[st].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block font-semibold text-navy/80">Priority</span>
                  <select
                    value={editTask.priority}
                    onChange={(e) => setEditTask({ ...editTask, priority: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 font-semibold text-navy"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </label>
              </div>

              <Input
                label="Target Deadline"
                type="date"
                value={editTask.dueDate}
                onChange={(e) => setEditTask({ ...editTask, dueDate: e.target.value })}
              />

              <label className="block">
                <span className="mb-1.5 flex items-center gap-1 font-semibold text-navy/80">
                  <Lock className="h-3 w-3 text-bronze" /> Internal Tailor Notes (Hidden from Customer)
                </span>
                <textarea
                  rows={3}
                  value={editTask.internalNotes || ''}
                  onChange={(e) => setEditTask({ ...editTask, internalNotes: e.target.value })}
                  placeholder="Stitching instructions, shoulder pad notes, trim allocation..."
                  className="w-full rounded-xl border border-sand bg-white p-3 text-xs text-navy focus:border-gold focus:outline-none"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setEditTask(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Production Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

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
