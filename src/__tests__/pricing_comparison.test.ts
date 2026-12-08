import { describe, it, expect } from 'vitest';
import {
  calculateConstructionEstimate,
  compareSpecificationTiers,
  getCityById,
  CONSTRUCTION_TIERS,
} from '../lib/pricing/pricingEngine';
import { formatINR } from '../lib/pricing/formatINR';

describe('Pricing Engine & Specification Tier Comparison Integrity', () => {
  it('verifies all 4 canonical tiers (Basic, Standard, Premium, Luxury/Pro) with distinct specs', () => {
    expect(CONSTRUCTION_TIERS.length).toBe(4);
    const tierIds = CONSTRUCTION_TIERS.map((t) => t.tier);
    expect(tierIds).toEqual(['Basic', 'Standard', 'Premium', 'Luxury']);

    CONSTRUCTION_TIERS.forEach((t) => {
      expect(t.baseRatePerSqFt).toBeGreaterThan(0);
      expect(t.specifications.cement).toBeTruthy();
      expect(t.specifications.steel).toBeTruthy();
      expect(t.specifications.brickBlock).toBeTruthy();
      expect(t.specifications.flooring).toBeTruthy();
      expect(t.specifications.electrical).toBeTruthy();
      expect(t.specifications.plumbingSanitary).toBeTruthy();
      expect(t.specifications.painting).toBeTruthy();
      expect(t.labourInclusions).toBeTruthy();
      expect((t.exclusions || []).length).toBeGreaterThan(0);
    });
  });

  it('calculates Basic < Standard < Premium < Luxury totals accurately without duplicate GST or contingency', () => {
    const comparison = compareSpecificationTiers(3000, 'visakhapatnam', {
      category: 'New Home Construction',
      floorCount: 3,
      floorAreas: [
        { floorName: 'Ground Floor', areaSqFt: 1200 },
        { floorName: 'First Floor', areaSqFt: 1000 },
        { floorName: 'Second Floor', areaSqFt: 800 },
      ],
      additionalWorkItems: ['Modular Kitchen & Wardrobes'],
    });

    expect(comparison.length).toBe(4);

    // Strictly ascending totals across tiers
    expect(comparison[0].estimate.totalEstimatedCostINR).toBeLessThan(comparison[1].estimate.totalEstimatedCostINR);
    expect(comparison[1].estimate.totalEstimatedCostINR).toBeLessThan(comparison[2].estimate.totalEstimatedCostINR);
    expect(comparison[2].estimate.totalEstimatedCostINR).toBeLessThan(comparison[3].estimate.totalEstimatedCostINR);

    // Independent mathematical check on Standard (index 1) in Visakhapatnam (0.97x)
    const std = comparison[1].estimate;
    const expectedBaseCivil = 3000 * Math.round(2150 * 0.97); // 3000 * 2086
    const expectedAddOn = Math.round(185000 * 0.97);
    const taxableCivil = expectedBaseCivil + expectedAddOn;

    expect(std.builtUpAreaSqFt).toBe(3000);
    expect(std.city.name).toBe('Visakhapatnam');
    expect(std.baseConstructionCost).toBe(expectedBaseCivil);
    expect(std.additionalWorkCost).toBe(expectedAddOn);
    expect(std.statutoryGst).toBe(Math.round(taxableCivil * 0.18)); // Applied strictly ONCE
    expect(std.contingencyReserve).toBe(Math.round(taxableCivil * 0.05)); // Applied strictly ONCE
    expect(std.architecturalFee).toBe(Math.round(taxableCivil * 0.035));

    // Material + labour split must sum strictly to baseConstructionCost (zero double counting in total)
    const splitSum =
      std.materialCost +
      std.labourCost +
      std.equipmentCost +
      std.transportCost +
      std.wastageCost +
      std.contractorOverheads +
      std.contractorProfit;
    expect(splitSum).toBe(std.baseConstructionCost);

    expect(std.totalEstimatedCostINR).toBe(
      taxableCivil + std.architecturalFee + std.contingencyReserve + std.statutoryGst
    );
  });

  it('preserves Visakhapatnam benchmark multiplier and reflects regional differences', () => {
    const vizag = getCityById('visakhapatnam');
    expect(vizag.overallMultiplier).toBe(0.97);
    expect(vizag.state).toBe('Andhra Pradesh');

    const vizagEst = calculateConstructionEstimate(2000, 'Standard', 'visakhapatnam');
    const mumbaiEst = calculateConstructionEstimate(2000, 'Standard', 'mumbai');

    expect(mumbaiEst.totalEstimatedCostINR).toBeGreaterThan(vizagEst.totalEstimatedCostINR);
    expect(formatINR(vizagEst.totalEstimatedCostINR)).toContain('₹');
    expect(formatINR(vizagEst.totalEstimatedCostINR)).not.toContain('$');
  });

  it('applies category cost scaling instead of pricing painting like new construction', () => {
    const newHome = calculateConstructionEstimate(1500, 'Standard', 'visakhapatnam', 'New Home Construction');
    const paintingOnly = calculateConstructionEstimate(1500, 'Standard', 'visakhapatnam', 'Painting');

    expect(paintingOnly.totalEstimatedCostINR).toBeLessThan(newHome.totalEstimatedCostINR * 0.25);
  });
});
