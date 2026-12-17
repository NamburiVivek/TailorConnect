import {
  COLLECTIONS_CATALOG,
  DESIGN_GALLERY_ITEMS,
  FABRICS_CATALOG,
  TAILORING_SERVICES,
} from '../data/mockCatalog';

const FAVOURITES_KEY = 'shape_favourite_designs';

export function getCollections() {
  return COLLECTIONS_CATALOG;
}

export function getDesignGallery() {
  return DESIGN_GALLERY_ITEMS;
}

export function getFabrics() {
  return FABRICS_CATALOG;
}

export function getServices() {
  return TAILORING_SERVICES;
}

export function loadFavouriteIds() {
  try {
    const raw = localStorage.getItem(FAVOURITES_KEY);
    return raw ? JSON.parse(raw) : ['des-1', 'des-3'];
  } catch {
    return ['des-1', 'des-3'];
  }
}

export function toggleFavouriteId(designId) {
  const current = loadFavouriteIds();
  const next = current.includes(designId)
    ? current.filter((id) => id !== designId)
    : [...current, designId];
  localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
  return next;
}
