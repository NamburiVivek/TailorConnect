import { PhasePlaceholderPage } from '../../components/common/PhasePlaceholderPage';
import { GARMENT_CATEGORIES } from '../../constants/tailoring';

export function CollectionsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PhasePlaceholderPage
        eyebrow="Public Storefront"
        title="Garment Collections"
        description="Browse SHAPE's bespoke Men's and Women's garment categories with starting prices and customisation options."
        phaseLabel="Phase 3 & Phase 6"
        plannedItems={GARMENT_CATEGORIES.map((c) => `${c.name} (${c.audience})`)}
        primaryAction={{ label: 'View Design System', to: '/design-system' }}
      />
    </div>
  );
}

export function DesignGalleryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PhasePlaceholderPage
        eyebrow="Public Storefront"
        title="Design Gallery"
        description="Filterable lookbook of bespoke suits, shirts, sherwanis, kurtis, lehengas, and gowns."
        phaseLabel="Phase 3"
        plannedItems={[
          'Category & Occasion Filters',
          'Men’s & Women’s Design Cards',
          'Save to Favourite Designs',
          'Start Custom Order from Design',
          'Fabric Pairing Preview',
          'High-Resolution Carousel',
        ]}
        primaryAction={{ label: 'Explore Collections', to: '/collections' }}
      />
    </div>
  );
}

export function FabricsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PhasePlaceholderPage
        eyebrow="Public Storefront"
        title="Fabric Collection"
        description="Curated cottons, linens, wools, silks, brocades, and velvets linked directly to customisable garments."
        phaseLabel="Phase 3 & Phase 6"
        plannedItems={[
          'Filter by Material, Colour & Weight',
          'Per-Meter Price & Availability',
          'Garment Compatibility Tags',
          'Save Favourite Fabrics',
        ]}
        primaryAction={{ label: 'Tailoring Services', to: '/services' }}
      />
    </div>
  );
}

export function ServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PhasePlaceholderPage
        eyebrow="Public Storefront"
        title="Tailoring Services"
        description="Bespoke made-to-measure garments, personal fitting consultations, alterations, and bridal/ceremonial packages."
        phaseLabel="Phase 3 & Phase 8"
        plannedItems={[
          'New Custom Outfit',
          'Measurement & Trial Fitting',
          'Alterations & Modifications',
          'Style & Fabric Consultation',
        ]}
        primaryAction={{ label: 'Book a Consultation', to: '/register' }}
      />
    </div>
  );
}
