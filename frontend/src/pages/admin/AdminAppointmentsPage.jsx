import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarDays,
  Check,
  Clock,
  List,
  Plus,
  Sliders,
  UserX,
  X,
} from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminAppointmentApi,
  fetchAdminAppointmentsApi,
  fetchAdminAvailabilityApi,
  getAdminAppointments,
  getAppointmentAvailability,
  saveAdminAppointments,
  saveAdminAvailabilityApi,
  saveAppointmentAvailability,
  updateAdminAppointmentApi,
} from '../../services/adminService';

const VIEWS = ['All', 'Pending Confirmation', 'Confirmed', 'Completed', 'No-Show', 'Cancelled'];
const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildCurrentMonthDays() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const monthStr = String(month + 1).padStart(2, '0');
  const label = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const days = Array.from({ length: totalDays }, (_, i) => {
    const day = i + 1;
    return { day, iso: `${year}-${monthStr}-${String(day).padStart(2, '0')}` };
  });
  return { year, monthStr, label, days };
}

export function AdminAppointmentsPage() {
  const { isFirebaseMode } = useAuth();
  const [appointments, setAppointments] = useState(() => (isFirebaseMode ? [] : getAdminAppointments()));
  const [availability, setAvailability] = useState(() => getAppointmentAvailability());

  const monthMeta = useMemo(() => buildCurrentMonthDays(), []);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const tomorrowIso = useMemo(
    () => new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    []
  );

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminAppointmentsApi().then(setAppointments).catch(() => {});
    fetchAdminAvailabilityApi().then(setAvailability).catch(() => {});
  }, [isFirebaseMode]);

  const [tab, setTab] = useState('All');
  const [layoutMode, setLayoutMode] = useState('list'); // 'list' | 'calendar'
  const [calendarScale, setCalendarScale] = useState('month'); // 'day' | 'week' | 'month'
  const [selectedDayIso, setSelectedDayIso] = useState(todayIso);
  const [notice, setNotice] = useState('');

  const [newOpen, setNewOpen] = useState(false);
  const [availOpen, setAvailOpen] = useState(false);
  const [holidayInput, setHolidayInput] = useState('');
  const [conflictMsg, setConflictMsg] = useState('');
  const [form, setForm] = useState({
    customerName: '',
    type: 'Measurement & Fitting',
    date: tomorrowIso,
    time: '11:30 AM',
    orderId: '',
    notes: '',
  });

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2800);
  };

  const filtered = useMemo(
    () => appointments.filter((a) => tab === 'All' || a.status === tab),
    [appointments, tab]
  );

  const updateStatus = async (id, status) => {
    if (isFirebaseMode) {
      const updated = await updateAdminAppointmentApi(id, { status });
      setAppointments(appointments.map((a) => (a.id === id ? updated : a)));
      return;
    }
    setAppointments(
      saveAdminAppointments(appointments.map((a) => (a.id === id ? { ...a, status } : a)))
    );
  };

  const handleSendReminder = (apt) => {
    flashNotice(`Reminder queued via Email & WhatsApp for ${apt.customerName} (${apt.date} ${apt.time}).`);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      try {
        const created = await createAdminAppointmentApi(form);
        setAppointments([created, ...appointments]);
        setConflictMsg('');
        setNewOpen(false);
        setForm({ ...form, customerName: '', orderId: '', notes: '' });
        flashNotice(`Confirmed ${created.id} for ${created.customerName}.`);
      } catch (err) {
        setConflictMsg(err.message || 'Could not create appointment.');
      }
      return;
    }

    if (availability.holidays.includes(form.date)) {
      setConflictMsg(`${form.date} is marked as a studio holiday in Availability.`);
      return;
    }
    const slotCount = appointments.filter(
      (a) =>
        a.date === form.date &&
        a.time === form.time &&
        a.status !== 'Cancelled' &&
        a.status !== 'No-Show'
    ).length;

    if (slotCount >= Number(availability.maxPerSlot || 1)) {
      setConflictMsg(
        `Slot ${form.time} on ${form.date} is full (max ${availability.maxPerSlot} per slot). Double-booking prevented.`
      );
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
    flashNotice(`Confirmed ${created.id} for ${created.customerName}.`);
  };

  const toggleWorkingDay = (day) => {
    const exists = availability.workingDays.includes(day);
    const nextDays = exists
      ? availability.workingDays.filter((d) => d !== day)
      : [...availability.workingDays, day];
    setAvailability({ ...availability, workingDays: nextDays });
  };

  const addHoliday = () => {
    if (!holidayInput || availability.holidays.includes(holidayInput)) return;
    setAvailability({
      ...availability,
      holidays: [...availability.holidays, holidayInput],
    });
    setHolidayInput('');
  };

  const removeHoliday = (date) => {
    setAvailability({
      ...availability,
      holidays: availability.holidays.filter((h) => h !== date),
    });
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const saved = await saveAdminAvailabilityApi(availability);
      if (saved) setAvailability(saved);
    } else {
      saveAppointmentAvailability(availability);
    }
    setAvailOpen(false);
    flashNotice('Studio appointment availability & slot capacity updated.');
  };

  const weekDates = useMemo(() => {
    const base = new Date(selectedDayIso || todayIso);
    const start = new Date(base.getTime() - 2 * 86400000);
    return Array.from({ length: 7 }, (_, i) =>
      new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10)
    );
  }, [selectedDayIso, todayIso]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Eyebrow>Studio Schedule</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Appointment Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Switch between Calendar &amp; List views, manage no-shows, send reminders, and control slot capacity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-sand bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setLayoutMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                layoutMode === 'list' ? 'bg-navy text-gold-light' : 'text-navy/70'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                layoutMode === 'calendar' ? 'bg-navy text-gold-light' : 'text-navy/70'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={() => setAvailOpen(true)}>
            <Sliders className="h-4 w-4 text-bronze" /> Availability
          </Button>
          <Button variant="primary" size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="h-4 w-4" /> New Appointment
          </Button>
        </div>
      </div>

      {notice ? (
        <div className="rounded-xl border border-[#9FD0B0] bg-status-completed px-4 py-2.5 text-xs font-semibold text-status-completed-text">
          {notice}
        </div>
      ) : null}

      {/* Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
        <Card padding="p-4">
          <span className="text-xs text-navy/60">No-Show / Cancelled</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-cancelled-text">
            {appointments.filter((a) => a.status === 'No-Show' || a.status === 'Cancelled').length}
          </p>
        </Card>
      </div>

      {/* Calendar View */}
      {layoutMode === 'calendar' ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/70 pb-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-navy">{monthMeta.label}</h2>
              <p className="text-xs text-navy/60">
                Max {availability.maxPerSlot} booking(s) per slot • Break: {availability.breakWindow}
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-sand bg-cream-light p-1">
              {['day', 'week', 'month'].map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setCalendarScale(scale)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                    calendarScale === scale ? 'bg-navy text-gold-light' : 'text-navy/70'
                  }`}
                >
                  {scale}
                </button>
              ))}
            </div>
          </div>

          {calendarScale === 'month' ? (
            <div className="grid grid-cols-7 gap-2">
              {['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'].map((d) => (
                <div key={d} className="pb-1 text-center text-[11px] font-semibold text-bronze">
                  {d}
                </div>
              ))}
              {monthMeta.days.map(({ day, iso }) => {
                const dayApts = appointments.filter((a) => a.date === iso);
                const isHoliday = availability.holidays.includes(iso);
                const isSelected = selectedDayIso === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDayIso(iso)}
                    className={`min-h-[82px] rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? 'border-gold bg-gold-pale/50 ring-2 ring-gold/30'
                        : isHoliday
                          ? 'border-sand/60 bg-cream-card/70 text-navy/45'
                          : 'border-sand/80 bg-white hover:border-bronze'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{day}</span>
                      {isHoliday ? (
                        <span className="rounded bg-status-cancelled px-1.5 py-0.5 text-[9px] text-status-cancelled-text">
                          Holiday
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 space-y-1">
                      {dayApts.slice(0, 2).map((a) => (
                        <div
                          key={a.id}
                          className="truncate rounded bg-navy px-1.5 py-0.5 text-[10px] font-medium text-gold-light"
                        >
                          {a.time} {a.customerName.split(' ')[0]}
                        </div>
                      ))}
                      {dayApts.length > 2 ? (
                        <span className="text-[10px] font-semibold text-bronze">
                          +{dayApts.length - 2} more
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}

          {calendarScale === 'week' ? (
            <div className="grid gap-3 md:grid-cols-7">
              {weekDates.map((iso) => {
                const dayApts = appointments.filter((a) => a.date === iso);
                return (
                  <div key={iso} className="rounded-xl border border-sand bg-cream-light/60 p-3">
                    <p className="border-b border-sand pb-1.5 text-xs font-semibold text-navy">
                      {iso}
                    </p>
                    <div className="mt-2 space-y-2">
                      {dayApts.length === 0 ? (
                        <p className="text-[11px] text-navy/50">Open slots</p>
                      ) : (
                        dayApts.map((a) => (
                          <div key={a.id} className="rounded-lg border border-sand bg-white p-2 text-[11px]">
                            <p className="font-semibold text-navy">{a.time}</p>
                            <p className="text-bronze">{a.customerName}</p>
                            <p className="text-navy/60">{a.type}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {calendarScale === 'day' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-bronze">
                  Schedule for {selectedDayIso}
                </p>
                <input
                  type="date"
                  value={selectedDayIso}
                  onChange={(e) => setSelectedDayIso(e.target.value)}
                  className="rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-navy"
                />
              </div>
              {appointments.filter((a) => a.date === selectedDayIso).length === 0 ? (
                <p className="rounded-xl border border-sand bg-cream-light p-6 text-center text-xs text-navy/60">
                  No appointments scheduled for {selectedDayIso}.
                </p>
              ) : (
                appointments
                  .filter((a) => a.date === selectedDayIso)
                  .map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-cream-light/60 p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-navy">
                          {a.time} — {a.customerName} ({a.type})
                        </p>
                        <p className="text-navy/65">{a.notes}</p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-bronze border border-sand">
                        {a.status}
                      </span>
                    </div>
                  ))
              )}
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Tabs + Appointments List */}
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
                <>
                  <Button variant="outline" size="sm" onClick={() => handleSendReminder(apt)}>
                    <Bell className="h-3.5 w-3.5 text-bronze" /> Remind
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => updateStatus(apt.id, 'Completed')}>
                    Complete
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => updateStatus(apt.id, 'No-Show')}>
                    <UserX className="h-3.5 w-3.5" /> No-Show
                  </Button>
                </>
              ) : null}
              {apt.status !== 'Cancelled' && apt.status !== 'Completed' && apt.status !== 'No-Show' ? (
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

      {/* Studio Availability & Slot Rules Modal */}
      {availOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                Studio Availability &amp; Slot Rules
              </h3>
              <button
                type="button"
                onClick={() => setAvailOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAvailability} className="mt-4 space-y-4 text-xs">
              <div>
                <p className="mb-2 font-semibold text-navy">Working Days</p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const active = availability.workingDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleWorkingDay(day)}
                        className={`rounded-lg border px-3 py-1.5 font-semibold ${
                          active
                            ? 'border-navy bg-navy text-gold-light'
                            : 'border-sand bg-white text-navy/65'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Opening Time"
                  value={availability.startTime}
                  onChange={(e) => setAvailability({ ...availability, startTime: e.target.value })}
                />
                <Input
                  label="Closing Time"
                  value={availability.endTime}
                  onChange={(e) => setAvailability({ ...availability, endTime: e.target.value })}
                />
                <Input
                  label="Slot Duration (mins)"
                  type="number"
                  value={availability.slotDurationMins}
                  onChange={(e) =>
                    setAvailability({ ...availability, slotDurationMins: Number(e.target.value) || 30 })
                  }
                />
                <Input
                  label="Max Clients per Slot"
                  type="number"
                  min={1}
                  value={availability.maxPerSlot}
                  onChange={(e) =>
                    setAvailability({ ...availability, maxPerSlot: Number(e.target.value) || 1 })
                  }
                />
              </div>

              <Input
                label="Lunch / Tailor Break Window"
                value={availability.breakWindow}
                onChange={(e) => setAvailability({ ...availability, breakWindow: e.target.value })}
              />

              <div>
                <p className="mb-1.5 font-semibold text-navy">Studio Holidays</p>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={holidayInput}
                    onChange={(e) => setHolidayInput(e.target.value)}
                    className="flex-1 rounded-xl border border-sand bg-white px-3 py-2 text-xs text-navy"
                  />
                  <Button variant="outline" size="sm" onClick={addHoliday}>
                    Add Holiday
                  </Button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {availability.holidays.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-2.5 py-1 font-medium text-navy"
                    >
                      {h}
                      <button
                        type="button"
                        onClick={() => removeHoliday(h)}
                        className="text-bronze hover:text-navy"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-sand/70 pt-3">
                <Button variant="outline" size="sm" onClick={() => setAvailOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Rules
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
