import { useEffect, useState } from 'react';
import { Check, Copy, Edit3, Plus, Sparkles, X } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { GARMENT_CATEGORIES } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminFabricApi,
  createAdminProductApi,
  duplicateAdminProductApi,
  fetchAdminFabricsApi,
  fetchAdminProductsApi,
  getAdminFabrics,
  getAdminProducts,
  saveAdminFabrics,
  saveAdminProducts,
  updateAdminFabricApi,
  updateAdminProductApi,
} from '../../services/adminService';
import { uploadImageApi } from '../../services/customerService';

const CUSTOMISATION_KEYS = [
  'Neckline / Collar',
  'Sleeve Style',
  'Back Cutout / Vent',
  'Waist Fitting',
  'Length & Flare',
  'Embroidery',
  'Lining',
  'Closures & Buttons',
  'Dupatta / Stole',
];

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'];

export function AdminProductsPage() {
  const { isFirebaseMode } = useAuth();
  const [products, setProducts] = useState(() => (isFirebaseMode ? [] : getAdminProducts()));
  const [allFabrics, setAllFabrics] = useState(() => (isFirebaseMode ? [] : getAdminFabrics()));
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminProductsApi().then(setProducts).catch(() => {});
    fetchAdminFabricsApi().then(setAllFabrics).catch(() => {});
  }, [isFirebaseMode]);

  const [form, setForm] = useState({
    title: '',
    category: GARMENT_CATEGORIES[0].name,
    audience: 'Men',
    fabric: 'Super 120s Wool',
    price: 12500,
    days: '10 Days',
    details: '',
    sizes: ALL_SIZES,
    customisationOptions: ['Neckline / Collar', 'Sleeve Style', 'Lining', 'Closures & Buttons'],
    linkedFabrics: ['Vitale Super 120s Merino Wool'],
  });

  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const filtered = products.filter(
    (p) => categoryFilter === 'All' || p.category === categoryFilter
  );

  const togglePublish = async (id) => {
    const target = products.find((p) => p.id === id);
    const nextStatus = target?.status === 'Active' ? 'Draft' : 'Active';
    if (isFirebaseMode) {
      const updated = await updateAdminProductApi(id, { status: nextStatus });
      setProducts(products.map((p) => (p.id === id ? updated : p)));
      return;
    }
    setProducts(
      saveAdminProducts(
        products.map((p) =>
          p.id === id ? { ...p, status: nextStatus } : p
        )
      )
    );
  };

  const handleDuplicate = async (prod) => {
    if (isFirebaseMode) {
      const copy = await duplicateAdminProductApi(prod.id);
      setProducts([copy, ...products]);
      return;
    }
    const copy = {
      ...prod,
      id: `des-${Date.now()}`,
      title: `${prod.title} (Copy)`,
      status: 'Draft',
    };
    setProducts(saveAdminProducts([copy, ...products]));
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      title: '',
      category: GARMENT_CATEGORIES[0].name,
      audience: 'Men',
      fabric: allFabrics[0]?.name || 'Super 120s Wool',
      price: 12500,
      days: '10 Days',
      details: 'Custom tailored garment with selectable neckline, sleeve, and lining options.',
      sizes: ALL_SIZES,
      customisationOptions: ['Neckline / Collar', 'Sleeve Style', 'Lining', 'Closures & Buttons'],
      linkedFabrics: allFabrics[0] ? [allFabrics[0].name] : [],
    });
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setEditingId(prod.id);
    setForm({
      title: prod.title || '',
      category: prod.category || GARMENT_CATEGORIES[0].name,
      audience: prod.audience || 'Men',
      fabric: prod.fabric || '',
      price: prod.price || 0,
      days: prod.days || '10 Days',
      details: prod.details || '',
      sizes: prod.sizes || ALL_SIZES,
      customisationOptions: prod.customisationOptions || ['Neckline / Collar', 'Sleeve Style', 'Lining'],
      linkedFabrics: prod.linkedFabrics || [prod.fabric].filter(Boolean),
    });
    setModalOpen(true);
  };

  const toggleArrayValue = (field, value) => {
    setForm((prev) => {
      const current = prev[field] || [];
      return {
        ...prev,
        [field]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price) || 0,
      fabric: form.linkedFabrics[0] || form.fabric,
    };

    if (isFirebaseMode) {
      if (editingId) {
        const updated = await updateAdminProductApi(editingId, payload);
        setProducts(products.map((p) => (p.id === editingId ? updated : p)));
      } else {
        const created = await createAdminProductApi({
          ...payload,
          occasion: 'Custom',
          colour: 'Midnight Navy',
          status: 'Active',
          swatch: 'from-[#071D2E] via-[#123650] to-[#00131E]',
        });
        setProducts([created, ...products]);
      }
      setModalOpen(false);
      return;
    }

    if (editingId) {
      setProducts(
        saveAdminProducts(
          products.map((p) => (p.id === editingId ? { ...p, ...payload } : p))
        )
      );
    } else {
      const created = {
        id: `des-${Date.now()}`,
        ...payload,
        occasion: 'Custom',
        colour: 'Midnight Navy',
        status: 'Active',
        swatch: 'from-[#071D2E] via-[#123650] to-[#00131E]',
      };
      setProducts(saveAdminProducts([created, ...products]));
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Catalog Management</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Products &amp; Designs
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Manage Men&apos;s &amp; Women&apos;s designs, customisation builders, linked fabrics, and sizes.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={openAddModal}>
          <Plus className="h-4 w-4" /> Add Design
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoryFilter(c)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              categoryFilter === c ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((prod) => (
          <Card key={prod.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-cream-card px-2.5 py-0.5 font-semibold text-bronze">
                  {prod.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    prod.status === 'Active'
                      ? 'bg-status-completed text-status-completed-text'
                      : 'bg-status-stitching text-status-stitching-text'
                  }`}
                >
                  {prod.status}
                </span>
              </div>
              <h2 className="mt-3 font-serif text-xl font-semibold text-navy">{prod.title}</h2>
              <p className="mt-1 text-xs text-navy/65">
                {prod.audience} • {prod.fabric} • {prod.days}
              </p>
              {prod.customisationOptions?.length ? (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {prod.customisationOptions.slice(0, 3).map((opt) => (
                    <span
                      key={opt}
                      className="rounded-full border border-sand bg-cream-light px-2 py-0.5 text-[10px] font-medium text-navy/75"
                    >
                      {opt}
                    </span>
                  ))}
                  {prod.customisationOptions.length > 3 ? (
                    <span className="text-[10px] font-semibold text-bronze">
                      +{prod.customisationOptions.length - 3}
                    </span>
                  ) : null}
                </div>
              ) : null}
              <p className="mt-3 font-serif text-lg font-semibold text-navy">
                ₹{Number(prod.price).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand/60 pt-3">
              <div className="flex gap-1.5">
                <Button variant="outline" size="sm" onClick={() => openEditModal(prod)}>
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => togglePublish(prod.id)}>
                  {prod.status === 'Active' ? 'Unpublish' : 'Publish'}
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleDuplicate(prod)}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add / Edit Product + Customisation Builder Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                {editingId ? 'Edit Product & Customisations' : 'Add Product / Design'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <Input
                label="Design Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1.5 block font-semibold text-navy/80">Category</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 font-semibold text-navy"
                  >
                    {GARMENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <Input
                  label="Starting Price (₹)"
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
                <Input
                  label="Stitching Time"
                  value={form.days}
                  onChange={(e) => setForm({ ...form, days: e.target.value })}
                />
              </div>

              <label className="block">
                <span className="mb-1.5 block font-semibold text-navy/80">Description</span>
                <textarea
                  rows={2}
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-white p-2.5 text-xs text-navy"
                />
              </label>

              {isFirebaseMode ? (
                <div>
                  <span className="mb-1.5 block font-semibold text-navy/80">
                    Product Image (Cloudinary)
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-bronze">
                      {uploadingImg ? 'Uploading...' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingImg}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingImg(true);
                          try {
                            const asset = await uploadImageApi(file, 'product');
                            setForm((prev) => ({
                              ...prev,
                              imageUrl: asset.url,
                              imagePublicId: asset.publicId,
                            }));
                          } finally {
                            setUploadingImg(false);
                          }
                        }}
                      />
                    </label>
                    {form.imageUrl ? (
                      <span className="truncate text-[11px] text-status-completed-text">
                        Image attached
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Sizes */}
              <div>
                <p className="mb-1.5 font-semibold text-navy/80">Available Sizes</p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SIZES.map((sz) => {
                    const active = form.sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleArrayValue('sizes', sz)}
                        className={`rounded-lg border px-2.5 py-1 font-semibold ${
                          active
                            ? 'border-navy bg-navy text-gold-light'
                            : 'border-sand bg-white text-navy/70'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Customisation Options Builder */}
              <div>
                <p className="mb-1.5 font-semibold text-navy/80">
                  Customisation Options (Selectable by Customer)
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {CUSTOMISATION_KEYS.map((opt) => {
                    const active = form.customisationOptions.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleArrayValue('customisationOptions', opt)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left font-semibold ${
                          active
                            ? 'border-gold bg-gold-pale text-navy'
                            : 'border-sand bg-white text-navy/70'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            active ? 'border-navy bg-navy text-white' : 'border-sand'
                          }`}
                        >
                          {active ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <span className="truncate">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Linked Fabrics Multi-Select */}
              <div>
                <p className="mb-1.5 font-semibold text-navy/80">
                  Linked Fabrics (Shown During Customer Customisation)
                </p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {allFabrics.map((fab) => {
                    const active = form.linkedFabrics.includes(fab.name);
                    return (
                      <button
                        key={fab.id}
                        type="button"
                        onClick={() => toggleArrayValue('linkedFabrics', fab.name)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left font-semibold ${
                          active
                            ? 'border-navy bg-navy text-gold-light'
                            : 'border-sand bg-white text-navy/75'
                        }`}
                      >
                        <span className="truncate">{fab.name}</span>
                        <span className="ml-2 shrink-0 text-[10px] opacity-80">
                          ₹{fab.pricePerMeter}/m
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-sand/70 pt-3">
                <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingId ? 'Save Changes' : 'Save Design'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminFabricsPage() {
  const { isFirebaseMode } = useAuth();
  const [fabrics, setFabrics] = useState(() => (isFirebaseMode ? [] : getAdminFabrics()));
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    material: 'Cotton',
    origin: 'Fine Loom',
    pricePerMeter: 1500,
    weight: '150 GSM',
  });

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminFabricsApi().then(setFabrics).catch(() => {});
  }, [isFirebaseMode]);

  const toggleAvailability = async (id) => {
    const target = fabrics.find((f) => f.id === id);
    const nextAvail = target?.availability === 'In Stock' ? 'Limited' : 'In Stock';
    if (isFirebaseMode) {
      const updated = await updateAdminFabricApi(id, { availability: nextAvail });
      setFabrics(fabrics.map((f) => (f.id === id ? updated : f)));
      return;
    }
    setFabrics(
      saveAdminFabrics(
        fabrics.map((f) =>
          f.id === id
            ? { ...f, availability: nextAvail }
            : f
        )
      )
    );
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const created = await createAdminFabricApi({
        ...form,
        pricePerMeter: Number(form.pricePerMeter) || 0,
        availability: 'In Stock',
        colours: [{ name: 'Midnight Navy', hex: '#0C2338' }],
        compatibleGarments: ['Suits & Blazers', 'Tailored Shirts'],
        care: 'Dry clean recommended',
      });
      setFabrics([created, ...fabrics]);
      setAddOpen(false);
      setForm({ ...form, name: '' });
      return;
    }
    const created = {
      id: `fab-${Date.now()}`,
      ...form,
      pricePerMeter: Number(form.pricePerMeter) || 0,
      availability: 'In Stock',
      colours: [{ name: 'Midnight Navy', hex: '#0C2338' }],
      compatibleGarments: ['Suits & Blazers', 'Tailored Shirts'],
      care: 'Dry clean recommended',
    };
    setFabrics(saveAdminFabrics([created, ...fabrics]));
    setAddOpen(false);
    setForm({ ...form, name: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Cloth Library</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Fabric Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Maintain fabric bolts, per-meter pricing, shades, and storefront availability.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Fabric
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {fabrics.map((fab) => (
          <Card key={fab.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-bronze">
                  <Sparkles className="h-3.5 w-3.5" /> {fab.material}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    fab.availability === 'In Stock'
                      ? 'bg-status-completed text-status-completed-text'
                      : 'bg-status-stitching text-status-stitching-text'
                  }`}
                >
                  {fab.availability}
                </span>
              </div>
              <h2 className="mt-2 font-serif text-xl font-semibold text-navy">{fab.name}</h2>
              <p className="mt-1 text-xs text-navy/65">
                {fab.origin} • {fab.weight}
              </p>
              <div className="mt-3 flex gap-1.5">
                {fab.colours.map((c) => (
                  <span
                    key={c.name}
                    title={c.name}
                    className="h-5 w-5 rounded-full border border-sand"
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3">
              <span className="font-serif text-lg font-semibold text-navy">
                ₹{fab.pricePerMeter.toLocaleString('en-IN')}/m
              </span>
              <Button variant="outline" size="sm" onClick={() => toggleAvailability(fab.id)}>
                Toggle Stock
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {addOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Add New Fabric</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="mt-4 space-y-3.5">
              <Input
                label="Fabric Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Material"
                  value={form.material}
                  onChange={(e) => setForm({ ...form, material: e.target.value })}
                />
                <Input
                  label="Price / Meter (₹)"
                  type="number"
                  value={form.pricePerMeter}
                  onChange={(e) => setForm({ ...form, pricePerMeter: e.target.value })}
                />
              </div>
              <Input
                label="Mill / Origin & Weight"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Fabric
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
