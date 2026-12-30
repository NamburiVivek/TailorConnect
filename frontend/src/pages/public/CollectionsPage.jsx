import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Clock, Scissors, Search, Sparkles, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { fetchPublicCategories, getCollections } from '../../services/catalogService';

export function CollectionsPage() {
  const { isAuthenticated, role, isFirebaseMode } = useAuth();
  const [collections, setCollections] = useState(() => (isFirebaseMode ? [] : getCollections()));
  const navigate = useNavigate();
  const location = useLocation();
  const inPortal = location.pathname.startsWith('/account');
  const galleryPath = inPortal ? '/account/design-gallery' : '/design-gallery';
  const fabricsPath = inPortal ? '/account/fabrics' : '/fabrics';

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPublicCategories().then((items) => setCollections(items));
  }, [isFirebaseMode]);

  const [audience, setAudience] = useState('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedCollection, setSelectedCollection] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = collections.filter((item) => {
      const matchAudience = audience === 'All' || item.audience === audience;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.fabrics.some((f) => f.toLowerCase().includes(q));
      return matchAudience && matchQuery;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.startingPrice - b.startingPrice);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.startingPrice - a.startingPrice);
    }
    return list;
  }, [collections, audience, query, sortBy]);

  const startOrderTarget =
    isAuthenticated && role === 'customer' ? '/account/appointments/book' : '/register';

  return (
    <div className={inPortal ? 'space-y-6' : ''}>
      {/* Header Banner */}
      {inPortal ? (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Eyebrow>Customer Portal</Eyebrow>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
              Garment Collections
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Made-to-measure garments tailored across Men&apos;s, Women&apos;s, and Unisex silhouettes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={galleryPath}>
              <Button variant="outline" size="sm">
                Browse Design Gallery
              </Button>
            </Link>
            <Link to={fabricsPath}>
              <Button variant="gold" size="sm">
                Explore Fabrics
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <section className="bg-navy py-12 text-white sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Eyebrow light>Bespoke Wardrobe</Eyebrow>
            <div className="mt-2 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <h1 className="font-serif text-4xl font-semibold sm:text-5xl">
                  Garment Collections
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-white/75">
                  Made-to-measure garments tailored across Men&apos;s, Women&apos;s, and Unisex
                  silhouettes—each paired with curated fabrics and personal customisations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link to={galleryPath}>
                  <Button variant="darkOutline" size="sm">
                    Browse Design Gallery
                  </Button>
                </Link>
                <Link to={fabricsPath}>
                  <Button variant="gold" size="sm">
                    Explore Fabrics
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter Toolbar */}
      <section className={inPortal ? 'space-y-6' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8'}>
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Men', 'Women', 'Unisex'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAudience(tab)}
                className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                  audience === tab
                    ? 'bg-navy text-gold-light shadow-sm'
                    : 'bg-cream-light text-navy/75 hover:text-navy'
                }`}
              >
                {tab === 'All' ? 'All Collections' : tab}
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
                placeholder="Search garments or fabrics..."
                className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-9 pr-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:bg-white focus:outline-none sm:w-64"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort collections"
              className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Collection Cards */}
        {filtered.length === 0 ? (
          <Card className="mt-8 text-center">
            <p className="font-serif text-xl font-semibold text-navy">No matching collections</p>
            <p className="mt-1 text-xs text-navy/65">
              Try clearing your search filter or switching audience tabs.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setAudience('All');
                setQuery('');
              }}
            >
              Reset Filters
            </Button>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <Card
                key={item.id}
                padding="p-0"
                className="flex flex-col justify-between overflow-hidden transition hover:-translate-y-1 hover:border-gold"
              >
                <div>
                  <div className="relative h-48 overflow-hidden bg-navy p-5 text-white">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    ) : null}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,19,30,0.28) 0%, rgba(0,19,30,0.4) 45%, rgba(0,19,30,0.92) 100%)',
                      }}
                    />
                    <div className="relative flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="rounded-full border border-white/25 bg-navy/60 px-2.5 py-0.5 font-semibold backdrop-blur-sm">
                          {item.audience}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-navy/55 px-2.5 py-0.5 text-gold-light backdrop-blur-sm">
                          <Clock className="h-3.5 w-3.5" />
                          {item.stitchingDays}
                        </span>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-widest text-gold-light">
                          {item.categoryTag}
                        </p>
                        <h2 className="mt-0.5 font-serif text-2xl font-semibold">{item.name}</h2>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-5">
                    <p className="text-xs leading-relaxed text-navy/75">{item.description}</p>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-bronze">
                        Recommended Fabrics
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {item.fabrics.map((fab) => (
                          <span
                            key={fab}
                            className="rounded-full border border-sand bg-cream-light px-2.5 py-0.5 text-[11px] font-medium text-navy/80"
                          >
                            {fab}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-sand/70 bg-cream-light/50 px-5 py-3.5">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-navy/55">
                      Starting From
                    </span>
                    <span className="font-serif text-xl font-semibold text-navy">
                      ₹{item.startingPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setSelectedCollection(item)}
                  >
                    Customise <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Collection Customisation Modal */}
      {selectedCollection ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gold/30 bg-cream-light shadow-elevated">
            <div className={`relative bg-gradient-to-br ${selectedCollection.swatch} p-6 text-white`}>
              <button
                type="button"
                onClick={() => setSelectedCollection(null)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full bg-navy/50 p-1.5 text-white hover:bg-navy"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-light">
                {selectedCollection.audience} • {selectedCollection.stitchingDays}
              </p>
              <h3 className="mt-1 font-serif text-3xl font-semibold">{selectedCollection.name}</h3>
            </div>

            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-navy/80">
                {selectedCollection.description}
              </p>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-bronze">
                  <Scissors className="h-3.5 w-3.5" /> Available Tailoring Customisations
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {selectedCollection.customisations.map((opt) => (
                    <div
                      key={opt}
                      className="flex items-center gap-2 rounded-xl border border-sand bg-white px-3 py-2 text-xs font-medium text-navy"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-bronze" />
                      <span>{opt}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-sand/70 pt-4">
                <div>
                  <span className="block text-[11px] text-navy/60">Starting Price</span>
                  <span className="font-serif text-2xl font-semibold text-navy">
                    ₹{selectedCollection.startingPrice.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedCollection(null);
                      navigate(galleryPath);
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-bronze" /> View Looks
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setSelectedCollection(null);
                      navigate(startOrderTarget);
                    }}
                  >
                    Book Fitting
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
