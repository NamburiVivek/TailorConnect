import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Clock, Eye, Heart, Search, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  fetchPublicProducts,
  getDesignGallery,
  loadFavouriteIds,
  syncToggleFavouriteId,
} from '../../services/catalogService';

export function DesignGalleryPage() {
  const { isAuthenticated, role, user, isFirebaseMode, updateCustomerProfile } = useAuth();
  const [designs, setDesigns] = useState(() => (isFirebaseMode ? [] : getDesignGallery()));
  const navigate = useNavigate();
  const location = useLocation();
  const inPortal = location.pathname.startsWith('/account');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPublicProducts().then((items) => setDesigns(items));
  }, [isFirebaseMode]);

  const [category, setCategory] = useState('All');
  const [occasion, setOccasion] = useState('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [favourites, setFavourites] = useState(() =>
    isFirebaseMode && isAuthenticated ? user?.favouriteDesignIds || [] : loadFavouriteIds()
  );
  const [activeDesign, setActiveDesign] = useState(null);

  useEffect(() => {
    if (isFirebaseMode && Array.isArray(user?.favouriteDesignIds)) {
      setFavourites(user.favouriteDesignIds);
    }
  }, [isFirebaseMode, user?.favouriteDesignIds]);

  const categories = useMemo(
    () => ['All', ...new Set(designs.map((d) => d.category))],
    [designs]
  );
  const occasions = useMemo(
    () => ['All', ...new Set(designs.map((d) => d.occasion))],
    [designs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = designs.filter((item) => {
      const matchCat = category === 'All' || item.category === category;
      const matchOcc = occasion === 'All' || item.occasion === occasion;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.fabric.toLowerCase().includes(q) ||
        item.colour.toLowerCase().includes(q);
      return matchCat && matchOcc && matchQuery;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [designs, category, occasion, query, sortBy]);

  const handleToggleFav = async (id) => {
    const next = await syncToggleFavouriteId(id, favourites);
    setFavourites(next);
    if (isFirebaseMode && isAuthenticated) {
      updateCustomerProfile({ favouriteDesignIds: next });
    }
  };

  return (
    <div className={inPortal ? 'space-y-6' : ''}>
      {/* Header */}
      {inPortal ? (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Eyebrow>Customer Portal</Eyebrow>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
              The Design Gallery
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Save your favourite bespoke looks, inspect tailoring specs, and pair any design with your measurements.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-gold/40 bg-navy px-4 py-2 text-xs font-semibold text-gold-light">
            <Heart className="h-4 w-4 fill-current" />
            <span>{favourites.length} Saved Favourites</span>
          </div>
        </div>
      ) : (
        <section className="bg-navy py-12 text-white sm:py-14">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:px-6 lg:flex-row lg:items-end lg:px-8">
            <div>
              <Eyebrow light>Find Your Inspiration</Eyebrow>
              <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
                The Design Gallery
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-white/75">
                Save your favourite bespoke looks, inspect tailoring specs, and pair any design with
                your measurements.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-gold/40 bg-navy-800 px-4 py-2 text-xs font-semibold text-gold-light">
              <Heart className="h-4 w-4 fill-current" />
              <span>{favourites.length} Saved Favourites</span>
            </div>
          </div>
        </section>
      )}

      <section className={inPortal ? 'space-y-6' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8'}>
        {/* Filters */}
        <div className="space-y-4 rounded-2xl border border-sand bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-bronze" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by design title, fabric, or colour..."
                className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-10 pr-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                aria-label="Filter by occasion"
                className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
              >
                {occasions.map((occ) => (
                  <option key={occ} value={occ}>
                    Occasion: {occ}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort designs"
                className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:border-gold focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-sand/60 pt-3">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                  category === cat
                    ? 'border-navy bg-navy text-gold-light'
                    : 'border-sand bg-cream-light/70 text-navy/75 hover:border-bronze hover:text-bronze'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <Card className="mt-8 text-center">
            <p className="font-serif text-xl font-semibold text-navy">No designs found</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setCategory('All');
                setOccasion('All');
                setQuery('');
              }}
            >
              Reset Gallery Filters
            </Button>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const isSaved = favourites.includes(item.id);
              return (
                <Card
                  key={item.id}
                  padding="p-0"
                  className="overflow-hidden transition hover:-translate-y-1 hover:border-gold"
                >
                  <div className="relative h-52 overflow-hidden bg-navy p-5 text-white">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,19,30,0.22) 0%, rgba(0,19,30,0.25) 45%, rgba(0,19,30,0.92) 100%)',
                      }}
                    />
                    <div className="relative flex items-center justify-between">
                      <span className="rounded-full border border-white/25 bg-navy/60 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                        {item.audience} • {item.occasion}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleFav(item.id)}
                        aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
                          isSaved
                            ? 'border-gold-light bg-gold-light text-navy'
                            : 'border-white/30 bg-navy/50 text-white hover:border-gold-light'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="absolute bottom-4 left-5 right-5">
                      <p className="text-[11px] uppercase tracking-widest text-gold-light">
                        {item.category}
                      </p>
                      <h2 className="mt-0.5 font-serif text-2xl font-semibold leading-snug">
                        {item.title}
                      </h2>
                    </div>
                  </div>

                  <div className="space-y-3 p-5">
                    <p className="text-xs leading-relaxed text-navy/75">{item.details}</p>
                    <div className="flex items-center justify-between text-xs text-navy/70">
                      <span>
                        {item.fabric} • {item.colour}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-bronze">
                        <Clock className="h-3.5 w-3.5" /> {item.days}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-sand/60 pt-3">
                      <span className="font-serif text-xl font-semibold text-navy">
                        ₹{item.price.toLocaleString('en-IN')}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveDesign(item)}
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect Design
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Design Modal */}
      {activeDesign ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gold/30 bg-cream-light shadow-elevated">
            <div className={`relative bg-gradient-to-br ${activeDesign.swatch} p-6 text-white`}>
              <button
                type="button"
                onClick={() => setActiveDesign(null)}
                aria-label="Close design modal"
                className="absolute right-4 top-4 rounded-full bg-navy/50 p-1.5 text-white hover:bg-navy"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-light">
                {activeDesign.category} • {activeDesign.occasion}
              </p>
              <h3 className="mt-1 font-serif text-3xl font-semibold">{activeDesign.title}</h3>
            </div>

            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-navy/80">{activeDesign.details}</p>
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-sand bg-white p-3.5 text-xs">
                <div>
                  <span className="text-navy/55">Fabric</span>
                  <p className="mt-0.5 font-semibold text-navy">{activeDesign.fabric}</p>
                </div>
                <div>
                  <span className="text-navy/55">Colour</span>
                  <p className="mt-0.5 font-semibold text-navy">{activeDesign.colour}</p>
                </div>
                <div>
                  <span className="text-navy/55">Turnaround</span>
                  <p className="mt-0.5 font-semibold text-bronze">{activeDesign.days}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-bronze">
                  Included Customisations
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeDesign.customisations.map((opt) => (
                    <span
                      key={opt}
                      className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-3 py-1 text-xs font-medium text-navy"
                    >
                      <Check className="h-3 w-3 text-bronze" /> {opt}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-sand/70 pt-4">
                <span className="font-serif text-2xl font-semibold text-navy">
                  ₹{activeDesign.price.toLocaleString('en-IN')}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleFav(activeDesign.id)}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        favourites.includes(activeDesign.id) ? 'fill-bronze text-bronze' : ''
                      }`}
                    />
                    {favourites.includes(activeDesign.id) ? 'Saved' : 'Save'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setActiveDesign(null);
                      navigate(
                        isAuthenticated && role === 'customer'
                          ? '/account/appointments/book'
                          : '/register'
                      );
                    }}
                  >
                    Order Style <ArrowRight className="h-3.5 w-3.5" />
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
