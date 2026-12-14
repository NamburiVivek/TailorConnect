import { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  Layers,
  Ruler,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../../components/ui';
import { GARMENT_CATEGORIES } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';

const VALUE_PROPS = [
  {
    icon: Layers,
    title: 'Personal Fit',
    subtitle: '22-point body profile saved for every reorder',
    target: '#about',
  },
  {
    icon: Sparkles,
    title: 'Premium Fabrics',
    subtitle: 'Curated cottons, Italian wools, silks & linens',
    target: '#estimator',
  },
  {
    icon: Scissors,
    title: 'Expert Craftsmanship',
    subtitle: 'Precision cutting, hand-basting & trial fittings',
    target: '#about',
  },
  {
    icon: Ruler,
    title: 'Saved Measurements',
    subtitle: 'CM & inch profiles with versioned history',
    target: '#estimator',
  },
  {
    icon: Clock,
    title: 'Live Order Tracking',
    subtitle: 'Confirmed → Stitching → Finishing → Ready',
    target: '#gallery',
  },
  {
    icon: Check,
    title: 'Trial Fit Guarantee',
    subtitle: 'Complimentary adjustments before final press',
    target: '#reviews',
  },
];

const HERO_SPOTLIGHTS = [
  {
    id: 'mens',
    label: "Men's Bespoke",
    title: 'Midnight Merino Two-Piece Suit',
    fabric: 'Super 120s Australian Wool • Full Canvas',
    turnaround: '10–14 Days',
    price: '₹14,500',
    accent: 'from-navy-800 via-[#0C2538] to-navy',
  },
  {
    id: 'womens',
    label: "Women's Couture",
    title: 'Zari-Border Silk Lehenga & Blouse',
    fabric: 'Pure Mulberry Silk • Hand-Embroidered',
    turnaround: '14–21 Days',
    price: '₹24,000',
    accent: 'from-[#2A131C] via-[#1B1226] to-navy',
  },
  {
    id: 'portals',
    label: 'Live Portals',
    title: 'Customer & Tailor Workspace',
    fabric: 'Track orders, measurements & studio schedule',
    turnaround: 'Phase 1 Shell',
    price: 'Interactive',
    accent: 'from-navy via-navy-800 to-[#142B3C]',
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Style & Fabric Consultation',
    duration: '30 mins • In-Studio or Virtual',
    summary:
      'Discuss the occasion, silhouette, lapel or neckline style, and feel fabric swatches curated for climate and drape.',
    highlights: ['Curated fabric pairings', 'Custom collar, sleeve & lining choices', 'Transparent quote breakdown'],
  },
  {
    step: '02',
    title: 'Precision Measurement Profile',
    duration: '20 mins • Saved to Your Account',
    summary:
      'We capture your posture, shoulder slope, chest, waist, and sleeve balance once—ready for effortless future orders.',
    highlights: ['History tracked with "Current" badge', 'Supports cm & inches', 'Free re-checks anytime'],
  },
  {
    step: '03',
    title: 'Pattern Drafting & Stitching',
    duration: '7–12 Days • Master Tailors',
    summary:
      'Individual paper patterns are cut per client and stitched through our tracked Cutting, Stitching, and Finishing stages.',
    highlights: ['Live 4-step customer tracker', 'Reinforced seams & horn/mother-of-pearl buttons', '6-point quality check'],
  },
  {
    step: '04',
    title: 'Trial Fitting & Final Press',
    duration: '15 mins • Studio Pickup or Delivery',
    summary:
      'Try your garment with our master fitter for micro-adjustments before final steam pressing and garment-bag delivery.',
    highlights: ['Complimentary minor alterations', 'Detailed fit notes archived', 'Ready-for-pickup notifications'],
  },
];

const GALLERY_FILTERS = [
  'All Designs',
  'Suits & Blazers',
  'Shirts',
  'Ethnic & Sherwanis',
  'Kurtis & Lehengas',
  'Dresses & Gowns',
];

const DESIGN_GALLERY = [
  {
    id: 'des-1',
    title: 'Savile Midnight Double-Breasted Suit',
    category: 'Suits & Blazers',
    audience: 'Men',
    fabric: 'Super 120s Navy Wool',
    price: 16800,
    days: '12 Days',
    swatch: 'from-[#071D2E] via-[#10324B] to-[#00131E]',
    details: 'Peak lapel, horn buttons, half-canvas chest structure, Bemberg breathable lining.',
  },
  {
    id: 'des-2',
    title: 'Ivory Raw-Silk Bandhgala Sherwani',
    category: 'Ethnic & Sherwanis',
    audience: 'Men',
    fabric: 'Textured Tussar & Raw Silk',
    price: 21500,
    days: '15 Days',
    swatch: 'from-[#4E3C26] via-[#7A6141] to-[#2B2014]',
    details: 'Mandarin collar with antique brass buttons, tonal resham detailing, tailored churidar.',
  },
  {
    id: 'des-3',
    title: 'Crimson Zardozi Bridal Lehenga',
    category: 'Kurtis & Lehengas',
    audience: 'Women',
    fabric: 'Pure Katan Silk & Organza',
    price: 28500,
    days: '21 Days',
    swatch: 'from-[#4A121E] via-[#762133] to-[#270910]',
    details: 'Custom blouse neckline, 18-panel flared ghera, can-can structured drape, scalloped dupatta.',
  },
  {
    id: 'des-4',
    title: 'Crisp Sea-Island Poplin Dress Shirt',
    category: 'Shirts',
    audience: 'Men & Women',
    fabric: '2-Ply Egyptian Cotton',
    price: 3400,
    days: '5 Days',
    swatch: 'from-[#1C384E] via-[#2F5878] to-[#112433]',
    details: 'Cutaway collar, single-needle side seams, mother-of-pearl buttons, monogrammed cuff.',
  },
  {
    id: 'des-5',
    title: 'Emerald Draped Evening Gown',
    category: 'Dresses & Gowns',
    audience: 'Women',
    fabric: 'Silk Crepe & Satin Lining',
    price: 13200,
    days: '11 Days',
    swatch: 'from-[#10382C] via-[#1C5846] to-[#09211A]',
    details: 'Bias-cut bodice, concealed side zip, custom waist cinch, floor-length tailored hem.',
  },
  {
    id: 'des-6',
    title: 'Charcoal Herringbone Three-Piece',
    category: 'Suits & Blazers',
    audience: 'Men',
    fabric: 'Italian Wool-Silk Blend',
    price: 19200,
    days: '14 Days',
    swatch: 'from-[#232930] via-[#3A434D] to-[#13171B]',
    details: 'Notch lapel jacket with matching 5-button waistcoat and side-tab tailored trousers.',
  },
  {
    id: 'des-7',
    title: 'Pastel Chikankari Anarkali Kurta Set',
    category: 'Kurtis & Lehengas',
    audience: 'Women',
    fabric: 'Mulmul Cotton & Silk Chanderi',
    price: 7800,
    days: '9 Days',
    swatch: 'from-[#5D4A3E] via-[#8B7160] to-[#3A2D25]',
    details: 'Breathable cotton lining, custom sleeve length, hand-finished gota edging.',
  },
];

const CONFIGURATOR_GARMENTS = [
  { id: 'suit', name: 'Bespoke Two-Piece Suit', basePrice: 12500, baseDays: 12, occasion: 'Boardroom & Black Tie' },
  { id: 'shirt', name: 'Tailored Dress Shirt', basePrice: 2800, baseDays: 5, occasion: 'Everyday & Business' },
  { id: 'sherwani', name: 'Ceremonial Sherwani', basePrice: 18000, baseDays: 15, occasion: 'Weddings & Receptions' },
  { id: 'kurti', name: 'Designer Kurti & Salwar', basePrice: 5800, baseDays: 8, occasion: 'Festive & Daytime' },
  { id: 'lehenga', name: 'Custom Couture Lehenga', basePrice: 22000, baseDays: 18, occasion: 'Bridal & Sangeet' },
];

const CONFIGURATOR_FABRICS = [
  { id: 'cotton', name: '2-Ply Cotton', addPrice: 0, addDays: 0, color: '#1E3A5F' },
  { id: 'linen', name: 'Belgian Linen', addPrice: 1200, addDays: 1, color: '#D7C3A5' },
  { id: 'wool', name: 'Super 120s Wool', addPrice: 3800, addDays: 2, color: '#2E343B' },
  { id: 'silk', name: 'Pure Mulberry Silk', addPrice: 4600, addDays: 3, color: '#701C2A' },
  { id: 'velvet', name: 'Micro Velvet', addPrice: 5200, addDays: 3, color: '#163B2D' },
];

const FIT_OPTIONS = ['Slim Fit', 'Regular Fit', 'Relaxed Fit'];

const CONSULTATION_TYPES = [
  'New Custom Outfit',
  'Measurement & Fitting',
  'Alteration / Modification',
  'Style Consultation',
];

const TESTIMONIALS = [
  {
    name: 'Arjun R.',
    garment: 'Midnight Custom Suit',
    category: 'Suits & Shirts',
    quote:
      'The shoulder drape and waist taper were spot on from the very first trial. Every stitch feels intentional.',
  },
  {
    name: 'Priya S.',
    garment: 'Bridal Silk Lehenga & Blouse',
    category: 'Ethnic & Bridal',
    quote:
      'From selecting the raw silk swatch to the final blouse fitting, the team made the entire experience calm and effortless.',
  },
  {
    name: 'Karthik M.',
    garment: '3x Sea-Island Cotton Shirts',
    category: 'Suits & Shirts',
    quote:
      'Having my measurements saved means reordering shirts takes two minutes. Best collar roll I have ever worn.',
  },
  {
    name: 'Meera V.',
    garment: 'Chanderi Kurti & Palazzo Set',
    category: 'Ethnic & Bridal',
    quote:
      'Finally a tailoring studio that tracks progress clearly online and delivers right on the promised date.',
  },
  {
    name: 'Rohan K.',
    garment: 'Ivory Bandhgala Sherwani',
    category: 'Ethnic & Bridal',
    quote:
      'My reception bandhgala fit like a second skin while still feeling comfortable through a 6-hour evening.',
  },
  {
    name: 'Ananya D.',
    garment: 'Structured Linen Blazer',
    category: 'Suits & Shirts',
    quote:
      'The breathable lining and custom sleeve pitch transformed a classic linen blazer into my favourite travel piece.',
  },
];

const FAQS = [
  {
    q: 'Do I need to know my measurements before registering?',
    a: 'No. You can skip measurements during registration and either enter them later or book a 20-minute studio measurement session.',
  },
  {
    q: 'How do customer order tracking stages map to tailor production?',
    a: 'Your dashboard shows 4 clear milestones (Confirmed → Stitching → Finishing → Ready), powered in real time by our 6-stage workshop pipeline.',
  },
  {
    q: 'Are minor alterations included after trial fitting?',
    a: 'Yes. Every new custom garment includes complimentary trial-fitting adjustments before final pressing and delivery.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { loginAsCustomer, loginAsAdmin } = useAuth();
  const galleryScrollRef = useRef(null);

  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [audienceFilter, setAudienceFilter] = useState('All');
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const [galleryFilter, setGalleryFilter] = useState('All Designs');
  const [favourites, setFavourites] = useState(['des-1', 'des-3']);
  const [quickViewDesign, setQuickViewDesign] = useState(null);

  // Interactive style configurator state
  const [selectedGarmentId, setSelectedGarmentId] = useState('suit');
  const [selectedFabricId, setSelectedFabricId] = useState('wool');
  const [selectedFit, setSelectedFit] = useState('Regular Fit');

  // Appointment quick-type & testimonials filter & FAQ accordion
  const [selectedConsultType, setSelectedConsultType] = useState(CONSULTATION_TYPES[0]);
  const [reviewFilter, setReviewFilter] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);

  const activeSpotlight = HERO_SPOTLIGHTS[spotlightIndex];
  const activeProcess = PROCESS_STEPS[activeProcessStep];

  const filteredCategories = GARMENT_CATEGORIES.filter((cat) => {
    if (audienceFilter === 'All') return true;
    if (audienceFilter === 'Men') return cat.audience.includes('Men');
    return cat.audience.includes('Women');
  });

  const filteredGallery = DESIGN_GALLERY.filter(
    (item) => galleryFilter === 'All Designs' || item.category === galleryFilter
  );

  const filteredTestimonials = TESTIMONIALS.filter(
    (t) => reviewFilter === 'All' || t.category === reviewFilter
  );

  const chosenGarment =
    CONFIGURATOR_GARMENTS.find((g) => g.id === selectedGarmentId) || CONFIGURATOR_GARMENTS[0];
  const chosenFabric =
    CONFIGURATOR_FABRICS.find((f) => f.id === selectedFabricId) || CONFIGURATOR_FABRICS[0];
  const estimatedPrice = chosenGarment.basePrice + chosenFabric.addPrice;
  const estimatedDays = chosenGarment.baseDays + chosenFabric.addDays;

  const toggleFavourite = (id) => {
    setFavourites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const scrollGallery = (direction) => {
    const node = galleryScrollRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * 340, behavior: 'smooth' });
  };

  const handleCategoryInspect = (categoryName) => {
    const match = GALLERY_FILTERS.find((f) =>
      categoryName.toLowerCase().includes(f.split(' ')[0].toLowerCase())
    );
    if (match) setGalleryFilter(match);
    document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePreviewPortal = (portal) => {
    if (portal === 'customer') {
      loginAsCustomer();
      navigate('/account');
    } else {
      loginAsAdmin();
      navigate('/admin/dashboard');
    }
  };

  return (
    <div className="relative">
      {/* 1. BESPOKE HERO */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(circle at 78% 28%, rgba(245, 206, 117, 0.28), transparent 55%)',
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <Eyebrow light>Crafted Around You • Est. Bespoke Studio</Eyebrow>
            <h1 className="mt-4 font-serif text-5xl font-semibold leading-[1.06] tracking-tight sm:text-6xl lg:text-[4.25rem]">
              Your Style.
              <br />
              <span className="italic text-gold-light">Your Fit.</span>
              <br />
              Your Story.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75">
              Experience personal custom tailoring — finely crafted men&apos;s and women&apos;s garments,
              curated fabrics, saved measurements, and effortless order tracking in one studio.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                variant="gold"
                size="lg"
                onClick={() =>
                  document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="darkOutline"
                size="lg"
                onClick={() =>
                  document.getElementById('appointment-cta')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                <Calendar className="h-4 w-4 text-gold-light" />
                Book a Consultation
              </Button>
            </div>
          </div>

          {/* Interactive Hero Spotlight Switcher */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-gold/25 bg-navy-800/90 p-5 shadow-elevated backdrop-blur-sm sm:p-6">
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-navy/80 p-1">
                {HERO_SPOTLIGHTS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpotlightIndex(idx)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      spotlightIndex === idx
                        ? 'bg-gold-light text-navy shadow-sm'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div
                className={`mt-4 rounded-xl border border-white/10 bg-gradient-to-br ${activeSpotlight.accent} p-5 transition-all`}
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-gold-light">
                  <span>{activeSpotlight.label}</span>
                  <span>{activeSpotlight.turnaround}</span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-white">
                  {activeSpotlight.title}
                </h2>
                <p className="mt-1 text-xs text-white/75">{activeSpotlight.fabric}</p>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
                  <span className="text-sm font-semibold text-gold-light">
                    {activeSpotlight.price}
                  </span>
                  {activeSpotlight.id === 'portals' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handlePreviewPortal('customer')}
                        className="rounded-lg border border-gold/40 px-2.5 py-1 text-xs font-medium text-gold-light hover:bg-gold/15"
                      >
                        Customer
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePreviewPortal('admin')}
                        className="rounded-lg border border-white/25 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10"
                      >
                        Admin
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById('estimator')?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-gold-light hover:underline"
                    >
                      Customise Look <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Direct Portal Access Pills */}
              <div className="mt-4 flex items-center justify-between gap-2 text-xs text-white/70">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-gold-light" />
                  Phase 1 Portal Preview:
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handlePreviewPortal('customer')}
                    className="underline decoration-gold/50 hover:text-gold-light"
                  >
                    Customer
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => handlePreviewPortal('admin')}
                    className="underline decoration-gold/50 hover:text-gold-light"
                  >
                    Admin
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. VALUE STRIP SCROLLER */}
        <div className="relative overflow-hidden border-t border-white/10 bg-navy-800/85">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-navy-800 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-navy-800 to-transparent" />
          <div className="animate-shape-marquee">
            {[0, 1].map((loopIndex) => (
              <div key={loopIndex} className="flex shrink-0">
                {VALUE_PROPS.map((prop) => {
                  const Icon = prop.icon;
                  return (
                    <a
                      key={`${loopIndex}-${prop.title}`}
                      href={prop.target}
                      className="flex shrink-0 items-center gap-4 border-r border-white/10 px-8 py-5 transition hover:bg-white/[0.04]"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-navy text-gold-light">
                        <Icon className="h-5 w-5" strokeWidth={1.75} />
                      </div>
                      <div className="whitespace-nowrap">
                        <p className="text-sm font-semibold text-white">{prop.title}</p>
                        <p className="text-xs text-white/60">{prop.subtitle}</p>
                      </div>
                    </a>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. MADE FOR EVERY OCCASION (Interactive Filterable Categories) */}
      <section id="collections" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
          <div>
            <Eyebrow>Explore Our Work</Eyebrow>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
              Made for Every Occasion
            </h2>
            <p className="mt-2 max-w-xl text-sm text-navy/70">
              From everyday shirts and kurtis to ceremonial suits, sherwanis, sarees, and lehengas —
              filter by wardrobe below.
            </p>
          </div>

          {/* Interactive Audience Toggle */}
          <div className="inline-flex rounded-full border border-sand bg-white p-1 shadow-sm">
            {[
              ['All', 'All Collections'],
              ['Men', "Men's Bespoke"],
              ['Women', "Women's Couture"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAudienceFilter(key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  audienceFilter === key
                    ? 'bg-navy text-gold-light shadow-sm'
                    : 'text-navy/70 hover:text-navy'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredCategories.map((cat) => (
            <Card
              key={cat.id}
              className="group flex flex-col justify-between transition duration-200 hover:-translate-y-1 hover:border-gold"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-block rounded-full bg-cream-card px-2.5 py-0.5 text-[11px] font-semibold text-bronze">
                    {cat.audience}
                  </span>
                  <Scissors className="h-4 w-4 text-sand transition group-hover:text-bronze" />
                </div>
                <h3 className="mt-3 font-serif text-2xl font-semibold text-navy group-hover:text-bronze">
                  {cat.name}
                </h3>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-sand/60 pt-3.5 text-xs">
                <span className="font-medium text-navy/65">
                  From ₹{cat.startingPrice.toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => handleCategoryInspect(cat.name)}
                  className="inline-flex items-center gap-1 font-semibold text-bronze hover:underline"
                >
                  View Designs <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. THE DIFFERENCE IS IN THE DETAILS (Interactive Craftsmanship Stepper) */}
      <section id="about" className="bg-navy py-16 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Eyebrow light>A Little About Us</Eyebrow>
              <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
                The Difference is <span className="italic text-gold-light">in the Details.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/75">
                Great clothing begins with understanding the person who wears it. Select any step
                in our bespoke workflow to see how SHAPE turns measurements and cloth into your
                signature fit.
              </p>

              <div className="mt-7 space-y-2.5">
                {PROCESS_STEPS.map((item, idx) => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveProcessStep(idx)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      activeProcessStep === idx
                        ? 'border-gold bg-gold/15 text-gold-light'
                        : 'border-white/10 bg-white/[0.03] text-white/80 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-serif text-lg font-semibold">{item.step}</span>
                      <span className="text-sm font-medium">{item.title}</span>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 transition ${
                        activeProcessStep === idx ? 'translate-x-0.5 text-gold-light' : 'text-white/40'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-gold/25 bg-navy-800 p-6 shadow-elevated sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold-light">
                    Step {activeProcess.step}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-white/65">
                    <Clock className="h-3.5 w-3.5 text-gold-light" />
                    {activeProcess.duration}
                  </span>
                </div>

                <h3 className="mt-5 font-serif text-3xl font-semibold text-white">
                  {activeProcess.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/75">{activeProcess.summary}</p>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {activeProcess.highlights.map((point) => (
                    <div
                      key={point}
                      className="rounded-xl border border-white/10 bg-navy/70 p-3.5 text-xs leading-relaxed text-white/85"
                    >
                      <Check className="mb-2 h-4 w-4 text-gold-light" />
                      {point}
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <span className="text-xs text-white/60">
                    Want to manage your own measurements right now?
                  </span>
                  <Button variant="gold" size="sm" onClick={() => handlePreviewPortal('customer')}>
                    Open Customer Dashboard <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE DESIGN GALLERY (Filterable Horizontal Carousel + Save + Quick View) */}
      <section id="gallery" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <Eyebrow>Find Your Inspiration</Eyebrow>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            The Design Gallery
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-navy/70">
            Browse looks, save your favourites ({favourites.length} saved), scroll horizontally, or
            inspect fabric & stitching specs.
          </p>
        </div>

        {/* Filter Pills + Carousel Controls */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 lg:flex-row">
          <div className="flex flex-wrap justify-center gap-2">
            {GALLERY_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setGalleryFilter(filter)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  galleryFilter === filter
                    ? 'border-navy bg-navy text-gold-light shadow-sm'
                    : 'border-sand bg-white text-navy/75 hover:border-bronze hover:text-bronze'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollGallery(-1)}
              aria-label="Scroll gallery left"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-navy shadow-sm transition hover:border-bronze hover:text-bronze"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollGallery(1)}
              aria-label="Scroll gallery right"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-navy shadow-sm transition hover:border-bronze hover:text-bronze"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Carousel */}
        <div
          ref={galleryScrollRef}
          className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
        >
          {filteredGallery.map((item) => {
            const isSaved = favourites.includes(item.id);
            return (
              <div
                key={item.id}
                className="w-[290px] shrink-0 snap-start overflow-hidden rounded-2xl border border-sand bg-white shadow-card transition hover:-translate-y-1 sm:w-[320px]"
              >
                <div className={`relative h-48 bg-gradient-to-br ${item.swatch} p-4 text-white`}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-white/20 bg-navy/50 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm">
                      {item.audience}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavourite(item.id)}
                      aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
                        isSaved
                          ? 'border-gold-light bg-gold-light text-navy'
                          : 'border-white/25 bg-navy/40 text-white hover:border-gold-light'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-[11px] uppercase tracking-widest text-gold-light">
                      {item.category}
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl font-semibold leading-snug">
                      {item.title}
                    </h3>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <div className="flex items-center justify-between text-xs text-navy/70">
                    <span>{item.fabric}</span>
                    <span className="font-semibold text-bronze">{item.days}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-sand/60 pt-3">
                    <span className="text-sm font-semibold text-navy">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickViewDesign(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sand px-3 py-1.5 text-xs font-semibold text-navy transition hover:border-bronze hover:text-bronze"
                    >
                      <Eye className="h-3.5 w-3.5" /> Quick View
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. INTERACTIVE STYLE & FABRIC ESTIMATOR */}
      <section id="estimator" className="border-y border-sand/80 bg-cream-light py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div>
                <Eyebrow>Interactive Bespoke Builder</Eyebrow>
                <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
                  Curate Your Look &amp; Estimate
                </h2>
                <p className="mt-2 text-sm text-navy/70">
                  Combine a garment silhouette, fabric swatch, and fit preference to preview
                  pricing and studio turnaround time.
                </p>
              </div>

              {/* Garment Picker */}
              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-navy/65">
                  1. Select Garment
                </p>
                <div className="flex flex-wrap gap-2">
                  {CONFIGURATOR_GARMENTS.map((garment) => (
                    <button
                      key={garment.id}
                      type="button"
                      onClick={() => setSelectedGarmentId(garment.id)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        selectedGarmentId === garment.id
                          ? 'border-navy bg-navy text-gold-light shadow-sm'
                          : 'border-sand bg-white text-navy/80 hover:border-bronze'
                      }`}
                    >
                      {garment.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fabric Swatch Picker */}
              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-navy/65">
                  2. Choose Fabric Swatch
                </p>
                <div className="grid gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                  {CONFIGURATOR_FABRICS.map((fabric) => (
                    <button
                      key={fabric.id}
                      type="button"
                      onClick={() => setSelectedFabricId(fabric.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        selectedFabricId === fabric.id
                          ? 'border-gold bg-white ring-2 ring-gold/40'
                          : 'border-sand bg-white/70 hover:border-bronze'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: fabric.color }}
                      />
                      <span className="text-xs font-semibold text-navy">{fabric.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fit Preference */}
              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-navy/65">
                  3. Select Fit Preference
                </p>
                <div className="inline-flex rounded-xl border border-sand bg-white p-1">
                  {FIT_OPTIONS.map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => setSelectedFit(fit)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                        selectedFit === fit ? 'bg-gold-light text-navy' : 'text-navy/70 hover:text-navy'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Summary Card */}
            <div className="lg:col-span-5">
              <Card className="border-gold/50 bg-white p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-sand/70 pb-4">
                  <div>
                    <Eyebrow>Live Estimate</Eyebrow>
                    <h3 className="mt-1 font-serif text-2xl font-semibold text-navy">
                      {chosenGarment.name}
                    </h3>
                  </div>
                  <Ruler className="h-6 w-6 text-bronze" />
                </div>

                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-navy/65">Selected Fabric</dt>
                    <dd className="font-semibold text-navy">{chosenFabric.name}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-navy/65">Fit Profile</dt>
                    <dd className="font-semibold text-navy">{selectedFit}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-navy/65">Ideal Occasion</dt>
                    <dd className="font-semibold text-navy">{chosenGarment.occasion}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-navy/65">Estimated Turnaround</dt>
                    <dd className="font-semibold text-bronze">{estimatedDays} Days</dd>
                  </div>
                </dl>

                <div className="mt-6 flex items-baseline justify-between rounded-xl bg-cream p-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Starting Estimate
                  </span>
                  <span className="font-serif text-3xl font-semibold text-navy">
                    ₹{estimatedPrice.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    variant="primary"
                    className="flex-1"
                    onClick={() => navigate('/register')}
                  >
                    Start Custom Order <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate('/fabrics')}
                  >
                    Explore Fabrics
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 7. APPOINTMENT CTA BANNER */}
      <section id="appointment-cta" className="bg-navy py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
              <span className="text-gold-light">Good Style</span> Starts with a Conversation.
            </h2>
            <p className="mt-2 text-sm text-white/75">
              Choose your visit type and tell us what you have in mind — we&apos;ll help select the
              silhouette, fabric, and fit that work for you.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {CONSULTATION_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedConsultType(type)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selectedConsultType === type
                      ? 'border-gold-light bg-gold-light text-navy'
                      : 'border-white/20 text-white/80 hover:border-gold-light/60'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="shrink-0">
            <Button
              variant="gold"
              size="lg"
              onClick={() => navigate('/register')}
            >
              <Calendar className="h-4 w-4" />
              Schedule: {selectedConsultType}
            </Button>
          </div>
        </div>
      </section>

      {/* 8. TESTIMONIALS & BESPOKE FAQ */}
      <section id="reviews" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
          <div>
            <Eyebrow>Kind Words</Eyebrow>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
              Made with Care. Loved by You.
            </h2>
          </div>

          <div className="inline-flex rounded-full border border-sand bg-white p-1">
            {['All', 'Suits & Shirts', 'Ethnic & Bridal'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setReviewFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  reviewFilter === tab ? 'bg-navy text-gold-light' : 'text-navy/70 hover:text-navy'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {filteredTestimonials.slice(0, 3).map((review) => (
            <Card key={review.name} soft className="flex flex-col justify-between bg-white">
              <div>
                <div className="flex items-center gap-1 text-gold">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 font-serif text-lg italic leading-relaxed text-navy">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>
              <div className="mt-5 border-t border-sand/60 pt-3">
                <p className="text-sm font-semibold text-navy">— {review.name}</p>
                <p className="text-xs text-bronze">{review.garment}</p>
              </div>
            </Card>
          ))}
        </div>

        {/* Studio FAQ Accordion */}
        <div className="mt-16 grid gap-8 border-t border-sand/80 pt-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>Studio Guide</Eyebrow>
            <h3 className="mt-2 font-serif text-3xl font-semibold text-navy">
              Frequently Asked Questions
            </h3>
            <p className="mt-2 text-sm text-navy/70">
              Quick answers on measurements, production tracking, and complimentary alterations.
            </p>
          </div>
          <div className="space-y-3 lg:col-span-7">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-sand bg-white px-5 py-4 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-navy">{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-bronze transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <p className="mt-3 border-t border-sand/50 pt-3 text-xs leading-relaxed text-navy/75">
                      {faq.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold text-navy shadow-sm transition hover:border-bronze hover:text-bronze"
          >
            <ArrowUp className="h-3.5 w-3.5" /> Back to Top
          </button>
        </div>
      </section>

      {/* Design Quick-View Modal */}
      {quickViewDesign ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gold/30 bg-cream-light shadow-elevated">
            <div className={`relative bg-gradient-to-br ${quickViewDesign.swatch} p-6 text-white`}>
              <button
                type="button"
                onClick={() => setQuickViewDesign(null)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full bg-navy/50 p-1.5 text-white hover:bg-navy"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-light">
                {quickViewDesign.category} • {quickViewDesign.audience}
              </p>
              <h3 className="mt-1 font-serif text-3xl font-semibold">{quickViewDesign.title}</h3>
            </div>
            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-navy/80">{quickViewDesign.details}</p>
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-sand bg-white p-3.5 text-xs">
                <div>
                  <span className="text-navy/55">Recommended Fabric</span>
                  <p className="mt-0.5 font-semibold text-navy">{quickViewDesign.fabric}</p>
                </div>
                <div>
                  <span className="text-navy/55">Stitching Turnaround</span>
                  <p className="mt-0.5 font-semibold text-bronze">{quickViewDesign.days}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="font-serif text-2xl font-semibold text-navy">
                  ₹{quickViewDesign.price.toLocaleString('en-IN')}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setQuickViewDesign(null)}>
                    Close
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setQuickViewDesign(null);
                      navigate('/register');
                    }}
                  >
                    Order This Style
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
