import type { 
  ConstructionTier, 
  CityPricingConfig, 
  ConstructionTierConfig, 
  LabourRateItem, 
  MaterialRateItem, 
  ContractorBidComparison 
} from '../../types/pricing';
import indiaPricing from '../../data/india-pricing.json';
import { calculateCriticalPathSchedule } from './schedulingEngine';

export const CITIES: CityPricingConfig[] = indiaPricing.cities as CityPricingConfig[];
export const CONSTRUCTION_TIERS: ConstructionTierConfig[] = indiaPricing.constructionTiers as ConstructionTierConfig[];
export const LABOUR_RATES: LabourRateItem[] = indiaPricing.labour as LabourRateItem[];
export const MATERIAL_RATES: MaterialRateItem[] = indiaPricing.materials as MaterialRateItem[];
export const SAMPLE_CONTRACTOR_BIDS: ContractorBidComparison[] = indiaPricing.sampleContractorBids as ContractorBidComparison[];

export const DEFAULT_CITY = CITIES.find((c) => c.id === 'mumbai') || CITIES[0];

/**
 * Illustrative add-on work benchmarks (INR, adjusted once by city multiplier)
 */
export const ADDITIONAL_WORK_BENCHMARKS_INR: Record<string, number> = {
  'Waterproofing & Terrace Heat-Proofing': 65000,
  'Modular Kitchen & Wardrobes': 185000,
  'False Ceiling & Cove Lighting': 95000,
  'Vastu Shastra Spatial Alignment': 25000,
  'Rainwater Harvesting Sump': 55000,
  'Compound Wall & Main Sliding Gate': 140000,
  'Solar Rooftop Conduit Prep': 35000,
  'UPVC Double-Glazed Soundproof Windows': 115000,
  'Lift Shaft / Home Elevator Provision': 320000,
};

export function getCityById(cityId?: string): CityPricingConfig {
  if (!cityId) return DEFAULT_CITY;
  return CITIES.find((c) => c.id.toLowerCase() === cityId.toLowerCase()) || DEFAULT_CITY;
}

export function getTierConfig(tier: ConstructionTier): ConstructionTierConfig {
  return CONSTRUCTION_TIERS.find((t) => t.tier === tier) || CONSTRUCTION_TIERS[1]; // default Standard
}

export interface EstimateCalculationOptions {
  category?: string;
  floorCount?: number;
  floorAreas?: { floorName: string; areaSqFt: number }[];
  hasBasement?: boolean;
  additionalWorkItems?: string[];
  complexity?: 'Standard' | 'Moderate' | 'High';
}

export interface ProjectEstimateBreakdown {
  builtUpAreaSqFt: number;
  tier: ConstructionTier;
  tierDisplayName: string;
  city: CityPricingConfig;
  category: string;
  categoryFactor: number;
  baseRatePerSqFt: number;
  adjustedRatePerSqFt: number;
  effectiveAllInRatePerSqFt: number;
  baseConstructionCost: number;
  basementAllowanceINR: number;
  additionalWorkCost: number;
  additionalWorkBreakdown: { item: string; amountINR: number }[];
  // Transparent cost separation of base construction cost
  materialCost: number; // Base civil, structural and finishing materials (~52%)
  labourCost: number; // Skilled & helper labour wages (~26%)
  equipmentCost: number; // Shuttering, vibrator, mixer and hoist rental (~4%)
  transportCost: number; // Material haulage and site delivery (~3%)
  wastageCost: number; // Cutting and transit allowances (~4%)
  contractorOverheads: number; // Site supervision, safety gear, office (~5%)
  contractorProfit: number; // Contractor margin (~6%)
  architecturalFee: number; // Architectural and structural vetting (~3.5%)
  contingencyReserve: number; // Site condition & price escalation reserve (5%)
  platformFee: number; // Buildzy platform governance estimate (1%, informational only)
  statutoryGst: number; // Works Contract GST (18%, applied ONCE on taxable civil total)
  taxTreatment: string;
  isIllustrativeDemo: boolean;
  totalEstimatedCostINR: number;
  rangeMinINR: number;
  rangeMaxINR: number;
  milestonesSchedule: {
    stage: string;
    percentage: number;
    amountINR: number;
  }[];
}

const CATEGORY_COST_FACTORS: Record<string, number> = {
  'New Home Construction': 1.0,
  'Floor Extension': 0.92,
  'Structural Modification': 0.72,
  'Home Renovation': 0.65,
  'Interior Design': 0.58,
  'Kitchen Renovation': 0.45,
  'Bathroom Renovation': 0.42,
  'Flooring': 0.28,
  'Painting': 0.16,
  'Plumbing Work': 0.22,
  'Plumbing': 0.22,
  'Electrical Work': 0.22,
  'Other Custom Work': 0.50,
};

/**
 * Calculates a complete construction budget estimate for a given area, tier, city, and options.
 * Prevents duplicate city multipliers, duplicate GST, and duplicate contingency charges.
 */
export function calculateConstructionEstimate(
  areaSqFt: number,
  tier: ConstructionTier = 'Standard',
  cityId: string = 'mumbai',
  categoryOrOptions?: string | EstimateCalculationOptions
): ProjectEstimateBreakdown {
  const opts: EstimateCalculationOptions =
    typeof categoryOrOptions === 'string'
      ? { category: categoryOrOptions }
      : categoryOrOptions || {};

  const city = getCityById(cityId);
  const tierConfig = getTierConfig(tier);
  const summedFloorArea =
    opts.floorAreas && opts.floorAreas.length > 0
      ? opts.floorAreas.reduce((sum, f) => sum + Math.max(0, Number(f.areaSqFt) || 0), 0)
      : areaSqFt;
  const safeArea = Math.max(100, summedFloorArea || areaSqFt || 100);
  const category = opts.category || 'New Home Construction';
  const categoryFactor = CATEGORY_COST_FACTORS[category] ?? 1.0;

  // Regional & category adjustment (multiplier applied strictly once)
  const adjustedRatePerSqFt = Math.round(tierConfig.baseRatePerSqFt * city.overallMultiplier * categoryFactor);
  const baseConstructionCost = safeArea * adjustedRatePerSqFt;

  // Optional subterranean basement structural & double-tanking allowance
  const basementFloorArea =
    opts.hasBasement && opts.floorAreas
      ? opts.floorAreas.find((f) => f.floorName.toLowerCase().includes('basement'))?.areaSqFt ||
        Math.round(safeArea / Math.max(1, opts.floorAreas.length))
      : opts.hasBasement
      ? Math.round(safeArea / Math.max(1, opts.floorCount || 2))
      : 0;
  const basementAllowanceINR = opts.hasBasement
    ? Math.round(basementFloorArea * adjustedRatePerSqFt * 0.12)
    : 0;

  // Additional work add-ons scaled once by regional multiplier
  const additionalWorkBreakdown = (opts.additionalWorkItems || [])
    .filter((item) => ADDITIONAL_WORK_BENCHMARKS_INR[item] !== undefined)
    .map((item) => ({
      item,
      amountINR: Math.round(ADDITIONAL_WORK_BENCHMARKS_INR[item] * city.overallMultiplier),
    }));
  const additionalWorkCost = additionalWorkBreakdown.reduce((s, x) => s + x.amountINR, 0);

  // Itemized components of direct construction cost (sums strictly to 100% of baseConstructionCost)
  const materialCost = Math.round(baseConstructionCost * 0.52);
  const labourCost = Math.round(baseConstructionCost * 0.26);
  const equipmentCost = Math.round(baseConstructionCost * 0.04);
  const transportCost = Math.round(baseConstructionCost * 0.03);
  const wastageCost = Math.round(baseConstructionCost * 0.04);
  const contractorOverheads = Math.round(baseConstructionCost * 0.05);
  const contractorProfit =
    baseConstructionCost -
    (materialCost + labourCost + equipmentCost + transportCost + wastageCost + contractorOverheads);

  const taxableCivilSubtotal = baseConstructionCost + basementAllowanceINR + additionalWorkCost;

  // Indirect services & reserves (each calculated once on taxableCivilSubtotal)
  const architecturalFee = Math.round(taxableCivilSubtotal * 0.035);
  const contingencyReserve = Math.round(taxableCivilSubtotal * 0.05);
  const platformFee = Math.round(taxableCivilSubtotal * 0.01);

  // Statutory GST applied ONCE on taxableCivilSubtotal (never re-applied on contingency)
  const statutoryGst = Math.round(taxableCivilSubtotal * 0.18);
  const taxTreatment =
    '18% GST reference under Composite Works Contract (SAC 9954); pure labour or unregistered petty trades may differ';

  const totalEstimatedCostINR =
    taxableCivilSubtotal + architecturalFee + contingencyReserve + statutoryGst;

  const effectiveAllInRatePerSqFt = Math.round(totalEstimatedCostINR / safeArea);

  // Variance range (-6% to +8%)
  const rangeMinINR = Math.round(totalEstimatedCostINR * 0.94);
  const rangeMaxINR = Math.round(totalEstimatedCostINR * 1.08);

  const milestonesSchedule = [
    { stage: 'Mobilization & Foundation', percentage: 15, amountINR: Math.round(totalEstimatedCostINR * 0.15) },
    { stage: 'Ground Floor Plinth & Slab', percentage: 20, amountINR: Math.round(totalEstimatedCostINR * 0.20) },
    { stage: 'Upper Floor Slab Casting', percentage: 15, amountINR: Math.round(totalEstimatedCostINR * 0.15) },
    { stage: 'Brickwork & MEP Conduiting', percentage: 20, amountINR: Math.round(totalEstimatedCostINR * 0.20) },
    { stage: 'Plastering & Flooring Tiles', percentage: 15, amountINR: Math.round(totalEstimatedCostINR * 0.15) },
    { stage: 'Finishing, Painting & Handover', percentage: 15, amountINR: Math.round(totalEstimatedCostINR * 0.15) },
  ];

  return {
    builtUpAreaSqFt: safeArea,
    tier,
    tierDisplayName: tierConfig.displayLabel || tierConfig.name,
    city,
    category,
    categoryFactor,
    baseRatePerSqFt: tierConfig.baseRatePerSqFt,
    adjustedRatePerSqFt,
    effectiveAllInRatePerSqFt,
    baseConstructionCost,
    basementAllowanceINR,
    additionalWorkCost,
    additionalWorkBreakdown,
    materialCost,
    labourCost,
    equipmentCost,
    transportCost,
    wastageCost,
    contractorOverheads,
    contractorProfit,
    architecturalFee,
    contingencyReserve,
    platformFee,
    statutoryGst,
    taxTreatment,
    isIllustrativeDemo: true,
    totalEstimatedCostINR,
    rangeMinINR,
    rangeMaxINR,
    milestonesSchedule,
  };
}

export interface TierComparisonItem {
  tier: ConstructionTier;
  tierConfig: ConstructionTierConfig;
  estimate: ProjectEstimateBreakdown;
  estimatedDurationMonths: number;
  estimatedDurationDays: number;
}

/**
 * Generates an apples-to-apples comparison across all 4 standardized tiers
 * (Basic, Standard, Premium, Pro/Luxury) using identical area, city, and project scope.
 */
export function compareSpecificationTiers(
  areaSqFt: number,
  cityId: string = 'mumbai',
  options?: EstimateCalculationOptions
): TierComparisonItem[] {
  return CONSTRUCTION_TIERS.map((tierConfig) => {
    const estimate = calculateConstructionEstimate(areaSqFt, tierConfig.tier, cityId, options);
    const schedule = calculateCriticalPathSchedule(estimate.builtUpAreaSqFt, {
      category: options?.category || 'New Home Construction',
      floorCount: options?.floorCount || (options?.floorAreas ? options.floorAreas.length : 1),
      hasBasement: options?.hasBasement,
      complexity: options?.complexity || 'Standard',
      tier: tierConfig.tier === 'Basic' ? 'Budget-friendly' : tierConfig.tier === 'Standard' ? 'Balanced' : 'Premium',
      additionalWorkCount: options?.additionalWorkItems?.length || 0,
    });

    return {
      tier: tierConfig.tier,
      tierConfig,
      estimate,
      estimatedDurationMonths: schedule.totalMonthsEstimate,
      estimatedDurationDays: schedule.totalCalendarDays,
    };
  });
}

/**
 * Calculates labour booking cost for individual trades or crew
 */
export function calculateLabourCost(
  roleId: string,
  workerCount: number = 1,
  durationValue: number = 1,
  durationUnit: 'hours' | 'days' = 'days',
  cityId?: string
): { totalINR: number; unitRateINR: number; roleName: string } {
  const city = getCityById(cityId);
  const labourItem = LABOUR_RATES.find((l) => l.id === roleId) || LABOUR_RATES[0];

  const baseUnitRate = durationUnit === 'days' ? labourItem.dailyRateINR : labourItem.hourlyRateINR;
  const unitRateINR = Math.round(baseUnitRate * city.labourMultiplier);
  const totalINR = unitRateINR * Math.max(1, workerCount) * Math.max(1, durationValue);

  return {
    totalINR,
    unitRateINR,
    roleName: labourItem.role,
  };
}
