import { describe, it, expect } from 'vitest';
import { auditPricingFreshness } from '../lib/pricing/pricingFreshness';
import { 
  calculateFlooringQuantity,
  calculatePaintingQuantity,
  calculateBrickworkQuantity,
  calculateConcreteQuantity,
  calculateStructuralSteelQuantity 
} from '../lib/pricing/quantityCalculator';

describe('Pricing Freshness Engine & Edge Cases', () => {
  it('runs price freshness audit across cities, materials, and labour', () => {
    const report = auditPricingFreshness();
    expect(report.totalCitiesChecked).toBe(31);
    expect(report.totalMaterialsChecked).toBeGreaterThanOrEqual(7);
    expect(report.totalLabourChecked).toBeGreaterThanOrEqual(6);
    expect(report.overallHealthScore).toBeGreaterThanOrEqual(70);
    expect(report.issues).toBeDefined();
    expect(report.auditTimestamp).toBeDefined();
  });

  it('handles zero or minimal flooring area boundary gracefully', () => {
    const res = calculateFlooringQuantity(0, 2, 2, 8, false);
    // Should clamp to safe minimum 10 sq ft to avoid division by zero
    expect(res.carpetAreaSqFt).toBe(10);
    expect(res.tilePieces).toBeGreaterThan(0);
    expect(res.boxesCount).toBeGreaterThan(0);
  });

  it('calculates painting quantities with high ceiling factor', () => {
    const standard = calculatePaintingQuantity(1000, 10, 2);
    const doubleHeight = calculatePaintingQuantity(1000, 18, 2);
    // Double height ceiling (18ft) must yield higher effective wall surface than 10ft
    expect(doubleHeight.effectiveWallCeilingSqFt).toBeGreaterThan(standard.effectiveWallCeilingSqFt);
    expect(doubleHeight.emulsionLiters).toBeGreaterThan(standard.emulsionLiters);
  });

  it('calculates brickwork with opening deductions correctly', () => {
    // 20ft length x 10ft height = 200 sq.ft wall
    const withoutDeductions = calculateBrickworkQuantity(20, 10, 9, 'red_clay', 0);
    // With 50 sq.ft door & window openings deducted
    const withDeductions = calculateBrickworkQuantity(20, 10, 9, 'red_clay', 50);

    expect(withoutDeductions.netAreaSqFt).toBe(200);
    expect(withDeductions.netAreaSqFt).toBe(150);
    expect(withDeductions.brickCount).toBeLessThan(withoutDeductions.brickCount);
    expect(withDeductions.mortarCementBags).toBeLessThan(withoutDeductions.mortarCementBags);
  });

  it('calculates concrete mix for M15 vs M25 strength grades accurately', () => {
    const m15 = calculateConcreteQuantity(10, 'cum', 'M15');
    const m25 = calculateConcreteQuantity(10, 'cum', 'M25');

    // M25 is richer in cement (1:1:2) than M15 (1:2:4)
    expect(m25.cementBags).toBeGreaterThan(m15.cementBags);
    // Water requirement
    expect(m25.waterLiters).toBeGreaterThan(0);
  });

  it('provides commercial steel ratio higher than residential G+1', () => {
    const residential = calculateStructuralSteelQuantity(2000, 'residential_g1');
    const commercial = calculateStructuralSteelQuantity(2000, 'commercial');

    expect(commercial.totalSteelKg).toBeGreaterThan(residential.totalSteelKg);
    expect(residential.warning).toContain('MANDATORY SAFETY NOTICE');
  });
});
