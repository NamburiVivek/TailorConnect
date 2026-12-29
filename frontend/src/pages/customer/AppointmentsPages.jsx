import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Eye,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { BRAND } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  createAppointment,
  createAppointmentApi,
  fetchAppointmentsApi,
  fetchAvailabilityRulesApi,
  fetchAvailableSlotsApi,
  fetchCustomerOrders,
  getAppointments,
  getCustomerOrders,
  updateAppointmentApi,
  updateAppointmentStatus,
} from '../../services/customerService';

const APT_TABS = ['All', 'Upcoming', 'Completed', 'Cancelled'];
const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildUpcomingDates(availability = null, count = 8) {
  const workingDays = availability?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const holidays = availability?.holidays || [];
  const list = [];
  const start = new Date();
  for (let i = 1; i <= count; i++) {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const weekday = WEEKDAY_NAMES[dt.getDay()];
    const label = dt.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    });
    list.push({
      iso,
      label,
      available: workingDays.includes(weekday) && !holidays.includes(iso),
    });
  }
  return list;
}

const VISIT_TYPES = [
  { id: 'New Custom Outfit', duration: '45 mins', note: 'Fabric selection, silhouette & measurement profile.' },
  { id: 'Measurement & Fitting', duration: '20 mins', note: 'Body measurement update or mid-stitching trial.' },
  { id: 'Alteration / Modification', duration: '25 mins', note: 'Resizing, sleeve/hem tweaks or restyling.' },
  { id: 'Style Consultation', duration: '30 mins', note: 'Occasion styling, wedding trousseau & fabric pairing.' },
];

const TIME_SLOTS = [
  { time: '10:30 AM', available: true },
  { time: '11:30 AM', available: true },
  { time: '01:00 PM', available: true },
  { time: '02:30 PM', available: true },
  { time: '04:00 PM', available: true },
  { time: '05:30 PM', available: true },
  { time: '07:00 PM', available: true },
];

function isUpcomingStatus(status) {
  return ['Upcoming', 'Pending Confirmation', 'Confirmed'].includes(status);
}

function statusBadgeClass(status) {
  if (isUpcomingStatus(status)) return 'bg-status-cutting text-status-cutting-text border-[#A9C9E2]';
  if (status === 'Completed') return 'bg-status-completed text-status-completed-text border-[#9FD0B0]';
  return 'bg-status-cancelled text-status-cancelled-text border-[#E6B3B3]';
}

export function CustomerAppointmentsPage() {
  const { isFirebaseMode } = useAuth();
  const [appointments, setAppointments] = useState(() => (isFirebaseMode ? [] : getAppointments()));
  const [upcomingDates, setUpcomingDates] = useState(() => buildUpcomingDates());
  const [tab, setTab] = useState('All');
  const [inspectApt, setInspectApt] = useState(null);
  const [rescheduleApt, setRescheduleApt] = useState(null);
  const [newSlot, setNewSlot] = useState('04:00 PM');
  const [newDate, setNewDate] = useState(() => upcomingDates.find((d) => d.available) || upcomingDates[0]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAppointmentsApi().then(setAppointments).catch(() => {});
    fetchAvailabilityRulesApi()
      .then((rules) => {
        if (!rules) return;
        const dates = buildUpcomingDates(rules);
        setUpcomingDates(dates);
        setNewDate(dates.find((d) => d.available) || dates[0]);
      })
      .catch(() => {});
  }, [isFirebaseMode]);

  const nextApt = appointments.find((a) => isUpcomingStatus(a.status));
  const filtered = useMemo(
    () =>
      appointments.filter(
        (a) =>
          tab === 'All' ||
          (tab === 'Upcoming' ? isUpcomingStatus(a.status) : a.status === tab)
      ),
    [appointments, tab]
  );

  const handleCancel = async (id) => {
    setErrorMsg('');
    if (isFirebaseMode) {
      const updated = await updateAppointmentApi(id, { status: 'Cancelled' });
      setAppointments(appointments.map((a) => (a.id === id ? updated : a)));
      return;
    }
    setAppointments(updateAppointmentStatus(id, { status: 'Cancelled' }));
  };

  const handleRescheduleSave = async (e) => {
    e.preventDefault();
    if (!rescheduleApt) return;
    setErrorMsg('');
    if (isFirebaseMode) {
      try {
        const updated = await updateAppointmentApi(rescheduleApt.id, {
          date: newDate.iso,
          time: newSlot,
        });
        setAppointments(appointments.map((a) => (a.id === rescheduleApt.id ? updated : a)));
        setRescheduleApt(null);
      } catch (err) {
        setErrorMsg(err.message || 'Could not reschedule appointment.');
      }
      return;
    }
    setAppointments(
      updateAppointmentStatus(rescheduleApt.id, {
        date: newDate.iso,
        displayDate: newDate.label.replace(/^[A-Za-z]+,\s*/, '') + ' 2026',
        time: newSlot,
        status: 'Upcoming',
      })
    );
    setRescheduleApt(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Appointments
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Manage studio fittings, consultations, and measurement sessions.
          </p>
        </div>
        <Link to="/account/appointments/book">
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4" /> Book New Appointment
          </Button>
        </Link>
      </div>

      {/* Next Appointment + Studio Info */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="bg-navy text-white lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">
            Next Appointment
          </p>
          {nextApt ? (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl font-semibold">{nextApt.type}</h2>
                <span className="rounded-full border border-gold/40 bg-gold/15 px-3 py-0.5 text-xs font-semibold text-gold-light">
                  {nextApt.displayDate} • {nextApt.time}
                </span>
              </div>
              <p className="text-xs text-white/75">{nextApt.relatedOrder}</p>
              <p className="text-xs text-white/60">{nextApt.notes}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="gold"
                  size="sm"
                  onClick={() => setRescheduleApt(nextApt)}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                </Button>
                <Button
                  variant="darkOutline"
                  size="sm"
                  onClick={() => handleCancel(nextApt.id)}
                >
                  Cancel Booking
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-white/75">No upcoming appointments scheduled.</p>
              <Link to="/account/appointments/book" className="mt-4 inline-block">
                <Button variant="gold" size="sm">Book Studio Visit</Button>
              </Link>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
            Studio Information
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-navy">SHAPE Atelier</h2>
          <div className="mt-3 space-y-2 text-xs text-navy/75">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bronze" />
              <span>{BRAND.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-bronze" />
              <span>Mon – Sat • 10:30 AM – 8:00 PM (Sun Closed)</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-bronze" />
              <span>{BRAND.phone} • {BRAND.supportEmail}</span>
            </p>
          </div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {APT_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              tab === t ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75 hover:text-navy'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Appointment List */}
      <div className="space-y-3">
        {filtered.map((apt) => (
          <Card key={apt.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-mono text-bronze">{apt.id}</span>
                <h3 className="font-serif text-xl font-semibold text-navy">{apt.type}</h3>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                    apt.status
                  )}`}
                >
                  {apt.status}
                </span>
              </div>
              <p className="text-xs text-navy/70">
                {apt.displayDate} at {apt.time} • {apt.studio}
              </p>
              <p className="text-xs text-bronze">{apt.relatedOrder}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setInspectApt(apt)}>
                <Eye className="h-3.5 w-3.5" /> Details
              </Button>
              {isUpcomingStatus(apt.status) ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setRescheduleApt(apt)}>
                    Reschedule
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleCancel(apt.id)}>
                    Cancel
                  </Button>
                </>
              ) : null}
            </div>
          </Card>
        ))}
      </div>

      {/* Inspect Modal */}
      {inspectApt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">{inspectApt.type}</h3>
              <button
                type="button"
                onClick={() => setInspectApt(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div>
                <dt className="text-navy/55">Date &amp; Time</dt>
                <dd className="font-semibold text-navy">
                  {inspectApt.displayDate} • {inspectApt.time}
                </dd>
              </div>
              <div>
                <dt className="text-navy/55">Studio</dt>
                <dd className="font-semibold text-navy">{inspectApt.studio}</dd>
              </div>
              <div>
                <dt className="text-navy/55">Related Garment / Order</dt>
                <dd className="font-semibold text-navy">{inspectApt.relatedOrder}</dd>
              </div>
              <div>
                <dt className="text-navy/55">Notes</dt>
                <dd className="text-navy/80">{inspectApt.notes}</dd>
              </div>
            </dl>
          </div>
        </div>
      ) : null}

      {/* Reschedule Modal */}
      {rescheduleApt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Reschedule Visit</h3>
              <button
                type="button"
                onClick={() => setRescheduleApt(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRescheduleSave} className="mt-4 space-y-4">
              {errorMsg ? (
                <div className="rounded-xl border border-[#E6B3B3] bg-status-cancelled p-2.5 text-xs text-status-cancelled-text">
                  {errorMsg}
                </div>
              ) : null}
              <div>
                <p className="mb-2 text-xs font-semibold text-navy">Choose New Date</p>
                <div className="grid grid-cols-2 gap-2">
                  {upcomingDates.filter((d) => d.available).map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setNewDate(d)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                        newDate.iso === d.iso
                          ? 'border-navy bg-navy text-gold-light'
                          : 'border-sand bg-white text-navy'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-navy">Choose New Slot</p>
                <div className="flex flex-wrap gap-2">
                  {TIME_SLOTS.filter((s) => s.available).map((s) => (
                    <button
                      key={s.time}
                      type="button"
                      onClick={() => setNewSlot(s.time)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        newSlot === s.time
                          ? 'border-gold bg-gold-pale text-navy'
                          : 'border-sand bg-white text-navy/75'
                      }`}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setRescheduleApt(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Confirm Reschedule
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CustomerBookAppointmentPage() {
  const navigate = useNavigate();
  const { isFirebaseMode } = useAuth();
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getCustomerOrders()));
  const [dates, setDates] = useState(() => buildUpcomingDates());
  const [slots, setSlots] = useState(TIME_SLOTS);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const [step, setStep] = useState(1);
  const [visitType, setVisitType] = useState(VISIT_TYPES[0].id);
  const [selectedDate, setSelectedDate] = useState(() => dates.find((d) => d.available) || dates[0]);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0].time);
  const [relatedOrder, setRelatedOrder] = useState(
    orders[0] ? `${orders[0].id} — ${orders[0].garmentName}` : 'New Custom Garment'
  );
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchCustomerOrders()
      .then((list) => {
        setOrders(list);
        if (list[0]) setRelatedOrder(`${list[0].id} — ${list[0].garmentName}`);
      })
      .catch(() => {});
    fetchAvailabilityRulesApi()
      .then((rules) => {
        if (!rules) return;
        const nextDates = buildUpcomingDates(rules);
        setDates(nextDates);
        const firstOpen = nextDates.find((d) => d.available);
        if (firstOpen) setSelectedDate(firstOpen);
      })
      .catch(() => {});
  }, [isFirebaseMode]);

  useEffect(() => {
    if (!isFirebaseMode || !selectedDate?.iso) return;
    fetchAvailableSlotsApi(selectedDate.iso)
      .then((info) => {
        if (info?.slots?.length) {
          setSlots(info.slots);
          const firstAvailable = info.slots.find((s) => s.available);
          if (firstAvailable && !info.slots.some((s) => s.time === selectedSlot && s.available)) {
            setSelectedSlot(firstAvailable.time);
          }
        }
      })
      .catch(() => {});
  }, [isFirebaseMode, selectedDate?.iso]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setBookingError('');
    if (isFirebaseMode) {
      setSubmitting(true);
      try {
        const orderMatch = relatedOrder.match(/^(TS\w+)/);
        await createAppointmentApi({
          type: visitType,
          date: selectedDate.iso,
          time: selectedSlot,
          orderId: orderMatch ? orderMatch[1] : '',
          relatedOrder,
          notes: notes.trim() || 'Studio appointment scheduled via customer portal.',
        });
        navigate('/account/appointments');
      } catch (err) {
        setBookingError(err.message || 'Could not confirm appointment.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    createAppointment({
      type: visitType,
      date: selectedDate.iso,
      displayDate: selectedDate.label.replace(/^[A-Za-z]+,\s*/, '') + ' 2026',
      time: selectedSlot,
      relatedOrder,
      notes: notes.trim() || 'Studio appointment scheduled via customer portal.',
    });
    navigate('/account/appointments');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/account/appointments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Appointments
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Book Appointment
          </h1>
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <Card>
        <div className="grid grid-cols-4 gap-2 border-b border-sand/60 pb-5">
          {['Select Type', 'Choose Date', 'Time Slot', 'Notes & Confirm'].map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <div key={label} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${
                    done
                      ? 'border-gold bg-gold text-white'
                      : active
                        ? 'border-navy bg-navy text-gold-light ring-4 ring-gold/25'
                        : 'border-sand bg-cream-light text-navy/50'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : num}
                </div>
                <span className="mt-1.5 text-[11px] font-semibold text-navy">{label}</span>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleConfirm} className="mt-6 space-y-6">
          {step === 1 ? (
            <div>
              <h2 className="font-serif text-2xl font-semibold text-navy">
                1. Select Appointment Type
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {VISIT_TYPES.map((vt) => (
                  <button
                    key={vt.id}
                    type="button"
                    onClick={() => setVisitType(vt.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      visitType === vt.id
                        ? 'border-gold bg-gold-pale/60 ring-2 ring-gold/35'
                        : 'border-sand bg-cream-light/50 hover:border-bronze'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-xl font-semibold text-navy">{vt.id}</span>
                      <span className="text-xs font-semibold text-bronze">{vt.duration}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-navy/70">{vt.note}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <h2 className="font-serif text-2xl font-semibold text-navy">
                2. Choose Studio Date
              </h2>
              <p className="mt-1 text-xs text-navy/65">
                Unavailable dates (e.g., Sundays &amp; studio holidays) are disabled.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {dates.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    disabled={!d.available}
                    onClick={() => setSelectedDate(d)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      !d.available
                        ? 'cursor-not-allowed border-sand/50 bg-cream-card/50 text-navy/35 line-through'
                        : selectedDate.iso === d.iso
                          ? 'border-navy bg-navy text-gold-light shadow-sm'
                          : 'border-sand bg-white text-navy hover:border-bronze'
                    }`}
                  >
                    <Calendar className="mb-1.5 h-4 w-4" />
                    <span className="block text-xs font-semibold">{d.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div>
              <h2 className="font-serif text-2xl font-semibold text-navy">
                3. Choose Available Time Slot
              </h2>
              <p className="mt-1 text-xs text-navy/65">
                Selected Date: <strong className="text-bronze">{selectedDate.label}</strong>
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(isFirebaseMode ? slots : TIME_SLOTS).map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot.time)}
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold transition ${
                      !slot.available
                        ? 'cursor-not-allowed border-sand/50 bg-cream-card/60 text-navy/35'
                        : selectedSlot === slot.time
                          ? 'border-navy bg-navy text-gold-light'
                          : 'border-sand bg-white text-navy hover:border-bronze'
                    }`}
                  >
                    {slot.time} {!slot.available ? '(Booked)' : ''}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-navy">
                4. Additional Notes &amp; Confirmation
              </h2>
              <div className="rounded-xl border border-sand bg-cream-light p-4 text-xs">
                <p>
                  <strong className="text-bronze">Summary:</strong> {visitType} on{' '}
                  <strong>{selectedDate.label}</strong> at <strong>{selectedSlot}</strong>
                </p>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                  Related Garment / Order
                </span>
                <select
                  value={relatedOrder}
                  onChange={(e) => setRelatedOrder(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-xs font-medium text-navy focus:border-gold focus:outline-none"
                >
                  {orders.map((o) => (
                    <option key={o.id} value={`${o.id} — ${o.garmentName}`}>
                      #{o.id} — {o.garmentName}
                    </option>
                  ))}
                  <option value="New Custom Garment">New Custom Garment Consultation</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                  Occasion, Design Requirements &amp; Special Requests
                </span>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share fabric ideas, occasion date, or fitting notes..."
                  className="w-full rounded-xl border border-sand bg-white p-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:outline-none"
                />
              </label>
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t border-sand/70 pt-5">
            {step > 1 ? (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            ) : (
              <Button variant="outline" onClick={() => navigate('/account/appointments')}>
                Cancel
              </Button>
            )}

            {bookingError ? (
              <div className="rounded-xl border border-[#E6B3B3] bg-status-cancelled p-3 text-xs font-medium text-status-cancelled-text">
                {bookingError}
              </div>
            ) : null}
            {step < 4 ? (
              <Button variant="primary" onClick={() => setStep((s) => s + 1)}>
                Next Step <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" variant="gold" disabled={submitting}>
                <Check className="h-4 w-4" /> {submitting ? 'Booking...' : 'Confirm Booking'}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
