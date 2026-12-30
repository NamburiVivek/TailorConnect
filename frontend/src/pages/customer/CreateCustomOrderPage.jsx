import { useEffect, useState } from 'react';
import { ArrowLeft, Check, FileText, Image as ImageIcon, Ruler, Scissors, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { submitCustomerQuotationRequest } from '../../services/adminService';
import {
  fetchPublicCategories,
  fetchPublicFabrics,
  fetchPublicProducts,
  getCollections,
  getDesignGallery,
  getFabrics,
} from '../../services/catalogService';
import {
  createCustomerOrder,
  createCustomerOrderApi,
  fetchMeasurementHistory,
  getMeasurementHistory,
  requestQuotationApi,
  uploadImageApi,
} from '../../services/customerService';

export function CreateCustomOrderPage() {
  const navigate = useNavigate();
  const { user, isFirebaseMode } = useAuth();
  const [collections, setCollections] = useState(() => (isFirebaseMode ? [] : getCollections()));
  const [designs, setDesigns] = useState(() => (isFirebaseMode ? [] : getDesignGallery()));
  const [fabrics, setFabrics] = useState(() => (isFirebaseMode ? [] : getFabrics()));
  const [latestMeasurement, setLatestMeasurement] = useState(() => {
    if (isFirebaseMode) return null;
    const list = getMeasurementHistory();
    return list.find((m) => m.isCurrent) || list[0] || null;
  });
  const [measurementsLoading, setMeasurementsLoading] = useState(isFirebaseMode);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPublicCategories()
      .then((list) => {
        setCollections(list);
        if (list[0]) setCategory((prev) => prev || list[0].name);
      })
      .catch(() => {});
    fetchPublicProducts()
      .then((list) => {
        setDesigns(list);
        if (list[0]) setDesignId((prev) => prev || list[0].id);
      })
      .catch(() => {});
    fetchPublicFabrics()
      .then((list) => {
        setFabrics(list);
        if (list[0]) setFabricId((prev) => prev || list[0].id);
      })
      .catch(() => {});
    fetchMeasurementHistory()
      .then((list) => {
        setLatestMeasurement(list.find((m) => m.isCurrent) || list[0] || null);
      })
      .catch(() => {})
      .finally(() => setMeasurementsLoading(false));
  }, [isFirebaseMode]);

  const [submitMode, setSubmitMode] = useState('order'); // 'order' | 'quote'
  const [quoteSent, setQuoteSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingRef, setUploadingRef] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [referenceImages, setReferenceImages] = useState([]);

  const [category, setCategory] = useState(() => collections[0]?.name || '');
  const [designId, setDesignId] = useState(() => designs[0]?.id || '');
  const [fabricId, setFabricId] = useState(() => fabrics[0]?.id || '');
  const [fit, setFit] = useState('Regular Fit');
  const [occasion, setOccasion] = useState('Formal');
  const [deliveryDate, setDeliveryDate] = useState('Within 14 Days');
  const [notes, setNotes] = useState('');

  const selectedCollection =
    collections.find((c) => c.name === category) || collections[0] || { name: category || 'Bespoke', startingPrice: 0 };
  const selectedDesign =
    designs.find((d) => d.id === designId) || designs[0] || { id: '', title: category || 'Custom Garment' };
  const selectedFabric =
    fabrics.find((f) => f.id === fabricId) || fabrics[0] || { id: '', name: 'Selected Fabric', pricePerMeter: 0 };

  const estimatedTotal = (Number(selectedCollection.startingPrice) || 0) + (Number(selectedFabric.pricePerMeter) || 0) * 2;

  const handleReferenceUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (!isFirebaseMode) {
      setReferenceImages((prev) => [
        ...prev.slice(0, 4),
        { url: URL.createObjectURL(file), name: file.name },
      ]);
      return;
    }
    setUploadingRef(true);
    try {
      const asset = await uploadImageApi(file, 'reference');
      setReferenceImages((prev) => [
        ...prev.slice(0, 4),
        { url: asset.url, publicId: asset.publicId, name: file.name },
      ]);
    } catch (err) {
      setErrorMsg(err.message || 'Could not upload reference image.');
    } finally {
      setUploadingRef(false);
    }
  };

  const MEASUREMENT_KEYS = ['height', 'weight', 'chest', 'waist', 'hips', 'shoulder', 'sleeveLength', 'neck'];
  const hasValidMeasurement = Boolean(
    latestMeasurement &&
      MEASUREMENT_KEYS.some((k) => String(latestMeasurement[k] || '').trim().length > 0)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (submitMode === 'order' && !hasValidMeasurement) {
      setErrorMsg('Please add your body measurements in My Measurements before placing a custom order.');
      return;
    }

    const unit = latestMeasurement?.unit || 'cm';
    const measurementSnapshot = {};
    if (latestMeasurement) {
      MEASUREMENT_KEYS.forEach((key) => {
        const val = String(latestMeasurement[key] || '').trim();
        if (!val) return;
        const suffix = key === 'weight' ? (unit === 'in' ? 'lbs' : 'kg') : unit;
        measurementSnapshot[key] = `${val} ${suffix}`;
      });
    }

    if (isFirebaseMode) {
      setSubmitting(true);
      try {
        if (submitMode === 'quote') {
          await requestQuotationApi({
            garment: selectedDesign.title,
            category,
            fabric: selectedFabric.name,
            deliveryDate,
            basePrice: selectedCollection.startingPrice,
            fabricRate: selectedFabric.pricePerMeter,
            notes,
            referenceImages,
          });
          setQuoteSent(true);
          return;
        }

        const created = await createCustomerOrderApi({
          garmentName: selectedDesign.title,
          category,
          designId: selectedDesign.id,
          designTitle: selectedDesign.title,
          fabricId: selectedFabric.id,
          fabric: selectedFabric.name,
          fit,
          occasion,
          deliveryDate,
          estimatedPrice: estimatedTotal,
          measurementDate: latestMeasurement?.date || 'Pending Studio Measurement',
          measurementsSnapshot: measurementSnapshot,
          referenceImages,
          notes,
        });
        navigate(`/account/orders/${created.id}`);
        return;
      } catch (err) {
        setErrorMsg(err.message || 'Could not submit your request.');
        return;
      } finally {
        setSubmitting(false);
      }
    }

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
      measurementsSnapshot: measurementSnapshot,
      referenceImages,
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
            <div
              className={`mt-3 rounded-xl border p-4 text-xs ${
                !measurementsLoading && !hasValidMeasurement
                  ? 'border-[#E6B3B3] bg-status-cancelled/60'
                  : 'border-sand/80 bg-cream-light/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                  <Ruler className="h-4 w-4 text-bronze" />
                  {measurementsLoading
                    ? 'Checking saved measurements...'
                    : hasValidMeasurement
                      ? `Current Profile (${latestMeasurement.date})`
                      : 'Measurements Required'}
                </span>
                <Link
                  to="/account/measurements"
                  className="font-semibold text-bronze hover:underline"
                >
                  {hasValidMeasurement ? 'Update Measurements' : 'Add Measurements Now →'}
                </Link>
              </div>
              {hasValidMeasurement ? (
                <p className="mt-2 text-navy/70">
                  {[
                    latestMeasurement.chest && `Chest ${latestMeasurement.chest}`,
                    latestMeasurement.waist && `Waist ${latestMeasurement.waist}`,
                    latestMeasurement.hips && `Hips ${latestMeasurement.hips}`,
                    latestMeasurement.shoulder && `Shoulder ${latestMeasurement.shoulder}`,
                    latestMeasurement.sleeveLength && `Sleeve ${latestMeasurement.sleeveLength}`,
                  ]
                    .filter(Boolean)
                    .join(' • ')}{' '}
                  ({latestMeasurement.unit || 'cm'})
                </p>
              ) : !measurementsLoading ? (
                <p className="mt-2 font-medium text-status-cancelled-text">
                  Custom orders cannot be placed without saved body measurements. Click &ldquo;Add Measurements Now&rdquo; to save your measurements first.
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

            <div className="mt-4 space-y-2">
              <span className="block text-xs font-semibold text-navy/80">
                Reference Design Image <span className="font-normal text-bronze">(Optional, max 5 MB)</span>
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-bronze">
                  <ImageIcon className="h-3.5 w-3.5 text-bronze" />
                  {uploadingRef ? 'Uploading...' : 'Attach Reference Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleReferenceUpload}
                    disabled={uploadingRef}
                    className="hidden"
                  />
                </label>
                {referenceImages.map((img, idx) => (
                  <span
                    key={`${img.url}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream-light px-2.5 py-1 text-[11px] text-navy"
                  >
                    <span className="max-w-[120px] truncate">{img.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setReferenceImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-navy/60 hover:text-navy"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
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

          {errorMsg ? (
            <div className="rounded-xl border border-[#E6B3B3] bg-status-cancelled p-3 text-xs font-medium text-status-cancelled-text">
              {errorMsg}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={
              submitting ||
              (submitMode === 'order' && (measurementsLoading || !hasValidMeasurement))
            }
          >
            <Check className="h-4 w-4" />
            {submitting
              ? 'Submitting...'
              : submitMode === 'order'
                ? 'Submit Custom Order'
                : 'Send Quotation Request'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
