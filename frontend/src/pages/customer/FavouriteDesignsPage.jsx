import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Eye, Heart, Search, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  fetchPublicProducts,
  getDesignGallery,
  loadFavouriteIds,
  syncToggleFavouriteId,
} from '../../services/catalogService';

export function CustomerFavouritesPage() {
  const { user, isFirebaseMode, updateCustomerProfile } = useAuth();
  const [allDesigns, setAllDesigns] = useState(() => (isFirebaseMode ? [] : getDesignGallery()));
  const navigate = useNavigate();

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPublicProducts().then(setAllDesigns).catch(() => {});
  }, [isFirebaseMode]);

  const [favIds, setFavIds] = useState(() =>
    isFirebaseMode ? user?.favouriteDesignIds || [] : loadFavouriteIds()
  );

  useEffect(() => {
    if (isFirebaseMode && Array.isArray(user?.favouriteDesignIds)) {
      setFavIds(user.favouriteDesignIds);
    }
  }, [isFirebaseMode, user?.favouriteDesignIds]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [fabric, setFabric] = useState('All');
  const [sortBy, setSortBy] = useState('latest');
  const [inspectItem, setInspectItem] = useState(null);

  const savedDesigns = useMemo(
    () => allDesigns.filter((item) => favIds.includes(item.id)),
    [allDesigns, favIds]
  );

  const categories = ['All', ...new Set(savedDesigns.map((d) => d.category))];
  const fabrics = ['All', ...new Set(savedDesigns.map((d) => d.fabric))];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = savedDesigns.filter((item) => {
      const matchCat = category === 'All' || item.category === category;
      const matchFab = fabric === 'All' || item.fabric === fabric;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.colour.toLowerCase().includes(q);
      return matchCat && matchFab && matchQuery;
    });

    if (sortBy === 'oldest') return [...list].reverse();
    return list;
  }, [savedDesigns, category, fabric, query, sortBy]);

  const handleRemove = async (id) => {
    const next = await syncToggleFavouriteId(id, favIds);
    setFavIds(next);
    if (isFirebaseMode) {
      updateCustomerProfile({ favouriteDesignIds: next });
    }
    if (inspectItem?.id === id) setInspectItem(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Customer Portal</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Favourite Designs
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Revisit your saved suits, shirts, sherwanis, kurtis, lehengas, and gowns.
          </p>
        </div>
        <Link to="/account/design-gallery">
          <Button variant="outline" size="sm">
            Browse Gallery <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {savedDesigns.length === 0 ? (
        <Card className="py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cream-light text-bronze">
            <Heart className="h-6 w-6" />
          </div>
          <p className="mt-4 font-serif text-2xl font-semibold text-navy">
            No Favourite Designs Yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-navy/65">
            Your favourite designs will appear here. Explore our gallery and save the styles you
            love.
          </p>
          <Link to="/account/design-gallery" className="mt-5 inline-block">
            <Button variant="primary" size="sm">
              Browse Design Gallery
            </Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bronze" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved designs or colours..."
                className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-9 pr-3 text-xs text-navy placeholder:text-navy/45 focus:border-gold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    Category: {c}
                  </option>
                ))}
              </select>

              <select
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:outline-none"
              >
                {fabrics.map((f) => (
                  <option key={f} value={f}>
                    Fabric: {f}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-sand bg-cream-light/60 px-3 py-2 text-xs font-semibold text-navy focus:outline-none"
              >
                <option value="latest">Sort: Latest Saved</option>
                <option value="oldest">Sort: Oldest Saved</option>
              </select>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <Card
                key={item.id}
                padding="p-0"
                className="overflow-hidden transition hover:border-gold"
              >
                <div className={`relative h-44 bg-gradient-to-br ${item.swatch} p-4 text-white`}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-white/25 bg-navy/50 px-2.5 py-0.5 text-[11px]">
                      {item.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      title="Remove from favourites"
                      className="rounded-full bg-navy/50 p-1.5 text-white/85 hover:bg-navy hover:text-status-pending"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <h2 className="font-serif text-xl font-semibold leading-snug">{item.title}</h2>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <p className="text-xs text-navy/70">
                    {item.fabric} • {item.colour} • {item.days}
                  </p>
                  <div className="flex items-center justify-between border-t border-sand/60 pt-3">
                    <span className="font-serif text-lg font-semibold text-navy">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setInspectItem(item)}>
                        <Eye className="h-3.5 w-3.5" /> Details
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => navigate('/account/appointments/book')}
                      >
                        Order <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {inspectItem ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">{inspectItem.title}</h3>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-navy/80">{inspectItem.details}</p>
            <p className="mt-3 text-xs text-bronze font-semibold">
              {inspectItem.fabric} • {inspectItem.colour} • ₹{inspectItem.price.toLocaleString('en-IN')}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => handleRemove(inspectItem.id)}>
                Remove
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setInspectItem(null);
                  navigate('/account/appointments/book');
                }}
              >
                Use Design for Order
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
