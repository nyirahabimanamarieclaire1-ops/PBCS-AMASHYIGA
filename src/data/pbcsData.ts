export interface BatterySpec {
  id: string;
  label: string;
  chemistry: 'LiFePO4';
  nominalVoltage: number;
  capacityAh: number;
  energyWh: number;
  usableDepthOfDischarge: number;
  weightKg: number;
  withinWeightTarget: boolean;
  maxContinuousDischargeA: number;
  cycleLife: number;
  estimatedCostUsd: number;
  cellConfig: string;
  notes: string;
}

export interface CookingPreset {
  id: string;
  name: string;
  targetTempC: number;
  recommendedWatts: number;
  typicalDurationMin: number;
  waterOrFoodMassKg: number;
  description: string;
}

export interface CookwareType {
  id: string;
  name: string;
  thermalEfficiency: number; // fraction 0..1
  baseHeatLossW: number;
  notes: string;
}

export type SlotStatus = 'ready' | 'charging' | 'empty' | 'fault';

export interface StationSlot {
  slotNumber: number;
  status: SlotStatus;
  batteryId: string | null;
  specId: string | null;
  socPercent: number;
  tempC: number;
  chargerCurrentA: number;
  cycleCount: number;
  sohPercent: number;
  faultReason: string | null;
}

export interface ExchangeStation {
  id: string;
  name: string;
  district: string;
  customerSegment: string;
  powerSource: 'REG Grid' | 'Solar + Grid Hybrid';
  gridTariffRwfPerKwh: number;
  solarArrayWatts: number;
  mpptEfficiency: number;
  slots: StationSlot[];
}

export type PaymentPlan =
  | 'Pay per Exchange'
  | 'Monthly Subscription'
  | 'Battery Deposit'
  | 'Household Package';

export type PaymentChannel = 'MTN MoMo' | 'Airtel Money' | 'Subscription Pass' | 'Deposit Ledger';

export interface ExchangeTransaction {
  id: string;
  timestamp: string;
  stationId: string;
  stationName: string;
  customerName: string;
  customerType: 'Household' | 'Food Vendor' | 'Student' | 'Small Restaurant';
  customerQrId: string;
  returnedBatteryId: string;
  returnedSocPercent: number;
  issuedBatteryId: string;
  energyDeliveredWh: number;
  plan: PaymentPlan;
  channel: PaymentChannel;
  amountRwf: number;
  status: 'Completed' | 'Fault Flagged';
}

export interface RoadmapPhase {
  phase: number;
  title: string;
  status: 'Completed' | 'In Progress' | 'Planned';
  deliverables: { id: string; label: string; done: boolean }[];
}

export interface RiskItem {
  id: string;
  risk: string;
  severity: 'High' | 'Medium' | 'Low';
  mitigation: string;
  standardRef: string;
  verified: boolean;
}

export const BATTERY_SPECS: BatterySpec[] = [
  {
    id: 'lfp-51v-5ah',
    label: '51.2V 5Ah (256Wh Baseline)',
    chemistry: 'LiFePO4',
    nominalVoltage: 51.2,
    capacityAh: 5,
    energyWh: 256,
    usableDepthOfDischarge: 0.88,
    weightKg: 2.8,
    withinWeightTarget: true,
    maxContinuousDischargeA: 25,
    cycleLife: 2500,
    estimatedCostUsd: 95,
    cellConfig: '16S1P 26650 / Prismatic',
    notes: 'Engineering starting point from Section 5.2; fits 2–5 kg target comfortably (~12–19 min continuous at 600–1000W).'
  },
  {
    id: 'lfp-51v-8ah',
    label: '51.2V 8Ah (410Wh Extended)',
    chemistry: 'LiFePO4',
    nominalVoltage: 51.2,
    capacityAh: 8,
    energyWh: 410,
    usableDepthOfDischarge: 0.9,
    weightKg: 4.1,
    withinWeightTarget: true,
    maxContinuousDischargeA: 30,
    cycleLife: 2500,
    estimatedCostUsd: 142,
    cellConfig: '16S2P Cylindrical / Pouch',
    notes: 'Balanced pilot candidate inside 2–5 kg envelope; supports ~22–36 min cooking per swap.'
  },
  {
    id: 'lfp-51v-10ah',
    label: '51.2V 10Ah (512Wh Max-Target)',
    chemistry: 'LiFePO4',
    nominalVoltage: 51.2,
    capacityAh: 10,
    energyWh: 512,
    usableDepthOfDischarge: 0.9,
    weightKg: 4.9,
    withinWeightTarget: true,
    maxContinuousDischargeA: 30,
    cycleLife: 2600,
    estimatedCostUsd: 174,
    cellConfig: '16S2P High-Density LFP',
    notes: 'Upper boundary of the 2–5 kg portability limit; accommodates full household stew or rice cycles.'
  },
  {
    id: 'lfp-51v-20ah',
    label: '51.2V 20Ah (1,024Wh Overweight Ref)',
    chemistry: 'LiFePO4',
    nominalVoltage: 51.2,
    capacityAh: 20,
    energyWh: 1024,
    usableDepthOfDischarge: 0.9,
    weightKg: 9.2,
    withinWeightTarget: false,
    maxContinuousDischargeA: 40,
    cycleLife: 2800,
    estimatedCostUsd: 320,
    cellConfig: '16S4P Prismatic',
    notes: 'Section 5.2 engineering correction: exceeds 2–5 kg manual swap target (~9.2 kg) and requires dual-handle or station-only cart.'
  }
];

export const COOKING_PRESETS: CookingPreset[] = [
  {
    id: 'boil-water',
    name: 'Boil 1.5L Water (Tea / Chai)',
    targetTempC: 230,
    recommendedWatts: 950,
    typicalDurationMin: 11,
    waterOrFoodMassKg: 1.5,
    description: 'High-power initial ramp to bring 1.5L water to a rolling boil.'
  },
  {
    id: 'isombe-simmer',
    name: 'Isombe & Greens Simmer',
    targetTempC: 175,
    recommendedWatts: 650,
    typicalDurationMin: 26,
    waterOrFoodMassKg: 2.0,
    description: 'Sustained medium-low resistance heating for traditional cassava leaf stew.'
  },
  {
    id: 'beans-reheat',
    name: 'Pre-cooked Beans & Ibirayi',
    targetTempC: 195,
    recommendedWatts: 750,
    typicalDurationMin: 18,
    waterOrFoodMassKg: 2.2,
    description: 'Everyday household meal preparation for urban Kigali families.'
  },
  {
    id: 'ubugari',
    name: 'Ubugari / Maize Meal Prep',
    targetTempC: 220,
    recommendedWatts: 900,
    typicalDurationMin: 14,
    waterOrFoodMassKg: 1.8,
    description: 'Rapid boil followed by firm stirring under high thermal stability.'
  },
  {
    id: 'vendor-fry',
    name: 'Street Vendor Sambaza / Snacks',
    targetTempC: 245,
    recommendedWatts: 1000,
    typicalDurationMin: 20,
    waterOrFoodMassKg: 1.6,
    description: 'Continuous 1,000W peak output for high-throughput Kigali food vendors.'
  }
];

export const COOKWARE_TYPES: CookwareType[] = [
  {
    id: 'modern-flat',
    name: 'Modern Flat-Base Saucepan',
    thermalEfficiency: 0.78,
    baseHeatLossW: 45,
    notes: 'Direct flush contact against the round resistance plate minimizes air-gap losses.'
  },
  {
    id: 'traditional-pot',
    name: 'Traditional Rwandan Cooking Pot',
    thermalEfficiency: 0.64,
    baseHeatLossW: 85,
    notes: 'Curved base ring supported by cookware cradle; slightly higher convective heat loss.'
  }
];

export const INITIAL_STATIONS: ExchangeStation[] = [
  {
    id: 'stn-kimironko',
    name: 'Kimironko Market Pilot Hub',
    district: 'Gasabo · Kimironko',
    customerSegment: 'Urban Households & Market Vendors',
    powerSource: 'Solar + Grid Hybrid',
    gridTariffRwfPerKwh: 212,
    solarArrayWatts: 800,
    mpptEfficiency: 0.96,
    slots: [
      {
        slotNumber: 1,
        status: 'ready',
        batteryId: 'PBCS-LFP-014',
        specId: 'lfp-51v-8ah',
        socPercent: 100,
        tempC: 27.4,
        chargerCurrentA: 0.0,
        cycleCount: 42,
        sohPercent: 99.1,
        faultReason: null
      },
      {
        slotNumber: 2,
        status: 'ready',
        batteryId: 'PBCS-LFP-019',
        specId: 'lfp-51v-10ah',
        socPercent: 100,
        tempC: 26.8,
        chargerCurrentA: 0.0,
        cycleCount: 31,
        sohPercent: 99.4,
        faultReason: null
      },
      {
        slotNumber: 3,
        status: 'charging',
        batteryId: 'PBCS-LFP-007',
        specId: 'lfp-51v-8ah',
        socPercent: 64,
        tempC: 34.2,
        chargerCurrentA: 4.5,
        cycleCount: 78,
        sohPercent: 98.2,
        faultReason: null
      },
      {
        slotNumber: 4,
        status: 'charging',
        batteryId: 'PBCS-LFP-022',
        specId: 'lfp-51v-5ah',
        socPercent: 38,
        tempC: 35.6,
        chargerCurrentA: 3.8,
        cycleCount: 19,
        sohPercent: 99.7,
        faultReason: null
      },
      {
        slotNumber: 5,
        status: 'empty',
        batteryId: null,
        specId: null,
        socPercent: 0,
        tempC: 24.5,
        chargerCurrentA: 0.0,
        cycleCount: 0,
        sohPercent: 0,
        faultReason: null
      }
    ]
  },
  {
    id: 'stn-nyamirambo',
    name: 'Nyamirambo Food Vending Bay',
    district: 'Nyarugenge · Nyamirambo',
    customerSegment: 'Food Vendors & Small Restaurants',
    powerSource: 'REG Grid',
    gridTariffRwfPerKwh: 235,
    solarArrayWatts: 600,
    mpptEfficiency: 0.95,
    slots: [
      {
        slotNumber: 1,
        status: 'ready',
        batteryId: 'PBCS-LFP-031',
        specId: 'lfp-51v-10ah',
        socPercent: 100,
        tempC: 28.1,
        chargerCurrentA: 0.0,
        cycleCount: 54,
        sohPercent: 98.8,
        faultReason: null
      },
      {
        slotNumber: 2,
        status: 'charging',
        batteryId: 'PBCS-LFP-033',
        specId: 'lfp-51v-8ah',
        socPercent: 81,
        tempC: 33.4,
        chargerCurrentA: 4.0,
        cycleCount: 62,
        sohPercent: 98.5,
        faultReason: null
      },
      {
        slotNumber: 3,
        status: 'fault',
        batteryId: 'PBCS-LFP-004',
        specId: 'lfp-51v-5ah',
        socPercent: 47,
        tempC: 48.9,
        chargerCurrentA: 0.0,
        cycleCount: 112,
        sohPercent: 95.4,
        faultReason: 'BMS cell temperature threshold (>45°C on charge) — Isolated'
      },
      {
        slotNumber: 4,
        status: 'empty',
        batteryId: null,
        specId: null,
        socPercent: 0,
        tempC: 25.2,
        chargerCurrentA: 0.0,
        cycleCount: 0,
        sohPercent: 0,
        faultReason: null
      }
    ]
  },
  {
    id: 'stn-gisozi',
    name: 'Gisozi Student Commons Station',
    district: 'Gasabo · Gisozi',
    customerSegment: 'Students & Single-Room Rentals',
    powerSource: 'Solar + Grid Hybrid',
    gridTariffRwfPerKwh: 212,
    solarArrayWatts: 500,
    mpptEfficiency: 0.96,
    slots: [
      {
        slotNumber: 1,
        status: 'ready',
        batteryId: 'PBCS-LFP-041',
        specId: 'lfp-51v-5ah',
        socPercent: 100,
        tempC: 25.9,
        chargerCurrentA: 0.0,
        cycleCount: 25,
        sohPercent: 99.6,
        faultReason: null
      },
      {
        slotNumber: 2,
        status: 'ready',
        batteryId: 'PBCS-LFP-045',
        specId: 'lfp-51v-8ah',
        socPercent: 100,
        tempC: 26.2,
        chargerCurrentA: 0.0,
        cycleCount: 18,
        sohPercent: 99.8,
        faultReason: null
      },
      {
        slotNumber: 3,
        status: 'empty',
        batteryId: null,
        specId: null,
        socPercent: 0,
        tempC: 24.1,
        chargerCurrentA: 0.0,
        cycleCount: 0,
        sohPercent: 0,
        faultReason: null
      }
    ]
  }
];

export const INITIAL_TRANSACTIONS: ExchangeTransaction[] = [
  {
    id: 'TX-KGL-2048',
    timestamp: '2026-11-24 10:42',
    stationId: 'stn-kimironko',
    stationName: 'Kimironko Market Pilot Hub',
    customerName: 'Uwimana Claudine',
    customerType: 'Food Vendor',
    customerQrId: 'PBCS-USR-0118',
    returnedBatteryId: 'PBCS-LFP-007',
    returnedSocPercent: 12,
    issuedBatteryId: 'PBCS-LFP-012',
    energyDeliveredWh: 360,
    plan: 'Pay per Exchange',
    channel: 'MTN MoMo',
    amountRwf: 450,
    status: 'Completed'
  },
  {
    id: 'TX-KGL-2047',
    timestamp: '2026-11-24 09:55',
    stationId: 'stn-gisozi',
    stationName: 'Gisozi Student Commons Station',
    customerName: 'Nshuti Jean-Paul',
    customerType: 'Student',
    customerQrId: 'PBCS-USR-0204',
    returnedBatteryId: 'PBCS-LFP-042',
    returnedSocPercent: 9,
    issuedBatteryId: 'PBCS-LFP-041',
    energyDeliveredWh: 233,
    plan: 'Monthly Subscription',
    channel: 'Subscription Pass',
    amountRwf: 0,
    status: 'Completed'
  },
  {
    id: 'TX-KGL-2046',
    timestamp: '2026-11-24 08:30',
    stationId: 'stn-nyamirambo',
    stationName: 'Nyamirambo Food Vending Bay',
    customerName: 'Habimana Emmanuel',
    customerType: 'Small Restaurant',
    customerQrId: 'PBCS-USR-0087',
    returnedBatteryId: 'PBCS-LFP-004',
    returnedSocPercent: 18,
    issuedBatteryId: 'PBCS-LFP-029',
    energyDeliveredWh: 418,
    plan: 'Pay per Exchange',
    channel: 'Airtel Money',
    amountRwf: 520,
    status: 'Fault Flagged'
  },
  {
    id: 'TX-KGL-2045',
    timestamp: '2026-11-24 07:18',
    stationId: 'stn-kimironko',
    stationName: 'Kimironko Market Pilot Hub',
    customerName: 'Mukamana Sandrine',
    customerType: 'Household',
    customerQrId: 'PBCS-USR-0153',
    returnedBatteryId: 'PBCS-LFP-022',
    returnedSocPercent: 14,
    issuedBatteryId: 'PBCS-LFP-019',
    energyDeliveredWh: 440,
    plan: 'Household Package',
    channel: 'MTN MoMo',
    amountRwf: 480,
    status: 'Completed'
  }
];

export const INITIAL_ROADMAP: RoadmapPhase[] = [
  {
    phase: 1,
    title: '01. Research',
    status: 'Completed',
    deliverables: [
      { id: 'p1-1', label: 'Market research across Kigali households, students & food vendors', done: true },
      { id: 'p1-2', label: 'Cooking requirements (600–1,000W resistance load & daily session Wh)', done: true },
      { id: 'p1-3', label: 'Solar energy research (500–800W PV array + MPPT charging profile)', done: true },
    ]
  },
  {
    phase: 2,
    title: '02. Product Design',
    status: 'Completed',
    deliverables: [
      { id: 'p2-1', label: 'Amashyiga design (square body, round cooking surface, internal stack)', done: true },
      { id: 'p2-2', label: 'Battery design (2–5 kg removable pack, display, handle & locking system)', done: true },
      { id: 'p2-3', label: 'Housing design (protective enclosure, insulation layer & ventilation)', done: true },
    ]
  },
  {
    phase: 3,
    title: '03. Electrical Engineering',
    status: 'In Progress',
    deliverables: [
      { id: 'p3-1', label: 'Solar system (500–800W panels, DC combiner box & MPPT charger)', done: true },
      { id: 'p3-2', label: 'Battery system (51.2V LiFePO4 cells & main DC output terminals)', done: true },
      { id: 'p3-3', label: 'BMS (cell balancing, temperature protection & identification chip)', done: true },
      { id: 'p3-4', label: 'Heating system (electric resistance element & temperature sensor)', done: false },
      { id: 'p3-5', label: 'Safety protection (fuse, DC contactor, overcurrent & thermal cutoff)', done: false },
    ]
  },
  {
    phase: 4,
    title: '04. Prototype',
    status: 'In Progress',
    deliverables: [
      { id: 'p4-1', label: 'Purchase components (cells, BMS, MPPT, heating plates, connectors)', done: true },
      { id: 'p4-2', label: 'Manufacture parts (chassis, heat shield, locking connector bay)', done: true },
      { id: 'p4-3', label: 'Assemble prototype (Amashyiga cooker unit + removable battery pack)', done: false },
    ]
  },
  {
    phase: 5,
    title: '05. Testing',
    status: 'Planned',
    deliverables: [
      { id: 'p5-1', label: 'Heating performance (traditional pot & modern saucepan boil trials)', done: false },
      { id: 'p5-2', label: 'Battery duration (256Wh vs 410Wh/512Wh continuous discharge tests)', done: false },
      { id: 'p5-3', label: 'Solar charging (MPPT multi-slot charging curve verification)', done: false },
      { id: 'p5-4', label: 'Safety testing (IEC 60335, IEC 62133-2 & fault isolation checks)', done: false },
    ]
  },
  {
    phase: 6,
    title: '06. Battery Exchange',
    status: 'In Progress',
    deliverables: [
      { id: 'p6-1', label: 'Charging station (3–5 slot solar charging manager & telemetry)', done: true },
      { id: 'p6-2', label: 'Battery identification (electronic ID chip & QR customer link)', done: true },
      { id: 'p6-3', label: 'Customer exchange system (9-step swap & MTN MoMo / Airtel Money)', done: false },
    ]
  },
  {
    phase: 7,
    title: '07. Business',
    status: 'In Progress',
    deliverables: [
      { id: 'p7-1', label: 'Manufacturing costs & BOM target optimization', done: true },
      { id: 'p7-2', label: 'Selling prices & appliance rental options', done: false },
      { id: 'p7-3', label: 'Exchange fees (deposit, subscription & pay-per-exchange tiers)', done: true },
      { id: 'p7-4', label: 'Distribution channels across Kigali neighborhoods', done: false },
    ]
  },
  {
    phase: 8,
    title: '08. Manufacturing',
    status: 'Planned',
    deliverables: [
      { id: 'p8-1', label: 'Suppliers qualification for LiFePO4 packs & heating elements', done: false },
      { id: 'p8-2', label: 'Production assembly workflow & fixtures', done: false },
      { id: 'p8-3', label: 'Quality control & end-of-line dielectric/BMS testing', done: false },
    ]
  },
  {
    phase: 9,
    title: '09. Pilot',
    status: 'Planned',
    deliverables: [
      { id: 'p9-1', label: 'First customers onboarding in Kimironko, Nyamirambo & Gisozi', done: false },
      { id: 'p9-2', label: 'Field testing & charcoal displacement monitoring', done: false },
      { id: 'p9-3', label: 'Improvements from customer cooking & swap feedback', done: false },
    ]
  },
  {
    phase: 10,
    title: '10. Commercial Launch',
    status: 'Planned',
    deliverables: [
      { id: 'p10-1', label: 'Rwanda nationwide station rollout', done: false },
      { id: 'p10-2', label: 'East Africa regional clean-cooking expansion', done: false },
      { id: 'p10-3', label: 'International markets licensing & partnerships', done: false },
    ]
  }
];

export const INITIAL_RISKS: RiskItem[] = [
  {
    id: 'r1',
    risk: 'Battery pack exceeds 2–5 kg manual swap weight',
    severity: 'High',
    mitigation: 'Cap pilot pack at 51.2V 5–10Ah (2.8–4.9 kg) and test cooking duty cycle before locking capacity.',
    standardRef: 'IEC 62133-2',
    verified: true
  },
  {
    id: 'r2',
    risk: 'Insufficient cooking duration on 256Wh starter pack',
    severity: 'High',
    mitigation: 'Benchmark 256Wh vs 410Wh/512Wh across 600–1,000W cooking presets and optimize pot heat shielding.',
    standardRef: 'Field Trial Protocol',
    verified: true
  },
  {
    id: 'r3',
    risk: 'Battery thermal soak from resistance cooking plate',
    severity: 'High',
    mitigation: 'Multi-layer thermal insulation, reflective heat shield, ventilation channel, and independent thermal cutoff.',
    standardRef: 'IEC 60335',
    verified: false
  },
  {
    id: 'r4',
    risk: 'Live connector arcing or accidental touch during removal',
    severity: 'High',
    mitigation: 'Protected recessed terminal + mechanical latch interlock opening DC contactor before pack slides out.',
    standardRef: 'IEC 60335 / UN 38.3',
    verified: false
  },
  {
    id: 'r5',
    risk: 'Battery theft or unaccounted cycle degradation',
    severity: 'Medium',
    mitigation: 'Unique electronic RFID/BMS ID bound to customer QR record and station fault-isolation logging.',
    standardRef: 'Platform Spec §10',
    verified: true
  }
];
