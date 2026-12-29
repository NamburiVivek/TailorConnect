import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Edit3,
  Eye,
  Home,
  Plus,
  Ruler,
  Scale,
  Shirt,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, StatusChip } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  createMeasurementApi,
  fetchMeasurementHistory,
  getMeasurementHistory,
  saveMeasurementEntry,
  setCurrentMeasurement,
  setCurrentMeasurementApi,
  updateMeasurementApi,
} from '../../services/customerService';

const MEASUREMENT_FIELDS = [
  { key: 'height', label: 'Height', icon: Ruler, cmUnit: 'cm', inUnit: 'in' },
  { key: 'weight', label: 'Weight', icon: Scale, cmUnit: 'kg', inUnit: 'lbs' },
  { key: 'chest', label: 'Chest', icon: Shirt, cmUnit: 'cm', inUnit: 'in' },
  { key: 'waist', label: 'Waist', icon: Ruler, cmUnit: 'cm', inUnit: 'in' },
  { key: 'hips', label: 'Hips', icon: Ruler, cmUnit: 'cm', inUnit: 'in' },
  { key: 'shoulder', label: 'Shoulder', icon: Shirt, cmUnit: 'cm', inUnit: 'in' },
  { key: 'sleeveLength', label: 'Sleeve Length', icon: Ruler, cmUnit: 'cm', inUnit: 'in' },
  { key: 'neck', label: 'Neck', icon: Shirt, cmUnit: 'cm', inUnit: 'in' },
];

const GUIDE_TIPS = [
  { name: 'Height & Weight', tip: 'Stand upright barefoot against a wall; record natural standing height and weight.' },
  { name: 'Chest', tip: 'Measure horizontally around the fullest part of the chest under the arms with one finger of ease.' },
  { name: 'Waist', tip: 'Measure around your natural waistline (just above the navel) while standing relaxed.' },
  { name: 'Hips', tip: 'Stand with feet together and measure around the widest part of the hips/seat.' },
  { name: 'Shoulder', tip: 'Measure across the upper back from one shoulder bone tip to the other.' },
  { name: 'Sleeve Length', tip: 'Measure from the shoulder tip along a slightly bent arm to the wrist bone.' },
  { name: 'Neck', tip: 'Wrap tape comfortably around the neck base with two fingers of breathing room.' },
];

const EMPTY_FORM = {
  unit: 'cm',
  height: '',
  weight: '',
  chest: '',
  waist: '',
  hips: '',
  shoulder: '',
  sleeveLength: '',
  neck: '',
  notes: '',
};

export function CustomerMeasurementsPage() {
  const { updateCustomerProfile, isFirebaseMode } = useAuth();
  const [history, setHistory] = useState(() => (isFirebaseMode ? [] : getMeasurementHistory()));
  const [loading, setLoading] = useState(isFirebaseMode);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [viewUnit, setViewUnit] = useState('cm');
  const [showGuide, setShowGuide] = useState(false);
  const [inspectRecord, setInspectRecord] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!isFirebaseMode) return;
    let active = true;
    fetchMeasurementHistory()
      .then((list) => {
        if (active) setHistory(list);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message || 'Could not load measurements.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseMode]);

  const currentRecord = history.find((item) => item.isCurrent) || history[0] || null;

  const formatMetric = (value, field) => {
    if (!value) return '—';
    const num = Number(value);
    if (Number.isNaN(num)) return `${value} ${field.cmUnit}`;
    if (viewUnit === 'in') {
      if (field.key === 'weight') return `${Math.round(num * 2.2046)} lbs`;
      return `${(num / 2.54).toFixed(1)} in`;
    }
    return `${value} ${field.cmUnit}`;
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormState(currentRecord ? { ...currentRecord, notes: '' } : EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = () => {
    if (!currentRecord) {
      openAddModal();
      return;
    }
    setEditingId(currentRecord.id);
    setFormState({ ...currentRecord });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isFirebaseMode) {
      const updated = saveMeasurementEntry(formState, editingId);
      setHistory(updated);
      const latest = updated.find((m) => m.isCurrent) || updated[0];
      if (latest) updateCustomerProfile({ measurements: latest });
      setFormOpen(false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        unit: formState.unit || viewUnit || 'cm',
        height: formState.height || '',
        weight: formState.weight || '',
        chest: formState.chest || '',
        waist: formState.waist || '',
        hips: formState.hips || '',
        shoulder: formState.shoulder || '',
        sleeveLength: formState.sleeveLength || '',
        neck: formState.neck || '',
        notes: formState.notes || '',
      };
      const updated = editingId
        ? await updateMeasurementApi(editingId, payload)
        : await createMeasurementApi(payload);
      setHistory(updated);
      const latest = updated.find((m) => m.isCurrent) || updated[0];
      if (latest) updateCustomerProfile({ measurements: latest });
      setFormOpen(false);
    } catch (err) {
      setErrorMsg(err.message || 'Could not save measurements.');
    } finally {
      setSaving(false);
    }
  };

  const handleMakeCurrent = async (id) => {
    if (!isFirebaseMode) {
      const updated = setCurrentMeasurement(id);
      setHistory(updated);
      const latest = updated.find((m) => m.isCurrent);
      if (latest) updateCustomerProfile({ measurements: latest });
      setInspectRecord(null);
      return;
    }

    try {
      const updated = await setCurrentMeasurementApi(id);
      setHistory(updated);
      const latest = updated.find((m) => m.isCurrent);
      if (latest) updateCustomerProfile({ measurements: latest });
      setInspectRecord(null);
    } catch (err) {
      setErrorMsg(err.message || 'Could not update current measurement.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs text-navy/60">
            <Link to="/account" className="inline-flex items-center gap-1 hover:text-bronze">
              <Home className="h-3.5 w-3.5" /> Dashboard
            </Link>
            <span>/</span>
            <span className="font-medium text-navy">My Measurements</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            My Measurements
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Manage your body measurements for a perfect and consistent fit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => setShowGuide(true)}>
            <BookOpen className="h-4 w-4 text-bronze" />
            Measurement Guide
          </Button>
          <Button variant="primary" size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add New Measurements
          </Button>
        </div>
      </div>

      {/* Main Two-Column Grid matching reference screenshot */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Latest Measurements Card */}
        <Card className="lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand/60 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-navy">Latest Measurements</h2>
              {currentRecord ? (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-navy/65">
                  <Calendar className="h-3.5 w-3.5 text-bronze" />
                  Updated on: <strong className="text-navy">{currentRecord.date}</strong>
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-sand bg-cream-light p-0.5">
                {['cm', 'in'].map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setViewUnit(unit)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase transition ${
                      viewUnit === unit ? 'bg-navy text-gold-light' : 'text-navy/65'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={openEditModal}>
                <Edit3 className="h-3.5 w-3.5 text-bronze" />
                Edit
              </Button>
            </div>
          </div>

          {errorMsg ? (
            <div className="mt-4 rounded-xl border border-[#E6B3B3] bg-status-cancelled px-3.5 py-2.5 text-xs font-medium text-status-cancelled-text">
              {errorMsg}
            </div>
          ) : null}

          {loading ? (
            <div className="py-10 text-center text-xs font-semibold text-bronze">
              Loading saved measurements...
            </div>
          ) : !currentRecord ? (
            <div className="py-10 text-center">
              <p className="font-serif text-xl font-semibold text-navy">No measurements saved yet</p>
              <p className="mx-auto mt-1 max-w-md text-xs text-navy/65">
                Add your measurements now or book a quick studio measurement session.
              </p>
              <Button variant="primary" size="sm" className="mt-4" onClick={openAddModal}>
                Add Measurements Now
              </Button>
            </div>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MEASUREMENT_FIELDS.map((field) => {
                const Icon = field.icon;
                return (
                  <div
                    key={field.key}
                    className="flex items-center gap-3 rounded-xl border border-sand/70 bg-cream-light/60 p-3.5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-white text-bronze">
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-navy/60">
                        {field.label}
                      </span>
                      <span className="text-base font-semibold text-navy">
                        {formatMetric(currentRecord[field.key], field)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {currentRecord?.notes ? (
            <p className="mt-4 rounded-xl border border-sand/60 bg-cream-light/40 px-3.5 py-2.5 text-xs text-navy/75">
              <strong className="text-bronze">Fit Note:</strong> {currentRecord.notes}
            </p>
          ) : null}
        </Card>

        {/* Measurement History Card */}
        <Card className="lg:col-span-4">
          <h2 className="font-serif text-2xl font-semibold text-navy">Measurement History</h2>
          <p className="mt-1 text-xs text-navy/60">
            Compare or restore earlier measurement profiles.
          </p>

          <div className="mt-4 divide-y divide-sand/60">
            {history.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between py-3.5">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-bronze" />
                  <div>
                    <p className="text-sm font-medium text-navy">{entry.date}</p>
                    {entry.isCurrent ? (
                      <div className="mt-0.5">
                        <StatusChip status="current" />
                      </div>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setInspectRecord(entry)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-bronze hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" /> View
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Add / Edit Measurements Modal */}
      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                {editingId ? 'Edit Latest Measurements' : 'Add New Measurements'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {MEASUREMENT_FIELDS.map((field) => (
                  <Input
                    key={field.key}
                    label={field.label}
                    suffix={field.cmUnit}
                    value={formState[field.key] || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, [field.key]: e.target.value })
                    }
                    required={field.key === 'height' || field.key === 'chest'}
                  />
                ))}
              </div>

              <Input
                label="Fit / Posture Notes (Optional)"
                placeholder="e.g., Slightly sloped right shoulder, prefers tapered waist"
                value={formState.notes || ''}
                onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
              />

              <div className="flex justify-end gap-2.5 border-t border-sand/70 pt-4">
                <Button variant="outline" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  <Check className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save New Snapshot'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* View Historical Snapshot Modal */}
      {inspectRecord ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <div className="flex items-center gap-2.5">
                <h3 className="font-serif text-2xl font-semibold text-navy">
                  Snapshot: {inspectRecord.date}
                </h3>
                {inspectRecord.isCurrent ? <StatusChip status="current" /> : null}
              </div>
              <button
                type="button"
                onClick={() => setInspectRecord(null)}
                className="rounded-lg p-1.5 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {MEASUREMENT_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="rounded-xl border border-sand/70 bg-white p-3 text-xs"
                >
                  <span className="text-navy/55">{field.label}</span>
                  <p className="mt-0.5 font-semibold text-navy">
                    {formatMetric(inspectRecord[field.key], field)}
                  </p>
                </div>
              ))}
            </div>

            {inspectRecord.notes ? (
              <p className="mt-4 text-xs text-navy/75">
                <strong className="text-bronze">Notes:</strong> {inspectRecord.notes}
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-2 border-t border-sand/70 pt-4">
              <Button variant="outline" size="sm" onClick={() => setInspectRecord(null)}>
                Close
              </Button>
              {!inspectRecord.isCurrent ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleMakeCurrent(inspectRecord.id)}
                >
                  Set as Current Profile
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Full Measurement Guide Modal */}
      {showGuide ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Measurement Guide</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1.5 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative my-4 flex items-center justify-center rounded-xl bg-white py-4 border border-sand/70">
              <svg
                viewBox="0 0 180 210"
                className="h-40 w-40 text-navy"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M74 18 C74 28, 106 28, 106 18" />
                <path d="M74 24 L38 42 L26 118 L46 122 L52 64 L52 190 L88 190 L88 128 L92 128 L92 190 L128 190 L128 64 L134 122 L154 118 L142 42 L106 24" />
                <line x1="40" y1="42" x2="140" y2="42" stroke="#AE6223" strokeDasharray="3 3" />
                <line x1="52" y1="74" x2="128" y2="74" stroke="#AE6223" strokeDasharray="3 3" />
                <line x1="54" y1="112" x2="126" y2="112" stroke="#AE6223" strokeDasharray="3 3" />
                <line x1="52" y1="150" x2="128" y2="150" stroke="#AE6223" strokeDasharray="3 3" />
              </svg>
              <div className="absolute right-4 top-5 space-y-3 text-[10px] font-semibold">
                <div className="rounded-full border border-gold/40 bg-gold-pale px-2 py-0.5 text-bronze">Shoulder</div>
                <div className="rounded-full border border-gold/40 bg-gold-pale px-2 py-0.5 text-bronze">Chest</div>
                <div className="rounded-full border border-gold/40 bg-gold-pale px-2 py-0.5 text-bronze">Waist</div>
                <div className="rounded-full border border-gold/40 bg-gold-pale px-2 py-0.5 text-bronze">Hips</div>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {GUIDE_TIPS.map((item) => (
                <div key={item.name} className="rounded-xl border border-sand/70 bg-white p-3.5">
                  <p className="text-xs font-semibold text-bronze">{item.name}</p>
                  <p className="mt-1 text-xs text-navy/75">{item.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
