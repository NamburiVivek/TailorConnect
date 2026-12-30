import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Search, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { fetchPublicFabrics, getFabrics } from '../../services/catalogService';

export function FabricsPage() {
  const { isFirebaseMode } = useAuth();
  const [fabrics, setFabrics] = useState(() => (isFirebaseMode ? [] : getFabrics()));
  const navigate = useNavigate();
  const location = useLocation();
  const inPortal = location.pathname.startsWith('/account');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPublicFabrics().then((items) => setFabrics(items));
  }, [isFirebaseMode]);

  const [material, setMaterial] = useState('All');
  const [availability, setAvailability] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedColours, setSelectedColours] = useState({});

  const materials = useMemo(
    () => ['All', ...new Set(fabrics.map((f) => f.material))],
    [fabrics]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fabrics.filter((item) => {
      const matchMat = material === 'All' || item.material === material;
      const matchAvail = availability === 'All' || item.availability === availability;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.origin.toLowerCase().includes(q) ||
        item.compatibleGarments.some((g) => g.toLowerCase().includes(q));
      return matchMat && matchAvail && matchQuery;
    });
  }, [fabrics, material, availability, query]);

  return (
    <div className={inPortal ? 'space-y-6' : ''}>
      {/* Header */}
      {inPortal ? (
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Fabric Collection
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Explore breathable Egyptian cottons, European linens, Italian Merino wools, handloom silks, and evening velvets.
          </p>
        </div>
      ) : (
        <section className="bg-navy py-12 text-white sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Eyebrow light>Curated Cloth Library</Eyebrow>
            <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
              Fabric Collection
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75">
              Explore breathable Egyptian cottons, European linens, Italian Merino wools, handloom
              silks, and evening velvets—each paired with compatible garment styles.
            </p>
          </div>
        </section>
      )}

      <section className={inPortal ? 'space-y-6' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8'}>
        {/* Toolbar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1.5">
            {materials.map((mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setMaterial(mat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  material === mat
                    ? 'bg-navy text-gold-light'
                    : 'bg-cream-light text-navy/75 hover:text-navy'
                }`}
              >
                {mat}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bronze" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search fabric or garment..."
                className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-9 pr-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:bg-white focus:outline-none sm:w-56"
              />
            </div>

            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              aria-label="Filter availability"
              className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
            >
              <option value="All">Stock: All</option>
              <option value="In Stock">In Stock</option>
              <option value="Limited">Limited Bolts</option>
            </select>
          </div>
        </div>

        {/* Fabric Cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((fabric) => {
            const activeColour = selectedColours[fabric.id] || fabric.colours[0];
            return (
              <Card
                key={fabric.id}
                padding="p-0"
                className="flex flex-col justify-between overflow-hidden transition hover:-translate-y-1 hover:border-gold"
              >
                <div>
                  {/* Live Fabric Swatch Preview */}
                  <div
                    className="relative h-36 p-5 text-white transition-colors"
                    style={{
                      backgroundColor: activeColour.hex,
                      backgroundImage:
                        'repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0, rgba(255,255,255,0.05) 2px, transparent 2px, transparent 8px)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-navy/65 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                        {fabric.material}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          fabric.availability === 'In Stock'
                            ? 'bg-status-completed text-status-completed-text'
                            : 'bg-status-stitching text-status-stitching-text'
                        }`}
                      >
                        {fabric.availability}
                      </span>
                    </div>
                    <p
                      className={`mt-6 text-xs font-semibold ${
                        activeColour.name === 'Crisp Ivory' || activeColour.name === 'Champagne'
                          ? 'text-navy'
                          : 'text-white/90'
                      }`}
                    >
                      Viewing Shade: {activeColour.name}
                    </p>
                  </div>

                  <div className="space-y-4 p-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-bronze">
                        {fabric.origin} • {fabric.weight}
                      </p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-navy">
                        {fabric.name}
                      </h2>
                    </div>

                    {/* Interactive Colour Selector */}
                    <div>
                      <p className="mb-2 text-xs font-semibold text-navy/70">Available Shades</p>
                      <div className="flex flex-wrap gap-2">
                        {fabric.colours.map((col) => {
                          const isSelected = activeColour.name === col.name;
                          return (
                            <button
                              key={col.name}
                              type="button"
                              onClick={() =>
                                setSelectedColours((prev) => ({ ...prev, [fabric.id]: col }))
                              }
                              title={col.name}
                              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
                                isSelected ? 'border-gold ring-2 ring-gold/40 scale-105' : 'border-sand'
                              }`}
                              style={{ backgroundColor: col.hex }}
                            >
                              {isSelected ? (
                                <Check
                                  className={`h-3.5 w-3.5 ${
                                    col.name === 'Crisp Ivory' || col.name === 'Champagne'
                                      ? 'text-navy'
                                      : 'text-white'
                                  }`}
                                  strokeWidth={3}
                                />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-navy/55">
                        Best Paired With
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {fabric.compatibleGarments.map((garment) => (
                          <span
                            key={garment}
                            className="rounded-full border border-sand bg-cream-light px-2.5 py-0.5 text-[11px] font-medium text-navy/80"
                          >
                            {garment}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] text-navy/60">Care: {fabric.care}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-sand/70 bg-cream-light/50 px-5 py-3.5">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-navy/55">
                      Fabric Rate
                    </span>
                    <span className="font-serif text-xl font-semibold text-navy">
                      ₹{fabric.pricePerMeter.toLocaleString('en-IN')}{' '}
                      <span className="font-sans text-xs font-normal text-navy/60">/ meter</span>
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(inPortal ? '/account/collections' : '/collections')}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-bronze" /> Pair Garment{' '}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
