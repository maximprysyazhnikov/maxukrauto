import type { Product, SiteContent } from '../types.ts';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandName: 'MAXUKRAUTO',
  navCatalog: 'Parts & Services',
  navProcess: 'How It Works',
  navCalculator: 'Custom Quote',
  navTrack: 'Track Order',
  cartButtonLabel: 'Cart',
  heroTitle: 'Full-Service Mobile Auto Repair At Your Location',
  heroSubtitle:
    'Certified mobile diagnostics, brakes, suspension, starters, alternators, A/C, and electrical repair across Exton, PA. Browse estimated service ranges or request a custom driveway dispatch without waiting on a tow truck.',
  heroPrimaryCta: 'Explore Parts & Services',
  heroSecondaryCta: 'Estimate Custom Job',
  heroMediaMode: 'showcase',
  heroVideoUrl: '',
  heroImage: '/src/assets/images/hero_mobile_mechanic_1797469821010.jpg',
  advantages: [
    {
      title: 'We Come To You',
      description: 'Home driveway, office parking lot, or roadside service across Exton and Chester County.'
    },
    {
      title: 'Factory-Level Diagnostics',
      description: 'Bi-directional OBD-II telemetry, live waveform testing, and no-start root-cause troubleshooting.'
    },
    {
      title: 'OEM & Ceramic Parts',
      description: 'Direct-fit rotors, forged suspension arms, and tested electrical assemblies installed cleanly.'
    },
    {
      title: '12-Month Workmanship Warranty',
      description: 'Estimated price ranges upfront, with exact final cost confirmed after on-site inspection.'
    }
  ],
  catalogTitle: 'Service Packages & OEM Kits',
  catalogSubtitle:
    'Listed prices show typical min–max ranges across standard passenger vehicles. Exact final pricing is confirmed after on-site diagnostics and fastener/parts inspection.',
  customCardTitle: 'Custom Repair or Multi-System Job',
  customCardDescription:
    'Need custom wiring diagnostics, multi-axle suspension work, fleet maintenance, or parts sourced to your VIN? Calculate an estimated min–max range in seconds.',
  customCardCta: 'Open Custom Calculator',
  processTitle: 'Three Steps From Fault To Road-Ready',
  processSubtitle: 'Built around your schedule so you never lose a workday sitting in a shop waiting room.',
  processSteps: [
    {
      title: '01. Select Service or Submit VIN',
      description:
        'Pick a service kit from the catalog or enter your vehicle symptoms, scope, and distance in our custom estimator.'
    },
    {
      title: '02. On-Site Inspection & Exact Quote',
      description:
        'We inspect the vehicle on location, verify OEM fitment and fastener condition, and confirm the exact total before major work begins.'
    },
    {
      title: '03. Precision Repair & Road Test',
      description:
        'Your repair is completed cleanly at your location, torque-checked, road-tested, and documented on your service invoice.'
    }
  ],
  testimonialQuote:
    'My SUV refused to crank in the office lot before a family trip. MAXUKRAUTO arrived in Exton within two hours, isolated a failing starter solenoid and corroded ground strap on the spot, and had me driving home before 5 PM.',
  testimonialAuthor: 'Daniel Kovalenko',
  testimonialRole: 'Exton, PA · 2019 Audi Q7 Owner',
  testimonialOutcome: 'Same-day no-start diagnosis & starter replacement — saved $240 in towing.',
  materialsTitle: 'Parts Provenance & Testing Standards',
  materialsSubtitle:
    'Every mobile bay carries dealership-grade diagnostic hardware and vetted OEM-equivalent components.',
  warrantyHeadline: '12-Month / 12,000-Mile Mobile Repair Guarantee',
  warrantyDetails:
    'All ceramic brake hardware, remanufactured alternators, forged control arms, and electrical repairs include documented torque verification and post-repair fault clearing.',
  materialsList: [
    {
      title: 'Ceramic & Coated Rotors',
      spec: 'Geomet anti-corrosion coating & low-dust ceramic friction compounds'
    },
    {
      title: 'Oscilloscope & OBD-II Telemetry',
      spec: 'Live CAN-bus, injector pulse, and parasitic draw millivolt profiling'
    },
    {
      title: 'Forged Alloy Suspension',
      spec: 'OEM-durometer bushings and pre-greased heavy-duty ball joints'
    },
    {
      title: 'Sealed Weather-Pack Wiring',
      spec: 'Adhesive-lined heat shrink and OEM-gauge copper harnesses'
    }
  ],
  calculatorTitle: 'Interactive Custom Job & Parts Estimator',
  calculatorSubtitle:
    'Configure repair type, parts grade, vehicle scope, and distance from Exton, PA for an estimated min–max range. Final exact pricing is locked in after on-site diagnostics.',
  calculatorSubmitLabel: 'Submit Custom Request',
  freeShippingThreshold: 250,
  flatShippingFee: 25,
  shippingLabel: 'Exton Area Mobile Dispatch / Delivery',
  paymentMethods: [
    'Pay On-Site (Card or Cash)',
    'Zelle / Bank Transfer',
    'Invoice Upon Completion'
  ],
  footerCity: 'Exton, PA',
  footerAddress: 'Serving Exton, Downingtown, West Chester, Malvern & Chester County',
  footerHours: 'Mon–Sat: 7:00 AM – 7:00 PM · Emergency Dispatch Available',
  footerPhone: '484-745-4346',
  footerEmail: 'maxukrauto@gmail.com',
  footerInstagram: '@maxautoukr',
  footerTagline: 'Mobile Mechanic · We Come To You',
  footerWarrantyNote: 'Licensed mobile automotive repair & parts supply. Transparent estimates, zero tow fees.',
  pricingRangeNote:
    'Shown prices are estimated min–max ranges. Exact final cost is confirmed on-site after physical inspection & diagnostics before work begins.',
  trackerTitle: 'Track Order or Repair Status',
  trackerSubtitle: 'Enter your order number (e.g. MUA-1001) to view real-time workshop progress.'
};

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod-diagnostics',
    slug: 'full-system-diagnostics',
    name: 'Check Engine & No-Start Diagnostics',
    category: 'Diagnostics',
    basePrice: 95,
    maxBasePrice: 225,
    turnaround: 'Same-day · 45–90 min on-site',
    inStock: true,
    badgeText: 'Most Requested',
    shortDescription:
      'Comprehensive OBD-II module scan, live sensor stream analysis, and starter/battery voltage drop testing at your driveway.',
    fullDescription:
      'Eliminate guesswork before replacing expensive components. Our mobile diagnostic session covers full-module fault retrieval, live fuel-trim and ignition waveform inspection, starter draw profiling, and a written repair roadmap with exact final pricing.',
    specs: [
      'Full ECU, ABS, SRS & Transmission module scan',
      'Battery CCA load test & starter amp-draw check',
      'Written diagnostic report with exact repair quote',
      'Diagnostic fee credited toward approved same-week repair'
    ],
    imageUrl: '/src/assets/images/product_diagnostic_scan_1797469821256.jpg',
    sortOrder: 1,
    variants: [
      {
        id: 'diag-obd',
        label: 'Check Engine OBD-II & Live Sensor Scan',
        price: 95,
        maxPrice: 135,
        turnaround: 'Same-day · 45–60 min',
        sku: 'MUA-DIAG-01'
      },
      {
        id: 'diag-nostart',
        label: 'No-Start & Parasitic Draw Lab',
        price: 145,
        maxPrice: 210,
        turnaround: 'Same-day · 60–120 min',
        sku: 'MUA-DIAG-02'
      },
      {
        id: 'diag-ppi',
        label: 'Pre-Purchase Full Vehicle Inspection',
        price: 175,
        maxPrice: 245,
        turnaround: 'Scheduled · 90–120 min',
        sku: 'MUA-DIAG-03'
      }
    ]
  },
  {
    id: 'prod-brakes',
    slug: 'ceramic-brake-service-kit',
    name: 'Brake Pads, Rotors & Caliper Service',
    category: 'Brakes',
    basePrice: 320,
    maxBasePrice: 840,
    turnaround: '1–2 days · 1.5–3 hrs mobile install',
    inStock: true,
    badgeText: 'OEM Ceramic',
    shortDescription:
      'Quiet, low-dust ceramic brake pads paired with coated ventilated rotors, slide-pin lubrication, and on-site caliper service.',
    fullDescription:
      'Complete axle brake overhaul performed cleanly in your driveway. Range reflects rotor size, electronic parking brake calibration, or seized caliper brackets verified on inspection.',
    specs: [
      'High-carbon coated ventilated brake rotors',
      'Low-dust, noise-shimmed ceramic brake pads',
      'Caliper slide-pin cleaning & ceramic boot grease',
      'Torqued lug nuts & bedding-in road check'
    ],
    imageUrl: '/src/assets/images/product_brake_kit_1797469821294.jpg',
    sortOrder: 2,
    variants: [
      {
        id: 'brk-rear',
        label: 'Rear Axle Pads & Rotors (Parts + Labor)',
        price: 320,
        maxPrice: 440,
        turnaround: 'Next-day · 90–120 min',
        sku: 'MUA-BRK-R1'
      },
      {
        id: 'brk-front',
        label: 'Front Axle Pads & Rotors (Parts + Labor)',
        price: 345,
        maxPrice: 475,
        turnaround: 'Next-day · 90–120 min',
        sku: 'MUA-BRK-F1'
      },
      {
        id: 'brk-full',
        label: 'Four-Wheel Complete Brake Overhaul',
        price: 625,
        maxPrice: 840,
        turnaround: '1–2 days · 2.5–3.5 hrs',
        sku: 'MUA-BRK-ALL'
      }
    ]
  },
  {
    id: 'prod-starter-alt',
    slug: 'starter-alternator-replacement',
    name: 'Starters & Alternators Test & Replace',
    category: 'Starting & Charging',
    basePrice: 85,
    maxBasePrice: 680,
    turnaround: 'Same-day / Next-day · 1–3 hrs',
    inStock: true,
    badgeText: 'Rapid Dispatch',
    shortDescription:
      'Bench-verified charging diagnostics and direct-fit replacement for failed starters, alternators, and serpentine drive belts.',
    fullDescription:
      'Stranded with a dead crank or battery warning light? We test ripple voltage, alternator output under load, and starter solenoid signal before confirming the exact OEM part and labor cost for your engine layout.',
    specs: [
      'Ripple & voltage-drop charging system audit',
      '100% load-tested starter or high-output alternator',
      'Battery terminal cleaning & anti-corrosion seal',
      'Serpentine belt tension inspection included'
    ],
    imageUrl: '/src/assets/images/product_starter_alternator_1797469821497.jpg',
    sortOrder: 3,
    variants: [
      {
        id: 'chr-test',
        label: 'On-Site Charging & Starter Test Only',
        price: 85,
        maxPrice: 125,
        turnaround: 'Same-day · 45 min',
        sku: 'MUA-CHG-01'
      },
      {
        id: 'chr-starter',
        label: 'Heavy-Duty Starter Assembly + Install',
        price: 375,
        maxPrice: 540,
        turnaround: 'Next-day · 1.5–3 hrs',
        sku: 'MUA-STR-02'
      },
      {
        id: 'chr-alt',
        label: 'OEM High-Output Alternator + Belt Check',
        price: 440,
        maxPrice: 680,
        turnaround: 'Next-day · 2–3.5 hrs',
        sku: 'MUA-ALT-03'
      }
    ]
  },
  {
    id: 'prod-suspension',
    slug: 'suspension-control-arms-struts',
    name: 'Control Arms, Struts & Suspension Kit',
    category: 'Suspension',
    basePrice: 265,
    maxBasePrice: 1050,
    turnaround: '1–3 days · 2–4 hrs on-site',
    inStock: true,
    badgeText: 'Heavy-Duty',
    shortDescription:
      'Eliminate clunks, wandering steering, and uneven tire wear with forged control arms, loaded quick-struts, and sway bar links.',
    fullDescription:
      'Precision suspension restoration for sedans, crossovers, and light trucks. Final range accounts for rusted/seized alignment bolts or multi-link aluminum arm configurations inspected on site.',
    specs: [
      'Forged aluminum or stamped steel OEM control arms',
      'Pre-assembled coilover struts with upper mounts',
      'Heavy-duty greasable or sealed sway bar links',
      'Ride-height bushing preload & fastener torque verification'
    ],
    imageUrl: '/src/assets/images/product_suspension_kit_1797469821633.jpg',
    sortOrder: 4,
    variants: [
      {
        id: 'sus-links',
        label: 'Sway Bar Links & Ball Joint Pair',
        price: 265,
        maxPrice: 390,
        turnaround: '1–2 days · 1.5–2 hrs',
        sku: 'MUA-SUS-01'
      },
      {
        id: 'sus-struts',
        label: 'Front Strut Assembly Pair + Install',
        price: 510,
        maxPrice: 740,
        turnaround: '2–3 days · 2.5–3.5 hrs',
        sku: 'MUA-SUS-02'
      },
      {
        id: 'sus-full',
        label: 'Lower Control Arms & Struts Package',
        price: 790,
        maxPrice: 1050,
        turnaround: '2–3 days · 3.5–5 hrs',
        sku: 'MUA-SUS-03'
      }
    ]
  },
  {
    id: 'prod-ac-electrical',
    slug: 'ac-diagnostics-electrical-repair',
    name: 'A/C Diagnostics & Electrical Repair',
    category: 'A/C & Electrical',
    basePrice: 145,
    maxBasePrice: 790,
    turnaround: 'Same-day / Next-day · 1–3.5 hrs',
    inStock: true,
    badgeText: 'Precision Lab',
    shortDescription:
      'R-134a / R-1234yf pressure diagnosis, UV leak tracing, wiring harness repair, lighting modules, and relay troubleshooting.',
    fullDescription:
      'Warm cabin air or intermittent lighting faults need methodical pressure and circuit testing. We verify exact refrigerant type, leak location, and circuit continuity on site before quoting any additional components.',
    specs: [
      'High/low side manifold pressure & vent temp telemetry',
      'UV fluorescent dye leak detection & O-ring service',
      'Sealed weather-pack wiring & lighting circuit repair',
      'Fuse, relay, and blower resistor verification'
    ],
    imageUrl: '/src/assets/images/product_ac_electrical_1797469822638.jpg',
    sortOrder: 5,
    variants: [
      {
        id: 'ac-wiring',
        label: 'Electrical Wiring & Lighting Fault Repair',
        price: 145,
        maxPrice: 280,
        turnaround: 'Same-day · 1–2 hrs',
        sku: 'MUA-ELC-01'
      },
      {
        id: 'ac-recharge',
        label: 'A/C Pressure Diagnostic, Vacuum & Recharge',
        price: 185,
        maxPrice: 295,
        turnaround: 'Same-day · 90 min',
        sku: 'MUA-AC-02'
      },
      {
        id: 'ac-comp',
        label: 'A/C Compressor & Condenser Service Kit',
        price: 560,
        maxPrice: 790,
        turnaround: '2 days · 3–4.5 hrs',
        sku: 'MUA-AC-03'
      }
    ]
  }
];

export const CUSTOM_SERVICE_OPTIONS = [
  { id: 'diagnostics_nostart', label: 'Diagnostics & No-Start Troubleshooting', baseCost: 110, laborRate: 95 },
  { id: 'brakes_calipers', label: 'Brakes, Rotors & Caliper Overhaul', baseCost: 165, laborRate: 110 },
  { id: 'suspension_arms', label: 'Suspension, Control Arms & Struts', baseCost: 210, laborRate: 120 },
  { id: 'starter_alternator', label: 'Starter, Alternator & Charging Repair', baseCost: 185, laborRate: 110 },
  { id: 'ac_electrical', label: 'A/C System & Electrical Wiring Repair', baseCost: 155, laborRate: 115 },
  { id: 'custom_multi', label: 'Multi-System / Custom Mechanical Job', baseCost: 240, laborRate: 125 }
];

export const CUSTOM_MATERIAL_TIERS = [
  { id: 'oem_standard', label: 'OEM Standard Replacement', multiplier: 1.0 },
  { id: 'heavy_duty', label: 'Heavy-Duty / Ceramic Upgrade', multiplier: 1.25 },
  { id: 'euro_performance', label: 'European / Performance Spec', multiplier: 1.48 }
];

function roundToFive(n: number): number {
  return Math.max(0, Math.round(n / 5) * 5);
}

export function calculateCustomEstimateServer(input: {
  serviceType: string;
  materialTier: string;
  dimensionWidth: number;
  dimensionHeight: number;
  distanceMiles: number;
}) {
  const service =
    CUSTOM_SERVICE_OPTIONS.find((s) => s.id === input.serviceType) ?? CUSTOM_SERVICE_OPTIONS[0];
  const tier =
    CUSTOM_MATERIAL_TIERS.find((t) => t.id === input.materialTier) ?? CUSTOM_MATERIAL_TIERS[0];

  const units = Math.max(1, Math.min(10, Number(input.dimensionWidth) || 2));
  const hours = Math.max(1, Math.min(16, Number(input.dimensionHeight) || 2));
  const miles = Math.max(0, Math.min(120, Number(input.distanceMiles) || 10));

  const partsEstimate = Math.round(service.baseCost * (0.65 + units * 0.28) * tier.multiplier);
  const laborEstimate = Math.round(hours * service.laborRate * (tier.multiplier > 1.3 ? 1.1 : 1.0));
  const dispatchFee = miles <= 10 ? 0 : Math.round((miles - 10) * 1.75);
  const totalEstimate = partsEstimate + laborEstimate + dispatchFee;

  const partsMinEstimate = roundToFive(partsEstimate * 0.9);
  const partsMaxEstimate = roundToFive(partsEstimate * 1.25);
  const laborMinEstimate = roundToFive(laborEstimate * 0.95);
  const laborMaxEstimate = roundToFive(laborEstimate * 1.35);
  const totalMinEstimate = partsMinEstimate + laborMinEstimate + dispatchFee;
  const totalMaxEstimate = partsMaxEstimate + laborMaxEstimate + dispatchFee;

  let estimatedTurnaround = 'Same-day · 2–3 hrs on-site';
  if (hours >= 5 || units >= 5) {
    estimatedTurnaround = '1–2 days (parts prep) · Full-day mobile bay';
  } else if (hours >= 3) {
    estimatedTurnaround = 'Next-day · 3–4 hrs on-site';
  }

  return {
    partsEstimate,
    partsMinEstimate,
    partsMaxEstimate,
    laborEstimate,
    laborMinEstimate,
    laborMaxEstimate,
    dispatchFee,
    totalEstimate,
    totalMinEstimate,
    totalMaxEstimate,
    estimatedTurnaround
  };
}
