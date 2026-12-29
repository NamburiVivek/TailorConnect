import { isFirebaseConfigured } from '../firebase/config';
import { apiRequest } from './apiClient';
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

export async function syncToggleFavouriteId(designId, currentIds = null) {
  if (!isFirebaseConfigured) {
    return toggleFavouriteId(designId);
  }
  try {
    const res = await apiRequest(`/customers/favourites/${encodeURIComponent(designId)}/toggle`, {
      method: 'POST',
    });
    return res.data?.favouriteDesignIds || currentIds || [];
  } catch {
    return toggleFavouriteId(designId);
  }
}

export async function fetchPublicCategories() {
  if (!isFirebaseConfigured) return COLLECTIONS_CATALOG;
  const res = await apiRequest('/catalog/categories');
  return res.data?.categories || [];
}

export async function fetchPublicProducts() {
  if (!isFirebaseConfigured) return DESIGN_GALLERY_ITEMS;
  const res = await apiRequest('/catalog/products');
  return res.data?.products || [];
}

export async function fetchPublicFabrics() {
  if (!isFirebaseConfigured) return FABRICS_CATALOG;
  const res = await apiRequest('/catalog/fabrics');
  return res.data?.fabrics || [];
}

export async function fetchPublicReviewsApi() {
  if (!isFirebaseConfigured) return [];
  const res = await apiRequest('/reviews');
  return res.data?.reviews || [];
}

export async function submitEnquiryApi(payload) {
  const res = await apiRequest('/enquiries', {
    method: 'POST',
    body: payload,
  });
  return res.data?.enquiry;
}
