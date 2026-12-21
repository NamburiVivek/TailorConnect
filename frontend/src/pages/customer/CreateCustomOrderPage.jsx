import { useMemo, useState } from 'react';
import { ArrowLeft, Check, FileText, Ruler, Scissors } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { submitCustomerQuotationRequest } from '../../services/adminService';
import { getCollections, getDesignGallery, getFabrics } from '../../services/catalogService';
import { createCustomerOrder, getMeasurementHistory } from '../../services/customerService';

export function CreateCustomOrderPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const collections = useMemo(() => getCollections(), []);
  const designs = useMemo(() => getDesignGallery(), []);
  const fabrics = useMemo(() => getFabrics(), []);
  const latestMeasurement = useMemo(() => {
    const list = getMeasurementHistory();
    return list.find((m) => m.isCurrent) || list[0] || null;
  }, []);

  const [submitMode, setSubmitMode] = useState('order'); // 'order' | 'quote'
  const [quoteSent, setQuoteSent] = useState(false);

  const [category, setCategory] = useState(collections[0].name);
  const [designId, setDesignId] = useState(designs[0].id);
  const [fabricId, setFabricId] = useState(fabrics[0].id);
  const [fit, setFit] = useState('Regular Fit');
  const [occasion, setOccasion] = useState('Formal');
  const [deliveryDate, setDeliveryDate] = useState('Within 14 Days');
  const [notes, setNotes] = useState('');

  const selectedCollection = collections.find((c) => c.name === category) || collections[0];
  const selectedDesign = designs.find((d) => d.id === designId) || designs[0];
  const selectedFabric = fabrics.find((f) => f.id === fabricId) || fabrics[0];

  const estimatedTotal = selectedCollection.startingPrice + selectedFabric.pricePerMeter * 2;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitMode === 'quote') {
      submitCustomerQuotationRequest({
        customerName: user?.name || 'Customer',
        garment: selectedDesign.title,
        fabric: selectedFabric.name,
        deliveryDate,
        basePrice: selectedCollection.startingPrice,
        fabricRate: selectedFabric.pricePerMeter,
      });
      setQuoteSent(true);
      return;
    }

    const created = createCustomerOrder({
      garmentName: `${selectedDesign.title}`,
      category,
      price: estimatedTotal,
      fabric: selectedFabric.name,
      fit,
      occasion,
      designTitle: selectedDesign.title,
      measurementDate: latestMeasurement?.date || 'Pending Studio Measurement',
      measurementsSnapshot: latestMeasurement
        ? {
            chest: `${latestMeasurement.chest} ${latestMeasurement.unit}`,
            waist: `${latestMeasurement.waist} ${latestMeasurement.unit}`,
            hips: `${latestMeasurement.hips} ${latestMeasurement.unit}`,
            shoulder: `${latestMeasurement.shoulder} ${latestMeasurement.unit}`,
            sleeveLength: `${latestMeasurement.sleeveLength} ${latestMeasurement.unit}`,
            neck: `${latestMeasurement.neck} ${latestMeasurement.unit}`,
          }
        : { status: 'To be measured at studio' },
      messages: notes.trim()
        ? [{ sender: 'Customer', text: notes.trim(), time: 'Just now' }]
        : [],
    });
    navigate(`/account/orders/${created.id}`);
  };

  if (quoteSent) {
    return (
      <Card className="mx-auto max-w-xl py-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-completed text-status-completed-text">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-navy">
          Quotation Request Sent
        </h1>
        <p className="text-xs leading-relaxed text-navy/70">
          Your bespoke specification for <strong>{selectedDesign.title}</strong> ({selectedFabric.name})
          has been sent to our master tailor for an itemised quote.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button variant="outline" size="sm" onClick={() => setQuoteSent(false)}>
            Submit Another Request
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/account/orders')}>
            Back to My Orders
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            {submitMode === 'order' ? 'Create Custom Order' : 'Request Bespoke Quotation'}
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Select garment, design, fabric, and attach your saved measurements for tailor review.
          </p>
        </div>

        <div className="inline-flex w-full rounded-xl border border-sand bg-white p-1 shadow-sm sm:w-auto">
          <button
            type="button"
            onClick={() => setSubmitMode('order')}
            className={`flex-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:flex-none ${
              submitMode === 'order' ? 'bg-navy text-gold-light' : 'text-navy/70'
            }`}
          >
            Place Custom Order
          </button>
          <button
            type="button"
            onClick={() => setSubmitMode('quote')}
            className={`flex-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:flex-none ${
              submitMode === 'quote' ? 'bg-navy text-gold-light' : 'text-navy/70'
            }`}
          >
            Request Quotation
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-6 lg:col-span-8">
          <div>
            <Eyebrow>Step 1 • Garment &amp; Design</Eyebrow>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                  Garment Category
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream-light/60 px-3.5 py-2.5 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} ({c.audience}) — From ₹{c.startingPrice.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                  Reference Design
                </span>
                <select
                  value={designId}
                  onChange={(e) => setDesignId(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream-light/60 px-3.5 py-2.5 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
                >
                  {designs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.audience})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div>
            <Eyebrow>Step 2 • Fabric &amp; Fit</Eyebrow>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                  Select Fabric
                </span>
                <select
                  value={fabricId}
                  onChange={(e) => setFabricId(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream-light/60 px-3.5 py-2.5 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
                >
                  {fabrics.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (₹{f.pricePerMeter}/m)
                    </option>
                  ))}
                </select>
              </label>

              <Input
                label="Occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="Formal / Wedding"
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-2 block text-xs font-semibold text-navy/80">Fit Preference</span>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-sand bg-cream-light p-1">
                  {['Slim Fit', 'Regular Fit', 'Relaxed Fit'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFit(option)}
                      className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                        fit === option ? 'bg-navy text-gold-light' : 'text-navy/70'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Target Delivery / Event Date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                placeholder="e.g., 28 Dec 2026"
              />
            </div>
          </div>

          <div>
            <Eyebrow>Step 3 • Measurements &amp; Notes</Eyebrow>
            <div className="mt-3 rounded-xl border border-sand/80 bg-cream-light/70 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                  <Ruler className="h-4 w-4 text-bronze" />
                  {latestMeasurement
                    ? `Current Profile (${latestMeasurement.date})`
                    : 'No saved measurements'}
                </span>
                <Link
                  to="/account/measurements"
                  className="font-semibold text-bronze hover:underline"
                >
                  Update Measurements
                </Link>
              </div>
              {latestMeasurement ? (
                <p className="mt-2 text-navy/70">
                  Chest {latestMeasurement.chest} • Waist {latestMeasurement.waist} • Hips{' '}
                  {latestMeasurement.hips} • Shoulder {latestMeasurement.shoulder} • Sleeve{' '}
                  {latestMeasurement.sleeveLength} ({latestMeasurement.unit})
                </p>
              ) : null}
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                Customisation &amp; Styling Notes
              </span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Collar style, sleeve length, embroidery details, or target delivery date..."
                className="w-full rounded-xl border border-sand bg-cream-light/60 p-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:bg-white focus:outline-none"
              />
            </label>
          </div>
        </Card>

        <Card className="h-fit space-y-5 lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-sand/60 pb-3">
            {submitMode === 'order' ? (
              <Scissors className="h-4 w-4 text-bronze" />
            ) : (
              <FileText className="h-4 w-4 text-bronze" />
            )}
            <h2 className="font-serif text-2xl font-semibold text-navy">
              {submitMode === 'order' ? 'Order Summary' : 'Quotation Summary'}
            </h2>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-navy/60">Garment</dt>
              <dd className="text-right font-semibold text-navy">{category}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-navy/60">Design</dt>
              <dd className="text-right font-semibold text-navy">{selectedDesign.title}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-navy/60">Fabric</dt>
              <dd className="text-right font-semibold text-navy">{selectedFabric.name}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-navy/60">Fit</dt>
              <dd className="font-semibold text-navy">{fit}</dd>
            </div>
          </dl>

          <div className="rounded-xl bg-cream p-4">
            <span className="block text-[11px] uppercase tracking-wider text-navy/60">
              Estimated Quote (Confirmed by Tailor)
            </span>
            <span className="font-serif text-3xl font-semibold text-navy">
              ₹{estimatedTotal.toLocaleString('en-IN')}
            </span>
          </div>

          <Button type="submit" variant="primary" className="w-full">
            <Check className="h-4 w-4" />
            {submitMode === 'order' ? 'Submit Custom Order' : 'Send Quotation Request'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
