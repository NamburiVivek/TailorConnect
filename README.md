# SHAPE — Custom Tailoring Studio

Single-shop, role-based web application for custom tailoring (**Customer Portal** + **Admin / Tailor Portal**).

## Phase 1 Status

- **Frontend Stack:** React 18, Vite, Tailwind CSS, React Router, Lucide React, Recharts.
- **Design System:** Bespoke dark midnight navy (`#00131E`), gold accents (`#F5CE75` / `#E1A031`), bronze (`#AE6223`), warm cream (`#FAF3EA`), `Cormorant Garamond` headings, `Plus Jakarta Sans` body typography, and pastel order status chips.
- **Layouts & Routing Shell:**
  - `PublicLayout.jsx`: `/`, `/collections`, `/design-gallery`, `/fabrics`, `/services`, `/design-system`, `/login`, `/register`
  - `CustomerLayout.jsx`: `/account/*` protected by `ProtectedRoute` (`role="customer"`)
  - `AdminLayout.jsx`: `/admin/*` protected by `ProtectedRoute` (`role="admin"`) and `/admin/login`
- **Confirmed Domain Rules:**
  - Brand: **SHAPE** (`MADE TO MEASURE`)
  - Catalog: Both Men's and Women's bespoke garment categories
  - Status Mapping: 6 Admin production stages (`pending`, `cutting`, `stitching`, `finishing`, `quality_check`, `completed`) map to 4 Customer tracking milestones (`Confirmed` → `Stitching` → `Finishing` → `Ready`).

## Running Locally

```bash
cd frontend
npm install
npm run dev
```
