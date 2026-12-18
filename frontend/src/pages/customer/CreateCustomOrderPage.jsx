import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Ruler, Scissors } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { getCollections, getDesignGallery, getFabrics } from '../../services/catalogService';
import { createCustomerOrder, getMeasurementHistory } from '../../services/customerService';

export function CreateCustomOrderPage() {
  const navigate = useNavigate();
  const collections = useMemo(() => getCollections(), []);
  const designs = useMemo(() => getDesignGallery(), []);
  const fabrics = useMemo(() => getFabrics(), []);
  const latestMeasurement = useMemo(() => {
    const list = getMeasurementHistory();
    return list.find((m) => m.isCurrent) || list[0] || null;
  }, []);

  const [category, setCategory] = useState(collections[0].name);
  const [designId, setDesignId] = useState(designs[0].id);
  const [fabricId, setFabricId] = useState(fabrics[0].id);
  const [fit, setFit] = useState('Regular Fit');
  const [occasion, setOccasion] = useState('Formal');
  const [notes, setNotes] = useState('');

  const selectedCollection = collections.find((c) => c.name === category) || collections[0];
  const selectedDesign = designs.find((d) => d.id === designId) || designs[0];
  const selectedFabric = fabrics.find((f) => f.id === fabricId) || fabrics[0];

  const estimatedTotal = selectedCollection.startingPrice + selectedFabric.pricePerMeter * 2;

  const handleSubmit = (e) => {
    e.preventDefault();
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

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/account/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Create Custom Order
        </h1>
        <p className="mt-1 text-sm text-navy/70">
          Select garment, design, fabric, and attach your saved measurements for tailor review.
        </p>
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
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="block">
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
                placeholder="Formal / Wedding / Festive"
              />
            </div>

            <div className="mt-4">
              <span className="mb-2 block text-xs font-semibold text-navy/80">Fit Preference</span>
              <div className="inline-flex rounded-xl border border-sand bg-cream-light p-1">
                {['Slim Fit', 'Regular Fit', 'Relaxed Fit'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFit(option)}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      fit === option ? 'bg-navy text-gold-light' : 'text-navy/70'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <Eyebrow>Step 3 • Measurements &amp; Notes</Eyebrow>
            <div className="mt-3 rounded-xl border border-sand/80 bg-cream-light/70 p-4 text-xs">
              <div className="flex items-center justify-between">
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
            <Scissors className="h-4 w-4 text-bronze" />
            <h2 className="font-serif text-2xl font-semibold text-navy">Order Summary</h2>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-navy/60">Garment</dt>
              <dd className="font-semibold text-navy">{category}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-navy/60">Design</dt>
              <dd className="font-semibold text-navy text-right">{selectedDesign.title}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-navy/60">Fabric</dt>
              <dd className="font-semibold text-navy text-right">{selectedFabric.name}</dd>
            </div>
            <div className="flex justify-between">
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
            <Check className="h-4 w-4" /> Submit Custom Order
          </Button>
        </Card>
      </form>
    </div>
  );
}
