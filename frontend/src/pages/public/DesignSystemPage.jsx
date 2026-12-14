import { useState } from 'react';
import { Search } from 'lucide-react';
import {
  Button,
  Card,
  Eyebrow,
  Input,
  OrderTracker,
  StatusChip,
} from '../../components/ui';
import { ADMIN_ORDER_STATUSES, mapAdminStatusToCustomer } from '../../constants/tailoring';

const COLOR_SWATCHES = [
  { name: 'Midnight Navy', token: 'bg-navy', hex: '#00131E', role: 'Primary Dark / Sidebar' },
  { name: 'Navy Button', token: 'bg-navy-btn', hex: '#020E18', role: 'Primary Action CTA' },
  { name: 'Gold Light', token: 'bg-gold-light', hex: '#F5CE75', role: 'Accent / CTA Fill' },
  { name: 'Gold Active', token: 'bg-gold', hex: '#E1A031', role: 'Active Highlight' },
  { name: 'Bronze', token: 'bg-bronze', hex: '#AE6223', role: 'Links & Eyebrows' },
  { name: 'Warm Cream', token: 'bg-cream border border-sand', hex: '#FAF3EA', role: 'Page Background' },
  { name: 'Card Cream', token: 'bg-cream-card border border-sand', hex: '#F3EEEB', role: 'Soft Panel Surface' },
  { name: 'Soft Sand', token: 'bg-sand', hex: '#D7CFC4', role: 'Borders & Dividers' },
];

export function DesignSystemPage() {
  const [selectedAdminStatus, setSelectedAdminStatus] = useState('stitching');
  const mappedCustomer = mapAdminStatusToCustomer(selectedAdminStatus);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <Eyebrow>Phase 1 Foundation</Eyebrow>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          SHAPE Design System & Token Reference
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-navy/70">
          Bespoke tailoring tokens derived from the project brief: midnight navy, gold accents,
          warm cream surfaces, Cormorant Garamond headings, Plus Jakarta Sans body text, and unified
          Customer/Admin order status mapping.
        </p>
      </div>

      {/* Palette */}
      <Card>
        <h2 className="font-serif text-xl font-semibold text-navy">Core Colour Palette</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {COLOR_SWATCHES.map((swatch) => (
            <div key={swatch.name} className="rounded-xl border border-sand/80 p-3">
              <div className={`h-14 w-full rounded-lg ${swatch.token}`} />
              <p className="mt-2.5 text-sm font-semibold text-navy">{swatch.name}</p>
              <p className="text-xs font-mono text-bronze">{swatch.hex}</p>
              <p className="mt-0.5 text-xs text-navy/60">{swatch.role}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Typography & Controls */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-navy">Typography Scale</h2>
          <div className="space-y-3 border-t border-sand/60 pt-4">
            <Eyebrow>Eyebrow Label (Plus Jakarta Sans Uppercase)</Eyebrow>
            <p className="font-serif text-4xl font-semibold text-navy">
              Cormorant Garamond — Bespoke Heading
            </p>
            <p className="font-serif text-2xl italic font-semibold text-bronze">
              Cormorant Garamond Italic — Accent Phrase
            </p>
            <p className="text-sm leading-relaxed text-navy/75">
              Plus Jakarta Sans Body — Clean modern sans-serif for measurements, order tables,
              dashboard insights, and multi-step forms.
            </p>
          </div>
        </Card>

        <Card className="space-y-5">
          <h2 className="font-serif text-xl font-semibold text-navy">Buttons & Form Inputs</h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Primary Navy</Button>
            <Button variant="gold">Gold CTA</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Chest Measurement" placeholder="e.g., 100" suffix="cm" />
            <Input label="Search Designs" placeholder="Search suits, kurtas..." icon={Search} />
          </div>
        </Card>
      </div>

      {/* Status Chips & Interactive Customer/Admin Mapping */}
      <Card className="space-y-6">
        <div>
          <h2 className="font-serif text-xl font-semibold text-navy">
            Order Status Chips & Admin-to-Customer Mapping
          </h2>
          <p className="mt-1 text-xs text-navy/65">
            Select any internal Admin production stage below to verify how it maps to the Customer
            4-step milestone tracker (Confirmed → Stitching → Finishing → Ready).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.values(ADMIN_ORDER_STATUSES)
            .filter((s) => s.key !== 'cancelled')
            .map((status) => (
              <button
                key={status.key}
                type="button"
                onClick={() => setSelectedAdminStatus(status.key)}
                className={`rounded-xl border px-3 py-2 transition ${
                  selectedAdminStatus === status.key
                    ? 'border-navy bg-cream-card ring-2 ring-gold/40'
                    : 'border-sand/70 bg-white hover:border-bronze'
                }`}
              >
                <StatusChip status={status.key} />
              </button>
            ))}
          <div className="px-2 py-2">
            <StatusChip status="current" label="Current Measurement" />
          </div>
        </div>

        <div className="rounded-2xl border border-sand bg-cream-light p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
                Customer View Preview
              </p>
              <p className="mt-1 text-sm text-navy">
                Admin Stage: <strong>{ADMIN_ORDER_STATUSES[selectedAdminStatus].label}</strong> →
                Customer Badge: <strong>{mappedCustomer.badgeLabel}</strong>
              </p>
            </div>
            <OrderTracker adminStatus={selectedAdminStatus} />
          </div>
        </div>
      </Card>
    </div>
  );
}
