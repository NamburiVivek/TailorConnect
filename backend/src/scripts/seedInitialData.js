import { admin, getFirestoreDb, isFirebaseAdminReady } from '../config/firebaseAdmin.js';

const SEED_CATEGORIES = [
  {
    id: 'col-suits',
    name: 'Suits & Blazers',
    audience: 'Men',
    categoryTag: 'Tailoring Classics',
    startingPrice: 12500,
    stitchingDays: '10–14 days',
    description:
      'Half-canvas and full-canvas two-piece, three-piece, and unstructured blazers crafted to your posture and shoulder pitch.',
    fabrics: ['Super 120s Wool', 'Italian Wool-Silk', 'Belgian Linen'],
    customisations: ['Notch / Peak / Shawl Lapel', 'Horn or Brass Buttons', 'Bemberg Lining', 'Working Cuff'],
    swatch: 'from-[#071D2E] via-[#123650] to-[#00131E]',
    active: true,
  },
  {
    id: 'col-shirts',
    name: 'Tailored Shirts',
    audience: 'Unisex',
    categoryTag: 'Everyday Elevated',
    startingPrice: 2800,
    stitchingDays: '4–6 days',
    description:
      'Crisp dress shirts, relaxed linen resort shirts, and French-cuff formal shirts with custom collar roll and monogramming.',
    fabrics: ['2-Ply Egyptian Cotton', 'Sea-Island Poplin', 'Belgian Linen'],
    customisations: ['Cutaway / Spread / Mandarin Collar', 'Single or French Cuff', 'Placket & Monogram'],
    swatch: 'from-[#1C384E] via-[#2F5878] to-[#102230]',
    active: true,
  },
  {
    id: 'col-sherwanis',
    name: 'Sherwanis & Bandhgalas',
    audience: 'Men',
    categoryTag: 'Ceremonial & Wedding',
    startingPrice: 18000,
    stitchingDays: '14–18 days',
    description:
      'Regal bandhgala jackets, achkans, and embroidered wedding sherwanis paired with tailored churidars or Jodhpuri trousers.',
    fabrics: ['Tussar Raw Silk', 'Micro Velvet', 'Jacquard Brocade'],
    customisations: ['Mandarin Collar Height', 'Antique Zari Buttons', 'Resham Embroidery', 'Stole Pairing'],
    swatch: 'from-[#4E3C26] via-[#7A6141] to-[#2B2014]',
    active: true,
  },
  {
    id: 'col-waistcoats',
    name: 'Waistcoats & Trousers',
    audience: 'Unisex',
    categoryTag: 'Structured Separates',
    startingPrice: 4200,
    stitchingDays: '6–8 days',
    description:
      'High-waisted pleated trousers with side-tab adjusters, Nehru jackets, and tailored waistcoats.',
    fabrics: ['Super 120s Wool', 'Cotton Twill', 'Raw Silk'],
    customisations: ['Double-Pleated / Flat Front', 'Side Tab Adjusters', '5-Button / Double-Breasted Vest'],
    swatch: 'from-[#232930] via-[#3A434D] to-[#13171B]',
    active: true,
  },
  {
    id: 'col-kurtis',
    name: 'Kurtis & Salwar Sets',
    audience: 'Women',
    categoryTag: 'Contemporary Ethnic',
    startingPrice: 4800,
    stitchingDays: '7–10 days',
    description:
      'Tailored straight-cut kurtis, Anarkali silhouettes, shararas, and breathable cotton-silk salwar sets.',
    fabrics: ['Silk Chanderi', 'Mulmul Cotton', 'Pure Linen'],
    customisations: ['Neckline & Back Cutout', 'Sleeve Length & Flare', 'Gota / Thread Border', 'Matching Dupatta'],
    swatch: 'from-[#5D4A3E] via-[#8B7160] to-[#3A2D25]',
    active: true,
  },
  {
    id: 'col-blouses',
    name: 'Sarees & Custom Blouses',
    audience: 'Women',
    categoryTag: 'Precision Draping',
    startingPrice: 3800,
    stitchingDays: '5–8 days',
    description:
      'Contoured saree blouses with zero-gape armholes, padded support, tassel backs, and saree fall/picot finishing.',
    fabrics: ['Katan Silk', 'Tissue Organza', 'Raw Silk'],
    customisations: ['Boat / Sweetheart / Deep-V Back', 'Princess Cut Darting', 'Elbow / Puff Sleeves', 'Dori & Tassels'],
    swatch: 'from-[#632432] via-[#8C374A] to-[#36111A]',
    active: true,
  },
  {
    id: 'col-lehengas',
    name: 'Bridal & Festive Lehengas',
    audience: 'Women',
    categoryTag: 'Couture Heritage',
    startingPrice: 22000,
    stitchingDays: '18–24 days',
    description:
      'Multi-panel flared lehengas balanced at the waist with custom blouse engineering and dual-dupatta draping.',
    fabrics: ['Pure Katan Silk', 'Micro Velvet', 'Silk Organza'],
    customisations: ['16 to 24 Panel Flare', 'Can-Can Volume Level', 'Zardozi / Mirror Work', 'Custom Waistband'],
    swatch: 'from-[#4A121E] via-[#762133] to-[#270910]',
    active: true,
  },
  {
    id: 'col-gowns',
    name: 'Gowns, Dresses & Indo-Western',
    audience: 'Women',
    categoryTag: 'Evening & Fusion',
    startingPrice: 9500,
    stitchingDays: '10–14 days',
    description:
      'Bias-cut evening gowns, cape-draped Indo-Western jumpsuits, and structured cocktail dresses tailored to your height and heel drop.',
    fabrics: ['Silk Crepe', 'Satin Georgette', 'Brocade Blend'],
    customisations: ['Corset / Draped Bodice', 'Train or Floor Hem', 'Concealed Pockets', 'Cape / Belt Detailing'],
    swatch: 'from-[#10382C] via-[#1C5846] to-[#09211A]',
    active: true,
  },
];

const SEED_PRODUCTS = [
  {
    id: 'des-1',
    title: 'Savile Midnight Double-Breasted Suit',
    category: 'Suits & Blazers',
    audience: 'Men',
    occasion: 'Formal',
    fabric: 'Vitale Super 120s Merino Wool',
    colour: 'Midnight Navy',
    price: 16800,
    days: '12 Days',
    swatch: 'from-[#071D2E] via-[#10324B] to-[#00131E]',
    details: 'Peak lapel, natural horn buttons, half-canvas chest construction, and breathable Bemberg lining.',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'],
    customisationOptions: ['Neckline / Collar', 'Sleeve Style', 'Lining', 'Closures & Buttons'],
    linkedFabrics: ['Vitale Super 120s Merino Wool'],
    status: 'Active',
  },
  {
    id: 'des-2',
    title: 'Ivory Raw-Silk Bandhgala Sherwani',
    category: 'Sherwanis & Bandhgalas',
    audience: 'Men',
    occasion: 'Wedding',
    fabric: 'Tussar & Katan Mulberry Silk',
    colour: 'Warm Ivory',
    price: 21500,
    days: '15 Days',
    swatch: 'from-[#4E3C26] via-[#7A6141] to-[#2B2014]',
    details: 'Structured Mandarin collar with antique brass buttons, subtle tonal embroidery, and tailored churidar.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL', 'Custom'],
    customisationOptions: ['Neckline / Collar', 'Embroidery', 'Closures & Buttons', 'Dupatta / Stole'],
    linkedFabrics: ['Tussar & Katan Mulberry Silk'],
    status: 'Active',
  },
  {
    id: 'des-3',
    title: 'Crimson Zardozi Bridal Lehenga',
    category: 'Lehengas',
    audience: 'Women',
    occasion: 'Wedding',
    fabric: 'Tussar & Katan Mulberry Silk',
    colour: 'Crimson',
    price: 28500,
    days: '21 Days',
    swatch: 'from-[#4A121E] via-[#762133] to-[#270910]',
    details: '18-panel flared ghera, engineered sweetheart blouse, balanced waist construction, and scalloped organza dupatta.',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom'],
    customisationOptions: ['Back Cutout / Vent', 'Waist Fitting', 'Length & Flare', 'Embroidery', 'Dupatta / Stole'],
    linkedFabrics: ['Tussar & Katan Mulberry Silk', 'Plush Silk-Touch Micro Velvet'],
    status: 'Active',
  },
  {
    id: 'des-4',
    title: 'Crisp Sea-Island Poplin Dress Shirt',
    category: 'Tailored Shirts',
    audience: 'Unisex',
    occasion: 'Business',
    fabric: '2-Ply Giza Egyptian Cotton Poplin',
    colour: 'Powder Blue',
    price: 3400,
    days: '5 Days',
    swatch: 'from-[#1C384E] via-[#2F5878] to-[#112433]',
    details: 'Floating collar interlining, single-needle side seams, and genuine mother-of-pearl buttons.',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'],
    customisationOptions: ['Neckline / Collar', 'Sleeve Style', 'Closures & Buttons'],
    linkedFabrics: ['2-Ply Giza Egyptian Cotton Poplin', 'Pure Belgian Washed Linen'],
    status: 'Active',
  },
  {
    id: 'des-5',
    title: 'Emerald Draped Evening Gown',
    category: 'Gowns & Dresses',
    audience: 'Women',
    occasion: 'Formal',
    fabric: 'Silk Chanderi & Mulmul Blend',
    colour: 'Emerald',
    price: 13200,
    days: '11 Days',
    swatch: 'from-[#10382C] via-[#1C5846] to-[#09211A]',
    details: 'Bias-cut silhouette with structured inner bodice, concealed side zip, and heel-adjusted floor hem.',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom'],
    customisationOptions: ['Neckline / Collar', 'Back Cutout / Vent', 'Length & Flare', 'Lining'],
    linkedFabrics: ['Silk Chanderi & Mulmul Blend'],
    status: 'Active',
  },
];

const SEED_FABRICS = [
  {
    id: 'fab-1',
    name: 'Vitale Super 120s Merino Wool',
    material: 'Wool',
    origin: 'Biella Mill Finish',
    pricePerMeter: 3400,
    weight: '260 GSM • All-Season',
    availability: 'In Stock',
    colours: [
      { name: 'Midnight Navy', hex: '#0C2338' },
      { name: 'Charcoal', hex: '#2F363D' },
      { name: 'Slate Blue', hex: '#38526B' },
    ],
    compatibleGarments: ['Suits & Blazers', 'Waistcoats & Trousers'],
    care: 'Dry clean only; steam press lightly',
    active: true,
  },
  {
    id: 'fab-2',
    name: '2-Ply Giza Egyptian Cotton Poplin',
    material: 'Cotton',
    origin: 'Fine Long-Staple Weave',
    pricePerMeter: 1150,
    weight: '135 GSM • Crisp Breathable',
    availability: 'In Stock',
    colours: [
      { name: 'Crisp Ivory', hex: '#F6F1E7' },
      { name: 'Sky Blue', hex: '#B8D0E4' },
      { name: 'Ink Navy', hex: '#142638' },
    ],
    compatibleGarments: ['Tailored Shirts', 'Kurtis & Salwar Sets'],
    care: 'Gentle cold wash; medium steam iron',
    active: true,
  },
  {
    id: 'fab-3',
    name: 'Pure Belgian Washed Linen',
    material: 'Linen',
    origin: 'European Flax',
    pricePerMeter: 1650,
    weight: '185 GSM • Summer Drape',
    availability: 'In Stock',
    colours: [
      { name: 'Oatmeal Sand', hex: '#D8C7AF' },
      { name: 'Olive Sage', hex: '#586652' },
      { name: 'Espresso', hex: '#3B2D24' },
    ],
    compatibleGarments: ['Tailored Shirts', 'Suits & Blazers', 'Kurtis & Salwar Sets'],
    care: 'Cold hand wash or dry clean',
    active: true,
  },
  {
    id: 'fab-4',
    name: 'Tussar & Katan Mulberry Silk',
    material: 'Silk',
    origin: 'Handloom Heritage',
    pricePerMeter: 2900,
    weight: '160 GSM • Ceremonial Sheen',
    availability: 'In Stock',
    colours: [
      { name: 'Royal Crimson', hex: '#6F1A2B' },
      { name: 'Antique Gold', hex: '#C69749' },
      { name: 'Emerald', hex: '#184A3B' },
    ],
    compatibleGarments: ['Sherwanis & Bandhgalas', 'Lehengas', 'Sarees & Custom Blouses'],
    care: 'Dry clean only; store in muslin bag',
    active: true,
  },
  {
    id: 'fab-5',
    name: 'Silk Chanderi & Mulmul Blend',
    material: 'Silk',
    origin: 'Artisan Loom',
    pricePerMeter: 1450,
    weight: '110 GSM • Featherlight',
    availability: 'Limited',
    colours: [
      { name: 'Blush Rose', hex: '#D8A39D' },
      { name: 'Champagne', hex: '#E3CFAF' },
      { name: 'Plum', hex: '#4F2845' },
    ],
    compatibleGarments: ['Kurtis & Salwar Sets', 'Gowns, Dresses & Indo-Western'],
    care: 'Dry clean recommended',
    active: true,
  },
  {
    id: 'fab-6',
    name: 'Plush Silk-Touch Micro Velvet',
    material: 'Velvet & Brocade',
    origin: 'Evening Couture Grade',
    pricePerMeter: 3100,
    weight: '310 GSM • Rich Pile',
    availability: 'Limited',
    colours: [
      { name: 'Deep Burgundy', hex: '#541322' },
      { name: 'Forest Pine', hex: '#143629' },
      { name: 'Jet Black', hex: '#14171A' },
    ],
    compatibleGarments: ['Sherwanis & Bandhgalas', 'Bridal & Festive Lehengas', 'Suits & Blazers'],
    care: 'Specialist dry clean only',
    active: true,
  },
];

export async function seedInitialDatabase(dbOverride = null) {
  if (!dbOverride && !isFirebaseAdminReady()) {
    throw new Error('Firebase Admin SDK is not configured in backend/.env.');
  }

  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();

  for (const cat of SEED_CATEGORIES) {
    batch.set(
      db.collection('categories').doc(cat.id),
      { ...cat, createdAt: now, updatedAt: now },
      { merge: true }
    );
  }

  for (const prod of SEED_PRODUCTS) {
    batch.set(
      db.collection('products').doc(prod.id),
      { ...prod, createdAt: now, updatedAt: now },
      { merge: true }
    );
  }

  for (const fab of SEED_FABRICS) {
    batch.set(
      db.collection('fabrics').doc(fab.id),
      { ...fab, createdAt: now, updatedAt: now },
      { merge: true }
    );
  }

  batch.set(
    db.collection('coupons').doc('SHAPE10'),
    {
      code: 'SHAPE10',
      discountType: 'percent',
      value: 10,
      maxDiscount: 1000,
      minOrderAmount: 2000,
      active: true,
      updatedAt: now,
    },
    { merge: true }
  );

  batch.set(
    db.collection('settings').doc('shop'),
    {
      shopName: 'SHAPE',
      tagline: 'MADE TO MEASURE',
      email: 'hello@shape-tailoring.example',
      phone: '+91 98000 00000',
      address: 'Atelier 14, Savile Arcade, Bengaluru',
      taxRate: 5,
      minAdvancePercent: 50,
      workingDays: 'Monday – Saturday',
      workingHours: '10:30 AM – 8:00 PM',
      slotDuration: '30 mins',
      maxPerSlot: 2,
      cancellationPolicy: 'Free rescheduling up to 12 hours before fitting slot.',
      alterationPolicy: 'Complimentary trial-fitting adjustments on all bespoke orders.',
      showReviewsPublic: true,
      showFabricStockPublic: true,
      onlineAppointmentsEnabled: true,
      razorpayEnabled: true,
      resendEnabled: true,
      whatsappEnabled: false,
      updatedAt: now,
    },
    { merge: true }
  );

  batch.set(
    db.collection('settings').doc('availability'),
    {
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      startTime: '10:30 AM',
      endTime: '08:00 PM',
      slotDurationMins: 30,
      breakWindow: '01:30 PM – 02:30 PM',
      maxPerSlot: 2,
      holidays: ['2026-12-25', '2027-01-01'],
      updatedAt: now,
    },
    { merge: true }
  );

  await batch.commit();

  return {
    categories: SEED_CATEGORIES.length,
    products: SEED_PRODUCTS.length,
    fabrics: SEED_FABRICS.length,
    coupons: 1,
    settings: 2,
  };
}

if (process.argv[1] && process.argv[1].endsWith('seedInitialData.js')) {
  seedInitialDatabase()
    .then((counts) => {
      console.log('Seeded SHAPE Firestore collections:', counts);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exit(1);
    });
}
