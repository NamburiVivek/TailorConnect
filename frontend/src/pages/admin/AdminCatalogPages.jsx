import { useState } from 'react';
import { Copy, Plus, Sparkles, X } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { GARMENT_CATEGORIES } from '../../constants/tailoring';
import {
  getAdminFabrics,
  getAdminProducts,
  saveAdminFabrics,
  saveAdminProducts,
} from '../../services/adminService';

export function AdminProductsPage() {
  const [products, setProducts] = useState(() => getAdminProducts());
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: GARMENT_CATEGORIES[0].name,
    audience: 'Men',
    fabric: 'Super 120s Wool',
    price: 12500,
    days: '10 Days',
  });

  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const filtered = products.filter(
    (p) => categoryFilter === 'All' || p.category === categoryFilter
  );

  const togglePublish = (id) => {
    setProducts(
      saveAdminProducts(
        products.map((p) =>
          p.id === id ? { ...p, status: p.status === 'Active' ? 'Draft' : 'Active' } : p
        )
      )
    );
  };

  const handleDuplicate = (prod) => {
    const copy = {
      ...prod,
      id: `des-${Date.now()}`,
      title: `${prod.title} (Copy)`,
      status: 'Draft',
    };
    setProducts(saveAdminProducts([copy, ...products]));
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const created = {
      id: `des-${Date.now()}`,
      ...form,
      price: Number(form.price) || 0,
      occasion: 'Custom',
      colour: 'Midnight Navy',
      details: 'Custom tailored garment with selectable neckline, sleeve, and lining options.',
      status: 'Active',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'],
      swatch: 'from-[#071D2E] via-[#123650] to-[#00131E]',
    };
    setProducts(saveAdminProducts([created, ...products]));
    setAddOpen(false);
    setForm({ ...form, title: '' });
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
            Manage Men&apos;s &amp; Women&apos;s garment designs, customisation options, and publishing status.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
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
              <p className="mt-2 font-serif text-lg font-semibold text-navy">
                ₹{Number(prod.price).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3">
              <Button variant="outline" size="sm" onClick={() => togglePublish(prod.id)}>
                {prod.status === 'Active' ? 'Unpublish' : 'Publish'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDuplicate(prod)}>
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {addOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Add Product / Design</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <Input
                label="Design Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">Category</span>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                >
                  {GARMENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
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
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Design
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
  const [fabrics, setFabrics] = useState(() => getAdminFabrics());
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    material: 'Cotton',
    origin: 'Fine Loom',
    pricePerMeter: 1500,
    weight: '150 GSM',
  });

  const toggleAvailability = (id) => {
    setFabrics(
      saveAdminFabrics(
        fabrics.map((f) =>
          f.id === id
            ? { ...f, availability: f.availability === 'In Stock' ? 'Limited' : 'In Stock' }
            : f
        )
      )
    );
  };

  const handleAdd = (e) => {
    e.preventDefault();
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
