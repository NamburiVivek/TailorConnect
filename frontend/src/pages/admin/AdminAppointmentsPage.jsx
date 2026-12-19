import { useMemo, useState } from 'react';
import { Calendar, Check, Clock, Plus, X } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { getAdminAppointments, saveAdminAppointments } from '../../services/adminService';

const VIEWS = ['All', 'Pending Confirmation', 'Confirmed', 'Completed', 'Cancelled'];

export function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState(() => getAdminAppointments());
  const [tab, setTab] = useState('All');
  const [newOpen, setNewOpen] = useState(false);
  const [conflictMsg, setConflictMsg] = useState('');
  const [form, setForm] = useState({
    customerName: '',
    type: 'Measurement & Fitting',
    date: '2026-12-19',
    time: '11:30 AM',
    orderId: '',
    notes: '',
  });

  const filtered = useMemo(
    () => appointments.filter((a) => tab === 'All' || a.status === tab),
    [appointments, tab]
  );

  const updateStatus = (id, status) => {
    setAppointments(
      saveAdminAppointments(appointments.map((a) => (a.id === id ? { ...a, status } : a)))
    );
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const conflict = appointments.some(
      (a) =>
        a.date === form.date &&
        a.time === form.time &&
        a.status !== 'Cancelled'
    );
    if (conflict) {
      setConflictMsg(`Slot ${form.time} on ${form.date} already has a confirmed visit (double-booking prevented).`);
      return;
    }
    const created = {
      ...form,
      id: `APT-${Math.floor(420 + Math.random() * 500)}`,
      status: 'Confirmed',
    };
    setAppointments(saveAdminAppointments([created, ...appointments]));
    setConflictMsg('');
    setNewOpen(false);
    setForm({ ...form, customerName: '', orderId: '', notes: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Studio Schedule</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Appointment Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Confirm fittings, manage calendar slots, and prevent double bookings.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={() => setNewOpen(true)}>
          <Plus className="h-4 w-4" /> New Studio Appointment
        </Button>
      </div>

      {/* Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Total Bookings</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{appointments.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Pending Confirmation</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-bronze">
            {appointments.filter((a) => a.status === 'Pending Confirmation').length}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Confirmed</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">
            {appointments.filter((a) => a.status === 'Confirmed').length}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Completed</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-completed-text">
            {appointments.filter((a) => a.status === 'Completed').length}
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setTab(v)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === v ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {/* Appointments List */}
      <div className="space-y-3">
        {filtered.map((apt) => (
          <Card key={apt.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-bronze">{apt.id}</span>
                <h2 className="font-serif text-xl font-semibold text-navy">
                  {apt.customerName} — {apt.type}
                </h2>
                <span className="rounded-full border border-sand bg-cream-light px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                  {apt.status}
                </span>
              </div>
              <p className="flex flex-wrap items-center gap-3 text-xs text-navy/70">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-bronze" /> {apt.date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-bronze" /> {apt.time}
                </span>
                {apt.orderId ? <span>Order #{apt.orderId}</span> : null}
              </p>
              {apt.notes ? <p className="text-xs text-navy/60">{apt.notes}</p> : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {apt.status === 'Pending Confirmation' ? (
                <Button variant="primary" size="sm" onClick={() => updateStatus(apt.id, 'Confirmed')}>
                  <Check className="h-3.5 w-3.5" /> Confirm
                </Button>
              ) : null}
              {apt.status === 'Confirmed' ? (
                <Button variant="outline" size="sm" onClick={() => updateStatus(apt.id, 'Completed')}>
                  Mark Completed
                </Button>
              ) : null}
              {apt.status !== 'Cancelled' && apt.status !== 'Completed' ? (
                <Button variant="ghost" size="sm" onClick={() => updateStatus(apt.id, 'Cancelled')}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </Card>
        ))}
      </div>

      {/* New Appointment Modal */}
      {newOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">New Appointment</h3>
              <button
                type="button"
                onClick={() => {
                  setNewOpen(false);
                  setConflictMsg('');
                }}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {conflictMsg ? (
              <div className="mt-3 rounded-xl border border-[#E6B3B3] bg-status-cancelled p-3 text-xs font-medium text-status-cancelled-text">
                {conflictMsg}
              </div>
            ) : null}
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <Input
                label="Customer Name"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                required
              />
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">Visit Type</span>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                >
                  <option>Measurement &amp; Fitting</option>
                  <option>Trial Fitting</option>
                  <option>Design Consultation</option>
                  <option>Alteration Consultation</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
                <Input
                  label="Time Slot"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  placeholder="11:30 AM"
                  required
                />
              </div>
              <Input
                label="Related Order ID (Optional)"
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                placeholder="TS2026"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setNewOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Book Slot
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
