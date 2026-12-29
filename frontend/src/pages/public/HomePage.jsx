import { useEffect, useRef, useState } from 'react';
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
  UserCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import catEthnicImg from '../../assets/cat-ethnic.jpg';
import catShirtsImg from '../../assets/cat-shirts.jpg';
import catWomensImg from '../../assets/cat-womens.jpg';
import craftDetailsImg from '../../assets/craft-details.jpg';
import heroTailorImg from '../../assets/hero-tailor.jpg';
import { Button, Card, Eyebrow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  fetchPublicReviewsApi,
  loadFavouriteIds,
  syncToggleFavouriteId,
} from '../../services/catalogService';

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
    icon: UserCheck,
    title: 'Trial Fit Guarantee',
    subtitle: 'Complimentary adjustments before final press',
    target: '#reviews',
  },
];

const SHOWCASE_CATEGORIES = [
  {
    id: 'shirts',
    name: 'Shirts',
    tagline: 'Everyday, Elevated',
    audience: 'Men & Women',
    startingPrice: 2800,
    image: catShirtsImg,
    filterMatch: 'Shirts',
  },
  {
    id: 'suits',
    name: 'Suits & Blazers',
    tagline: 'Sharp & Timeless',
    audience: 'Men & Unisex',
    startingPrice: 12500,
    image: heroTailorImg,
    filterMatch: 'Suits & Blazers',
  },
  {
    id: 'ethnic',
    name: 'Ethnic Wear',
    tagline: 'Tradition, Reimagined',
    audience: 'Men & Women',
    startingPrice: 18000,
    image: catEthnicImg,
    filterMatch: 'Sherwanis & Bandhgalas',
  },
  {
    id: 'couture',
    name: 'Dresses & Lehengas',
    tagline: 'Elegant & Custom',
    audience: 'Women',
    startingPrice: 9500,
    image: catWomensImg,
    filterMatch: 'Kurtis & Lehengas',
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Style & Fabric Consultation',
    duration: '30 mins • In-Studio',
    summary:
      'Explore silhouettes, lapel or neckline cuts, and handpicked cloth swatches balanced for season, drape, and occasion.',
    highlights: ['Curated fabric pairings', 'Collar, sleeve & lining choices', 'Transparent upfront quote'],
  },
  {
    step: '02',
    title: 'Precision Measurement Profile',
    duration: '20 mins • Saved Forever',
    summary:
      'Our master fitter captures posture, shoulder pitch, and 22 body points once—stored in your portal for effortless future orders.',
    highlights: ['Versioned measurement history', 'Supports cm & inches', 'Free fit updates anytime'],
  },
  {
    step: '03',
    title: 'Pattern Drafting & Stitching',
    duration: '7–14 Days • Master Atelier',
    summary:
      'An individual paper pattern is cut per client and tracked live from Cutting and Stitching through Finishing and Quality Check.',
    highlights: ['4-step live order tracker', 'Horn & mother-of-pearl trim', '6-point QC inspection'],
  },
  {
    step: '04',
    title: 'Trial Fitting & Final Press',
    duration: '15 mins • Studio Pickup',
    summary:
      'Experience your first basted try-on with complimentary micro-adjustments before steam pressing and breathable garment-bag delivery.',
    highlights: ['Complimentary trial tweaks', 'Fit notes archived per order', 'Instant pickup alerts'],
  },
];

const GALLERY_FILTERS = [
  'All Designs',
  'Suits & Blazers',
  'Shirts',
  'Sherwanis & Bandhgalas',
  'Kurtis & Lehengas',
  'Gowns & Dresses',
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
    image: heroTailorImg,
    details: 'Peak lapel, natural horn buttons, half-canvas chest structure, and breathable Bemberg lining.',
  },
  {
    id: 'des-2',
    title: 'Ivory Raw-Silk Bandhgala Sherwani',
    category: 'Sherwanis & Bandhgalas',
    audience: 'Men',
    fabric: 'Textured Tussar & Raw Silk',
    price: 21500,
    days: '15 Days',
    image: catEthnicImg,
    details: 'Mandarin collar with antique brass buttons, tonal resham embroidery, and tailored churidar.',
  },
  {
    id: 'des-3',
    title: 'Crimson Zardozi Bridal Lehenga',
    category: 'Kurtis & Lehengas',
    audience: 'Women',
    fabric: 'Pure Katan Silk & Organza',
    price: 28500,
    days: '21 Days',
    image: catWomensImg,
    details: 'Custom blouse neckline, 18-panel flared ghera, balanced waist structure, and scalloped dupatta.',
  },
  {
    id: 'des-4',
    title: 'Crisp Sea-Island Poplin Dress Shirt',
    category: 'Shirts',
    audience: 'Men & Women',
    fabric: '2-Ply Egyptian Cotton',
    price: 3400,
    days: '5 Days',
    image: catShirtsImg,
    details: 'Cutaway collar, single-needle side seams, mother-of-pearl buttons, and discreet cuff monogram.',
  },
  {
    id: 'des-5',
    title: 'Burgundy Hand-Embroidered Couture Gown',
    category: 'Gowns & Dresses',
    audience: 'Women',
    fabric: 'Silk Crepe & Zari Thread',
    price: 14900,
    days: '14 Days',
    image: catWomensImg,
    details: 'Contoured inner bodice, concealed side zip, heel-calibrated floor hem, and hand-finished neckline.',
  },
  {
    id: 'des-6',
    title: 'Bespoke Workshop Two-Piece Blazer',
    category: 'Suits & Blazers',
    audience: 'Men',
    fabric: 'Italian Wool-Silk Blend',
    price: 18400,
    days: '13 Days',
    image: craftDetailsImg,
    details: 'Hand-basted shoulder roll, functional surgeon cuffs, and custom pocket-square lining.',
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
    quote: 'The fit was exactly what I wanted. The attention to detail across the shoulders was wonderful.',
  },
  {
    name: 'Priya S.',
    garment: 'Bridal Silk Lehenga & Blouse',
    category: 'Ethnic & Bridal',
    quote: 'A lovely experience from choosing the raw silk swatch to the final blouse fitting.',
  },
  {
    name: 'Karthik M.',
    garment: '3x Sea-Island Cotton Shirts',
    category: 'Suits & Shirts',
    quote: 'Professional, personal, and beautifully finished. Having my measurements saved makes reordering effortless.',
  },
  {
    name: 'Meera V.',
    garment: 'Chanderi Kurti & Palazzo Set',
    category: 'Ethnic & Bridal',
    quote: 'Tracking my outfit live from stitching to ready-for-pickup gave me complete peace of mind.',
  },
  {
    name: 'Rohan K.',
    garment: 'Ivory Bandhgala Sherwani',
    category: 'Ethnic & Bridal',
    quote: 'Felt weightless and crisp through a six-hour wedding reception—truly bespoke craftsmanship.',
  },
  {
    name: 'Ananya D.',
    garment: 'Structured Linen Blazer',
    category: 'Suits & Shirts',
    quote: 'Clean drape, breathable lining, and zero gape around the collar. Worth every visit.',
  },
];

const FAQS = [
  {
    q: 'Do I need my measurements ready before creating an account?',
    a: 'Not at all. You can skip the measurement step during sign-up and either add them later or book a 20-minute in-studio measurement session.',
  },
  {
    q: 'How are my orders tracked inside the portal?',
    a: 'Every garment updates across four clear milestones—Confirmed, Stitching, Finishing, and Ready—directly reflecting our 6-stage atelier workflow.',
  },
  {
    q: 'Are trial fitting adjustments included?',
    a: 'Yes. Complimentary trial-fitting micro-adjustments are included on every new bespoke outfit before final pressing.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, role, user, isFirebaseMode, updateCustomerProfile, loginAsCustomer, loginAsAdmin } = useAuth();
  const galleryScrollRef = useRef(null);

  const [audienceFilter, setAudienceFilter] = useState('All');
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const [galleryFilter, setGalleryFilter] = useState('All Designs');
  const [favourites, setFavourites] = useState(() =>
    isFirebaseMode && isAuthenticated ? user?.favouriteDesignIds || [] : loadFavouriteIds()
  );
  const [quickViewDesign, setQuickViewDesign] = useState(null);

  const [selectedGarmentId, setSelectedGarmentId] = useState('suit');
  const [selectedFabricId, setSelectedFabricId] = useState('wool');
  const [selectedFit, setSelectedFit] = useState('Regular Fit');

  const [selectedConsultType, setSelectedConsultType] = useState(CONSULTATION_TYPES[0]);
  const [reviewFilter, setReviewFilter] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [liveReviews, setLiveReviews] = useState([]);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchPublicReviewsApi().then(setLiveReviews).catch(() => {});
  }, [isFirebaseMode]);

  const activeProcess = PROCESS_STEPS[activeProcessStep];

  const filteredCategories = SHOWCASE_CATEGORIES.filter((cat) => {
    if (audienceFilter === 'All') return true;
    return cat.audience.includes(audienceFilter);
  });

  const filteredGallery = DESIGN_GALLERY.filter(
    (item) => galleryFilter === 'All Designs' || item.category === galleryFilter
  );

  const sourceTestimonials = isFirebaseMode
    ? liveReviews.map((r) => ({
        name: r.customerName || 'Client',
        garment: r.product || 'Bespoke Garment',
        category:
          /lehenga|saree|kurti|sherwani|blouse|ethnic/i.test(r.productCategory || r.product || '')
            ? 'Ethnic & Bridal'
            : 'Suits & Shirts',
        quote: r.comment || r.text || '',
        rating: r.rating || 5,
      }))
    : TESTIMONIALS;

  const filteredTestimonials = sourceTestimonials.filter(
    (t) => reviewFilter === 'All' || t.category === reviewFilter
  );

  const chosenGarment =
    CONFIGURATOR_GARMENTS.find((g) => g.id === selectedGarmentId) || CONFIGURATOR_GARMENTS[0];
  const chosenFabric =
    CONFIGURATOR_FABRICS.find((f) => f.id === selectedFabricId) || CONFIGURATOR_FABRICS[0];
  const estimatedPrice = chosenGarment.basePrice + chosenFabric.addPrice;
  const estimatedDays = chosenGarment.baseDays + chosenFabric.addDays;

  const handleToggleFav = async (id) => {
    const next = await syncToggleFavouriteId(id, favourites);
    setFavourites(next);
    if (isFirebaseMode && isAuthenticated) {
      updateCustomerProfile({ favouriteDesignIds: next });
    }
  };

  const scrollGallery = (direction) => {
    galleryScrollRef.current?.scrollBy({ left: direction * 340, behavior: 'smooth' });
  };

  const handleCategoryClick = (filterMatch) => {
    setGalleryFilter(filterMatch);
    document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePreviewPortal = (portal) => {
    if (isFirebaseMode) {
      if (portal === 'customer') {
        navigate(isAuthenticated && role === 'customer' ? '/account' : '/login');
      } else {
        navigate(isAuthenticated && role === 'admin' ? '/admin/dashboard' : '/admin/login');
      }
      return;
    }

    if (portal === 'customer') {
      loginAsCustomer();
      navigate('/account');
    } else {
      loginAsAdmin();
      navigate('/admin/dashboard');
    }
  };

  const bookingTarget =
    isAuthenticated && role === 'customer' ? '/account/appointments/book' : '/register';

  return (
    <div className="relative">
      {/* 1. FULL-BLEED ATELIER HERO */}
      <section className="relative overflow-hidden bg-navy text-white">
        <img
          src={heroTailorImg}
          alt="SHAPE bespoke tailoring suit on mannequin in warm studio lighting"
          className="absolute inset-0 h-full w-full object-cover object-right opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, #00131E 0%, #00131E 38%, rgba(0, 19, 30, 0.80) 60%, rgba(0, 19, 30, 0.25) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,19,30,0.45) 0%, transparent 28%, rgba(0,19,30,0.75) 100%)',
          }}
        />

        <div className="relative mx-auto flex min-h-[480px] max-w-7xl flex-col justify-between px-4 py-12 sm:px-6 lg:min-h-[600px] lg:px-8 lg:py-20">
          <div className="max-w-xl">
            <Eyebrow light>Crafted Around You • Bespoke Atelier</Eyebrow>
            <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-[4.5rem]">
              Your Style.
              <br />
              <span className="italic font-medium text-gold-light">Your Fit.</span>
              <br />
              Your Story.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
              Experience the art of personal tailoring — finely crafted men&apos;s and women&apos;s
              garments, curated fabrics, and a fit that feels uniquely yours.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button variant="gold" size="lg" onClick={() => navigate('/collections')}>
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="darkOutline"
                size="lg"
                className="bg-navy/40 backdrop-blur-sm"
                onClick={() => navigate(bookingTarget)}
              >
                <Calendar className="h-4 w-4 text-gold-light" />
                Book a Consultation
              </Button>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-white/70">
            <div className="flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-gold-light" /> Men&apos;s &amp; Women&apos;s Bespoke
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-gold-light" /> Saved Measurement History
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-navy/70 px-3.5 py-1.5 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-light" />
              <span>{isFirebaseMode ? 'Portals:' : 'Quick Preview:'}</span>
              <button
                type="button"
                onClick={() => handlePreviewPortal('customer')}
                className="font-semibold text-gold-light hover:underline"
              >
                Customer Portal
              </button>
              <span className="text-white/30">|</span>
              <button
                type="button"
                onClick={() => handlePreviewPortal('admin')}
                className="font-semibold text-white hover:text-gold-light hover:underline"
              >
                Tailor Admin
              </button>
            </div>
          </div>
        </div>

        {/* 2. VALUE STRIP SCROLLER */}
        <div className="relative overflow-hidden border-t border-gold/15 bg-navy-800/90 backdrop-blur-sm">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-navy-800 to-transparent sm:w-14" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-navy-800 to-transparent sm:w-14" />
          <div className="animate-shape-marquee">
            {[0, 1].map((loopIndex) => (
              <div key={loopIndex} className="flex shrink-0">
                {VALUE_PROPS.map((prop) => {
                  const Icon = prop.icon;
                  return (
                    <a
                      key={`${loopIndex}-${prop.title}`}
                      href={prop.target}
                      className="flex shrink-0 items-center gap-3.5 border-r border-white/10 px-5 py-4 transition hover:bg-white/[0.04] sm:gap-4 sm:px-8 sm:py-5"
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

      {/* 3. MADE FOR EVERY OCCASION (Editorial Photo Cards) */}
      <section id="collections" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
          <div>
            <Eyebrow>Explore Our Work</Eyebrow>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-5xl">
              Made for Every Occasion
            </h2>
            <p className="mt-2 max-w-xl text-sm text-navy/70">
              From everyday essentials to wedding couture, discover the silhouette tailored for you.
            </p>
          </div>

          <div className="flex flex-wrap justify-center rounded-full border border-sand bg-white p-1 shadow-sm">
            {[
              ['All', 'All Collections'],
              ['Men', "Men's Bespoke"],
              ['Women', "Women's Couture"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAudienceFilter(key)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-4 ${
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

        <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {filteredCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryClick(cat.filterMatch)}
              className="group relative h-64 overflow-hidden rounded-2xl border border-sand bg-navy text-left shadow-card transition duration-300 hover:-translate-y-1.5 hover:shadow-elevated sm:h-80"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,19,30,0.12) 0%, rgba(0,19,30,0.45) 55%, rgba(0,19,30,0.92) 100%)',
                }}
              />
              <div className="relative flex h-full flex-col justify-between p-5 text-white">
                <span className="w-fit rounded-full border border-white/25 bg-navy/60 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm">
                  From ₹{cat.startingPrice.toLocaleString('en-IN')}
                </span>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-white">{cat.name}</h3>
                    <p className="mt-0.5 text-xs text-white/75">{cat.tagline}</p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white transition group-hover:border-gold-light group-hover:bg-gold-light group-hover:text-navy">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. THE DIFFERENCE IS IN THE DETAILS (Macro Craft Photo + Interactive Stepper) */}
      <section id="about" className="relative overflow-hidden bg-navy text-white">
        <div className="mx-auto grid max-w-7xl items-stretch lg:grid-cols-12">
          {/* Left Studio Craft Photo */}
          <div className="relative min-h-[240px] sm:min-h-[320px] lg:col-span-5 lg:min-h-[540px]">
            <img
              src={craftDetailsImg}
              alt="Master tailor stitching wool fabric in the SHAPE atelier"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 hidden lg:block"
              style={{
                background:
                  'linear-gradient(90deg, rgba(0,19,30,0.15) 0%, rgba(0,19,30,0.55) 75%, #00131E 100%)',
              }}
            />
            <div
              className="absolute inset-0 lg:hidden"
              style={{
                background:
                  'linear-gradient(180deg, transparent 35%, #00131E 100%)',
              }}
            />
          </div>

          {/* Right Bespoke Story & Stepper */}
          <div className="relative px-4 py-12 sm:px-6 lg:col-span-7 lg:px-12 lg:py-16">
            <Eyebrow light>A Little About Us</Eyebrow>
            <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              The Difference is <span className="italic text-gold-light">in the Details.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">
              Great clothing begins with understanding the person who wears it. Select any step
              below to explore how we turn cloth and measurements into your signature fit.
            </p>

            {/* Step Pills */}
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PROCESS_STEPS.map((item, idx) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveProcessStep(idx)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    activeProcessStep === idx
                      ? 'border-gold bg-gold/15 text-gold-light'
                      : 'border-white/15 bg-white/[0.03] text-white/75 hover:border-white/30'
                  }`}
                >
                  <span className="block font-serif text-lg font-semibold">{item.step}</span>
                  <span className="mt-0.5 block truncate text-[11px] font-medium">{item.title}</span>
                </button>
              ))}
            </div>

            {/* Active Step Detail Card */}
            <div className="mt-5 rounded-2xl border border-gold/25 bg-navy-800/90 p-6 shadow-elevated">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-2xl font-semibold text-white">
                  {activeProcess.title}
                </h3>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-semibold text-gold-light">
                  <Clock className="h-3 w-3" /> {activeProcess.duration}
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-white/75">{activeProcess.summary}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {activeProcess.highlights.map((h) => (
                  <div
                    key={h}
                    className="flex items-center gap-2 rounded-lg border border-white/10 bg-navy/70 px-3 py-2 text-xs text-white/85"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0 text-gold-light" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE DESIGN GALLERY (Photo Carousel) */}
      <section id="gallery" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <Eyebrow>Find Your Inspiration</Eyebrow>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-5xl">
            The Design Gallery
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-navy/70">
            Browse curated looks, save favourites ({favourites.length} saved), or inspect fabric and
            stitching details.
          </p>
        </div>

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

        <div
          ref={galleryScrollRef}
          className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
        >
          {filteredGallery.map((item) => {
            const isSaved = favourites.includes(item.id);
            return (
              <div
                key={item.id}
                className="group w-[260px] shrink-0 snap-start overflow-hidden rounded-2xl border border-sand bg-white shadow-card transition hover:-translate-y-1 sm:w-[320px]"
              >
                <div className="relative h-56 overflow-hidden bg-navy">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,19,30,0.20) 0%, rgba(0,19,30,0.15) 45%, rgba(0,19,30,0.88) 100%)',
                    }}
                  />
                  <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
                    <span className="rounded-full border border-white/25 bg-navy/60 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                      {item.audience}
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
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-gold-light">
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
                    <span className="font-serif text-xl font-semibold text-navy">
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
                <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-5xl">
                  Curate Your Look &amp; Estimate
                </h2>
                <p className="mt-2 text-sm text-navy/70">
                  Pair any garment silhouette with our cloth library and fit profile for an instant
                  studio estimate.
                </p>
              </div>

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
                          : 'border-sand bg-white/75 hover:border-bronze'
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

              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-navy/65">
                  3. Select Fit Preference
                </p>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-sand bg-white p-1 sm:inline-flex">
                  {FIT_OPTIONS.map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => setSelectedFit(fit)}
                      className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition sm:px-4 ${
                        selectedFit === fit ? 'bg-gold-light text-navy' : 'text-navy/70 hover:text-navy'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>
            </div>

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
                    onClick={() => navigate(bookingTarget)}
                  >
                    Start Custom Order <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/fabrics')}>
                    Explore Fabrics
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 7. APPOINTMENT CTA RIBBON */}
      <section id="appointment-cta" className="bg-navy py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
              <span className="text-gold-light">Good Style</span> Starts with a Conversation.
            </h2>
            <p className="mt-2 text-sm text-white/75">
              Tell us what you have in mind. We&apos;ll help you choose the design, fabric, and fit
              that work for you.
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
            <Button variant="gold" size="lg" onClick={() => navigate(bookingTarget)}>
              <Calendar className="h-4 w-4" />
              Schedule: {selectedConsultType}
            </Button>
          </div>
        </div>
      </section>

      {/* 8. KIND WORDS (Testimonials) & FAQ */}
      <section id="reviews" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
          <div>
            <Eyebrow>Kind Words</Eyebrow>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-5xl">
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
          {filteredTestimonials.length === 0 ? (
            <Card className="md:col-span-3 bg-cream-light/70 py-10 text-center text-xs text-navy/65">
              Published client reviews will appear here once approved by the studio.
            </Card>
          ) : (
            filteredTestimonials.slice(0, 3).map((review, idx) => (
              <Card key={`${review.name}-${idx}`} className="relative flex flex-col justify-between bg-cream-light/70">
                <div>
                  <span className="font-serif text-5xl leading-none text-gold-soft/70" aria-hidden="true">
                    &ldquo;
                  </span>
                  <p className="mt-1 font-serif text-lg italic leading-relaxed text-navy">
                    {review.quote}
                  </p>
                </div>
                <div className="mt-5 border-t border-sand/60 pt-3">
                  <div className="flex items-center gap-1 text-gold">
                    {Array.from({ length: review.rating || 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-navy">— {review.name}</p>
                  <p className="text-xs text-bronze">{review.garment}</p>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Studio FAQ */}
        <div className="mt-16 grid gap-8 border-t border-sand/80 pt-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>Studio Guide</Eyebrow>
            <h3 className="mt-2 font-serif text-3xl font-semibold text-navy">
              Frequently Asked Questions
            </h3>
            <p className="mt-2 text-sm text-navy/70">
              Quick answers on measurements, order milestones, and trial fitting adjustments.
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light shadow-elevated">
            <div className="relative h-56 bg-navy text-white">
              <img
                src={quickViewDesign.image}
                alt={quickViewDesign.title}
                className="h-full w-full object-cover opacity-80"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,19,30,0.2) 0%, rgba(0,19,30,0.9) 100%)',
                }}
              />
              <button
                type="button"
                onClick={() => setQuickViewDesign(null)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-full bg-navy/60 p-1.5 text-white hover:bg-navy"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-5 left-6 right-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-gold-light">
                  {quickViewDesign.category} • {quickViewDesign.audience}
                </p>
                <h3 className="mt-1 font-serif text-3xl font-semibold">{quickViewDesign.title}</h3>
              </div>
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
                      navigate(bookingTarget);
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
