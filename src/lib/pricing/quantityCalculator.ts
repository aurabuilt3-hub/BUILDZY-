import type { QuantityEstimationInput, QuantityEstimationOutput } from '../../types/pricing';
import indiaPricing from '../../data/india-pricing.json';

export type { QuantityEstimationOutput };

/**
 * Standard Indian residential construction quantity estimator based on CPWD norms:
 * - Cement: ~0.4 bags per sq. ft built-up area (Foundation, slab, brickwork, plastering)
 * - Steel (TMT Rebar Fe-500D): ~3.8 kg to 4.2 kg per sq. ft built-up area
 * - Sand (M-Sand / River): ~1.8 cu. ft per sq. ft built-up area
 * - Coarse Aggregate (20mm/10mm): ~1.35 cu. ft per sq. ft built-up area
 * - Bricks (Red kiln clay / AAC equivalent): ~18 to 20 bricks per sq. ft built-up area
 * - Paint: ~0.18 liters per sq. ft of built-up area (accounting for wall & ceiling surface 3x floor area)
 * - Vitrified Flooring Tiles: Carpet area (~75-80% built-up area) + 8% cutting wastage + 10% skirting & bathroom dado
 */
export function calculateMaterialQuantities(
  input: QuantityEstimationInput,
  cityId?: string
): QuantityEstimationOutput {
  const area = Math.max(100, input.builtUpAreaSqFt || 1000);
  const wasteMultiplier = 1 + (input.wasteMarginPercent ? input.wasteMarginPercent / 100 : 0.07); // default 7% waste

  // Rule-of-thumb ratios
  const cementBags = Math.round(area * 0.40 * wasteMultiplier);
  const steelKg = Math.round(area * 3.85 * wasteMultiplier);
  const sandCft = Math.round(area * 1.80 * wasteMultiplier);
  const aggregateCft = Math.round(area * 1.35 * wasteMultiplier);
  const bricksCount = Math.round(area * 19.0 * wasteMultiplier);
  const paintLiters = Math.round(area * 0.18 * wasteMultiplier);
  const tilesSqFt = Math.round(area * 0.85 * wasteMultiplier);

  // Regional material multiplier
  const city = indiaPricing.cities.find((c) => c.id === cityId);
  const matMult = city ? city.materialMultiplier : 1.0;

  // Pricing from synthetic dataset
  const cementRate = (indiaPricing.materials.find((m) => m.id === 'mat-cement-ppc')?.baseRateINR || 360) * matMult;
  const steelRate = (indiaPricing.materials.find((m) => m.id === 'mat-steel-tmt')?.baseRateINR || 68) * matMult;
  const sandRate = (indiaPricing.materials.find((m) => m.id === 'mat-m-sand')?.baseRateINR || 55) * matMult;
  const aggRate = (indiaPricing.materials.find((m) => m.id === 'mat-aggregate-20mm')?.baseRateINR || 48) * matMult;
  const bricksRate = (indiaPricing.materials.find((m) => m.id === 'mat-red-bricks')?.baseRateINR || 9.5) * matMult;
  const paintRate = (indiaPricing.materials.find((m) => m.id === 'mat-interior-paint')?.baseRateINR || 320) * matMult;
  const tileRate = (indiaPricing.materials.find((m) => m.id === 'mat-vitrified-tiles')?.baseRateINR || 75) * matMult;

  const totalCost = Math.round(
    cementBags * cementRate +
    steelKg * steelRate +
    sandCft * sandRate +
    aggregateCft * aggRate +
    bricksCount * bricksRate +
    paintLiters * paintRate +
    tilesSqFt * tileRate
  );

  return {
    builtUpAreaSqFt: area,
    cementBags,
    steelKg,
    sandCft,
    aggregateCft,
    bricksCount,
    paintLiters,
    tilesSqFt,
    estimatedMaterialCostINR: totalCost,
    assumptions: [
      `Calibrated for ${area.toLocaleString('en-IN')} sq. ft residential RCC structure`,
      `Includes ${(wasteMultiplier - 1) * 100}% contingency allowance for transit & on-site cutting waste`,
      `Cement estimated at ~0.40 bags/sq.ft for structural RCC, masonry mortar & dual-coat plastering`,
      `Primary TMT steel estimated at ~3.85 kg/sq.ft (Fe-500D grade)`,
      `Rates reflect ${city ? city.name : 'National Baseline'} material price indices with statutory taxes`
    ],
  };
}

// ============================================================================
// WORK-CATEGORY SPECIFIC CALCULATORS (CPWD & IS CODE CALIBRATED)
// ============================================================================

export interface FlooringCalculationResult {
  carpetAreaSqFt: number;
  totalFlooringSqFtWithWaste: number;
  tilePieces: number;
  boxesCount: number;
  beddingCementBags: number;
  beddingSandCft: number;
  groutKg: number;
  assumptions: string[];
  warning: string;
}

export function calculateFlooringQuantity(
  carpetAreaSqFt: number,
  tileLengthFt: number = 2.0, // 600mm = ~2 ft
  tileWidthFt: number = 2.0,
  wastePercent: number = 8,
  includeSkirting: boolean = true
): FlooringCalculationResult {
  const safeArea = Math.max(10, carpetAreaSqFt);
  const skirtingMargin = includeSkirting ? 0.08 : 0;
  const wasteMargin = Math.max(0, wastePercent) / 100;
  const totalSqFt = Math.round(safeArea * (1 + wasteMargin + skirtingMargin));

  const singleTileSqFt = Math.max(0.5, tileLengthFt * tileWidthFt);
  const tilePieces = Math.ceil(totalSqFt / singleTileSqFt);
  const piecesPerBox = singleTileSqFt >= 8 ? 2 : singleTileSqFt >= 4 ? 4 : 8;
  const boxesCount = Math.ceil(tilePieces / piecesPerBox);

  // Bedding mortar: 20mm thick 1:4 cement:sand mortar
  const beddingCementBags = Math.round(safeArea * 0.05);
  const beddingSandCft = Math.round(safeArea * 0.16);
  const groutKg = Math.round(safeArea * 0.04);

  return {
    carpetAreaSqFt: safeArea,
    totalFlooringSqFtWithWaste: totalSqFt,
    tilePieces,
    boxesCount,
    beddingCementBags,
    beddingSandCft,
    groutKg,
    assumptions: [
      `Tile dimension: ${tileLengthFt} ft x ${tileWidthFt} ft (${singleTileSqFt.toFixed(1)} sq. ft/piece)`,
      `Includes ${wastePercent}% cutting waste allowance + ${includeSkirting ? '8% skirting border' : 'no skirting'}`,
      `20mm mortar bedding calculated at 1:4 cement-sand mix`,
      `Epoxy/cementitious tile joint grout estimated at 0.04 kg/sq. ft`
    ],
    warning: 'Actual consumption varies with room diagonal cutouts, floor level undulation, and pattern matching.'
  };
}

export interface PaintingCalculationResult {
  carpetAreaSqFt: number;
  effectiveWallCeilingSqFt: number;
  primerLiters: number;
  puttyKg: number;
  emulsionLiters: number;
  assumptions: string[];
  warning: string;
}

export function calculatePaintingQuantity(
  carpetAreaSqFt: number,
  ceilingHeightFt: number = 10,
  coats: number = 2,
  includePutty: boolean = true,
  includePrimer: boolean = true
): PaintingCalculationResult {
  const safeArea = Math.max(20, carpetAreaSqFt);
  // Total paintable surface: ~3.2 x carpet area (walls + ceiling minus doors/windows openings)
  const heightFactor = Math.max(8, ceilingHeightFt) / 10;
  const effectiveArea = Math.round(safeArea * 3.2 * heightFactor);

  // Coverage norms:
  // Interior emulsion: ~130 sq.ft / liter for 2 coats
  const emulsionCoveragePerLiter = coats >= 3 ? 90 : 130;
  const emulsionLiters = Math.ceil(effectiveArea / emulsionCoveragePerLiter);

  // Primer: ~140 sq.ft / liter for 1 coat
  const primerLiters = includePrimer ? Math.ceil(effectiveArea / 140) : 0;

  // Putty: ~16 sq.ft / kg for 2 coats
  const puttyKg = includePutty ? Math.ceil(effectiveArea / 16) : 0;

  return {
    carpetAreaSqFt: safeArea,
    effectiveWallCeilingSqFt: effectiveArea,
    primerLiters,
    puttyKg,
    emulsionLiters,
    assumptions: [
      `Total wall + ceiling surface calculated at 3.2x floor area for ${ceilingHeightFt}ft ceilings (accounting for door/window deductions)`,
      `Dual-coat acrylic wall putty estimated at 16 sq. ft/kg`,
      `Single-coat acrylic primer barrier estimated at 140 sq. ft/liter`,
      `${coats}-coat premium emulsion finish estimated at ${emulsionCoveragePerLiter} sq. ft/liter`
    ],
    warning: 'Rough plaster, high-absorption new walls, or dark-to-light color transitions may require 10-15% additional paint.'
  };
}

export interface BrickworkCalculationResult {
  wallLengthFt: number;
  wallHeightFt: number;
  wallThicknessInches: 4.5 | 9;
  brickType: 'red_clay' | 'aac_block';
  grossAreaSqFt: number;
  netAreaSqFt: number;
  brickCount: number;
  mortarCementBags: number;
  mortarSandCft: number;
  assumptions: string[];
  warning: string;
}

export function calculateBrickworkQuantity(
  wallLengthFt: number,
  wallHeightFt: number,
  wallThicknessInches: 4.5 | 9 = 9,
  brickType: 'red_clay' | 'aac_block' = 'red_clay',
  openingDeductionsSqFt: number = 0
): BrickworkCalculationResult {
  const grossArea = Math.max(1, wallLengthFt * wallHeightFt);
  const netArea = Math.max(1, grossArea - Math.max(0, openingDeductionsSqFt));

  let brickCount = 0;
  let mortarCementBags = 0;
  let mortarSandCft = 0;

  if (brickType === 'red_clay') {
    // 9" wall = ~9.5 bricks/sq.ft of wall elevation; 4.5" wall = ~4.8 bricks/sq.ft
    const brickRate = wallThicknessInches === 9 ? 9.5 : 4.8;
    brickCount = Math.ceil(netArea * brickRate * 1.05); // 5% breakage allowance
    mortarCementBags = Math.round(netArea * (wallThicknessInches === 9 ? 0.08 : 0.04));
    mortarSandCft = Math.round(netArea * (wallThicknessInches === 9 ? 0.35 : 0.18));
  } else {
    // AAC Blocks (600mm x 200mm = 2ft x 0.67ft = 1.34 sq.ft/block)
    brickCount = Math.ceil((netArea / 1.34) * 1.05); // 5% cutting waste
    // AAC uses thin-bed block adhesive (~3.5 kg/sq.ft of wall) instead of thick cement mortar
    mortarCementBags = Math.round(netArea * 0.02);
    mortarSandCft = Math.round(netArea * 0.04);
  }

  return {
    wallLengthFt,
    wallHeightFt,
    wallThicknessInches,
    brickType,
    grossAreaSqFt: grossArea,
    netAreaSqFt: netArea,
    brickCount,
    mortarCementBags,
    mortarSandCft,
    assumptions: [
      `Wall size: ${wallLengthFt}ft length x ${wallHeightFt}ft height (${wallThicknessInches}" thickness)`,
      `Openings deducted: ${openingDeductionsSqFt} sq. ft`,
      `Includes 5% transit and cutting breakage contingency`,
      brickType === 'red_clay' 
        ? 'Standard kiln-fired 9"x4.25"x2.75" red clay bricks with 1:6 cement-sand mortar' 
        : '600x200mm lightweight AAC blocks with polymer-modified adhesive'
    ],
    warning: 'Ensure lintel beam reinforcements above window/door spans are structurally detailed per Indian Standard IS 1905.'
  };
}

export interface ConcreteMixCalculationResult {
  volumeCubicMeters: number;
  volumeCubicFeet: number;
  grade: 'M15' | 'M20' | 'M25';
  cementBags: number;
  sandCft: number;
  aggregateCft: number;
  waterLiters: number;
  assumptions: string[];
  warning: string;
}

export function calculateConcreteQuantity(
  volumeValue: number,
  unit: 'cft' | 'cum' = 'cum',
  grade: 'M15' | 'M20' | 'M25' = 'M20'
): ConcreteMixCalculationResult {
  const volumeCum = unit === 'cum' ? Math.max(0.1, volumeValue) : Math.max(0.1, volumeValue / 35.3147);
  const volumeCft = Math.round(volumeCum * 35.3147);

  // Standard Indian mix design nominal ratios (dry volume factor 1.54):
  // M15 (1:2:4) -> ~6.3 bags cement/cum, 15 cft sand, 30 cft aggregate
  // M20 (1:1.5:3) -> ~8.0 bags cement/cum, 15 cft sand, 30 cft aggregate
  // M25 (1:1:2) -> ~11.0 bags cement/cum, 13 cft sand, 26 cft aggregate
  const cementBagsPerCum = grade === 'M25' ? 11.0 : grade === 'M20' ? 8.2 : 6.4;
  const sandCftPerCum = grade === 'M25' ? 13.5 : grade === 'M20' ? 15.0 : 15.5;
  const aggCftPerCum = grade === 'M25' ? 27.0 : grade === 'M20' ? 30.0 : 31.0;
  const waterLitersPerCum = grade === 'M25' ? 190 : 180;

  return {
    volumeCubicMeters: Number(volumeCum.toFixed(2)),
    volumeCubicFeet: volumeCft,
    grade,
    cementBags: Math.ceil(volumeCum * cementBagsPerCum),
    sandCft: Math.ceil(volumeCum * sandCftPerCum),
    aggregateCft: Math.ceil(volumeCum * aggCftPerCum),
    waterLiters: Math.ceil(volumeCum * waterLitersPerCum),
    assumptions: [
      `Nominal mix grade ${grade} per IS 456-2000`,
      `Dry mortar coefficient of 1.54 applied for void filling & compaction shrinkage`,
      `20mm down crushed granite coarse aggregate & zone-II M-Sand/River sand`
    ],
    warning: 'CRITICAL: Site concrete mixing requires cube strength testing at 7 and 28 days. Ready-mix concrete (RMC) recommended for multi-storey slabs.'
  };
}

export interface StructuralSteelCalculationResult {
  builtUpAreaSqFt: number;
  buildingType: 'residential_g1' | 'residential_g2_plus' | 'commercial';
  totalSteelKg: number;
  totalSteelTonnes: number;
  diameterDistribution: {
    diameterMm: number;
    usage: string;
    percentage: number;
    weightKg: number;
  }[];
  assumptions: string[];
  warning: string;
}

export function calculateStructuralSteelQuantity(
  builtUpAreaSqFt: number,
  buildingType: 'residential_g1' | 'residential_g2_plus' | 'commercial' = 'residential_g1'
): StructuralSteelCalculationResult {
  const safeArea = Math.max(100, builtUpAreaSqFt);
  // Rates in kg / sq.ft built-up area per CPWD handbook
  const ratePerSqFt = buildingType === 'commercial' ? 5.2 : buildingType === 'residential_g2_plus' ? 4.5 : 3.85;
  const totalKg = Math.round(safeArea * ratePerSqFt);
  const totalTonnes = Number((totalKg / 1000).toFixed(2));

  const diameterDistribution = [
    { diameterMm: 8, usage: 'Column & beam shear stirrups (rings), slab distribution steel', percentage: 20, weightKg: Math.round(totalKg * 0.20) },
    { diameterMm: 10, usage: 'Slab main reinforcement, staircase rebar', percentage: 25, weightKg: Math.round(totalKg * 0.25) },
    { diameterMm: 12, usage: 'Plinth beams, lintels, secondary frame beams', percentage: 25, weightKg: Math.round(totalKg * 0.25) },
    { diameterMm: 16, usage: 'Primary column vertical reinforcement, foundation footing mesh', percentage: 20, weightKg: Math.round(totalKg * 0.20) },
    { diameterMm: 20, usage: 'Heavy load-bearing ground columns & transfer girders', percentage: 10, weightKg: Math.round(totalKg * 0.10) },
  ];

  return {
    builtUpAreaSqFt: safeArea,
    buildingType,
    totalSteelKg: totalKg,
    totalSteelTonnes: totalTonnes,
    diameterDistribution,
    assumptions: [
      `Fe-500D / Fe-550D TMT high-yield corrosion-resistant rebar conforming to IS 1786`,
      `Design consumption norm: ${ratePerSqFt} kg / sq. ft built-up area for ${buildingType.replace(/_/g, ' ')}`,
      `Includes 4% cutting overlap, lap splices & crank wastage allowance`
    ],
    warning: 'MANDATORY SAFETY NOTICE: Simplified design ratio only. Structural steel bar-bending schedules (BBS) MUST be certified by a licensed structural engineer with soil bearing test report and RERA/IS 456-2000 seismic zone compliance.'
  };
}
