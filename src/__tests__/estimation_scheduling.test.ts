import { describe, it, expect } from 'vitest';
import { calculateConstructionEstimate } from '../lib/pricing/pricingEngine';
import { 
  calculateMaterialQuantities,
  calculateFlooringQuantity,
  calculatePaintingQuantity,
  calculateBrickworkQuantity,
  calculateConcreteQuantity,
  calculateStructuralSteelQuantity
} from '../lib/pricing/quantityCalculator';
import { 
  calculateCriticalPathSchedule, 
  recalculateScheduleWithDelays, 
  generateCategoryMilestones, 
  formatIndianDateDDMMYYYY 
} from '../lib/pricing/schedulingEngine';
import { aiEstimationService } from '../lib/pricing/aiEstimationService';

describe('Pricing Engine & Unit Calculations', () => {
  it('correctly calculates construction estimate for 2,000 sq. ft in Mumbai Standard tier', () => {
    const estimate = calculateConstructionEstimate(2000, 'Standard', 'mumbai');
    expect(estimate.builtUpAreaSqFt).toBe(2000);
    expect(estimate.city.name).toBe('Mumbai');
    expect(estimate.baseConstructionCost).toBeGreaterThan(0);
    expect(estimate.statutoryGst).toBe(Math.round(estimate.baseConstructionCost * 0.18));
    expect(estimate.contingencyReserve).toBe(Math.round(estimate.baseConstructionCost * 0.05));
    expect(estimate.architecturalFee).toBe(Math.round(estimate.baseConstructionCost * 0.035));
    expect(estimate.totalEstimatedCostINR).toBe(
      estimate.baseConstructionCost + estimate.statutoryGst + estimate.contingencyReserve + estimate.architecturalFee
    );
  });

  it('normalizes minimum area bound to prevent zero or negative divisions', () => {
    const lowEst = calculateConstructionEstimate(-500, 'Standard', 'mumbai');
    expect(lowEst.builtUpAreaSqFt).toBe(100);
  });

  it('calculates CPWD-compliant material quantities with waste margins', () => {
    const boq = calculateMaterialQuantities({ builtUpAreaSqFt: 1000, wasteMarginPercent: 7 }, 'mumbai');
    expect(boq.builtUpAreaSqFt).toBe(1000);
    // ~0.40 bags/sq.ft * 1.07 = ~428 bags
    expect(boq.cementBags).toBeGreaterThanOrEqual(400);
    expect(boq.steelKg).toBeGreaterThanOrEqual(3800);
    expect(boq.estimatedMaterialCostINR).toBeGreaterThan(0);
    expect(boq.assumptions.length).toBeGreaterThan(0);
  });
});

describe('Critical-Path Scheduling Engine', () => {
  it('computes realistic CPM timeline with mandatory concrete curing days', () => {
    const schedule = calculateCriticalPathSchedule(2000);
    expect(schedule.tasks.length).toBe(10);
    expect(schedule.curingBufferDaysTotal).toBeGreaterThan(20);
    expect(schedule.criticalPathTaskIds.length).toBeGreaterThan(0);
    expect(schedule.totalCalendarDays).toBeGreaterThan(schedule.totalWorkingDays);
    expect(schedule.totalMonthsEstimate).toBeGreaterThanOrEqual(5);
  });

  it('correctly recalculates completion target when critical-path task encounters delay', () => {
    const baseSchedule = calculateCriticalPathSchedule(2000);
    const criticalTask = baseSchedule.criticalPathTaskIds[0];

    const delayed = recalculateScheduleWithDelays(baseSchedule, [
      { taskId: criticalTask, delayDays: 14 }
    ]);

    expect(delayed.criticalDelayDaysAdded).toBe(14);
    expect(delayed.revisedCalendarDays).toBe(baseSchedule.totalCalendarDays + 14);
    expect(delayed.impactSummary).toContain('Critical path delayed');
  });

  it('does not inflate project finish date when delay occurs on task with float', () => {
    const baseSchedule = calculateCriticalPathSchedule(2000);
    const nonCriticalTask = baseSchedule.tasks.find((t) => !t.isCriticalPath);

    if (nonCriticalTask) {
      const delayed = recalculateScheduleWithDelays(baseSchedule, [
        { taskId: nonCriticalTask.id, delayDays: 2 }
      ]);
      expect(delayed.criticalDelayDaysAdded).toBe(0);
      expect(delayed.revisedCalendarDays).toBe(baseSchedule.totalCalendarDays);
    }
  });
});

describe('AI Estimation Service Deterministic Authority', () => {
  it('interprets renovation prompts and extracts stated measurements', () => {
    const result = aiEstimationService.interpretRequirement({
      userPrompt: 'Need complete interior renovation for my 1500 sq ft 3bhk apartment in Mumbai with premium tiles'
    });

    expect(result.detectedCategory).toBe('Home Renovation');
    expect(result.recommendedAreaSqFt).toBe(1500);
    expect(result.recommendedTier).toBe('Premium');
    expect(result.targetedQuestions.length).toBe(3);
    expect(result.isDeterministicFallback).toBe(true);
  });

  it('generates complete verified estimate without fabricating live prices', () => {
    const fullEstimate = aiEstimationService.generateCompleteEstimate({
      userPrompt: 'Constructing 2400 sq ft independent house in Delhi NCR',
      projectCity: 'delhi-ncr'
    });

    expect(fullEstimate.financialEstimate.city.id).toBe('delhi-ncr');
    expect(fullEstimate.materialQuantities.builtUpAreaSqFt).toBe(2400);
    expect(fullEstimate.scheduleForecast.totalMonthsEstimate).toBeGreaterThan(6);
    expect(fullEstimate.aiExplanation).toContain('indicative budget benchmark');
  });
});

describe('Work-Category Quantity Calculators (CPWD Calibrated)', () => {
  it('calculates flooring quantity with tiles, boxes, bedding mortar and skirting', () => {
    const flooring = calculateFlooringQuantity(1000, 2, 2, 8, true);
    expect(flooring.carpetAreaSqFt).toBe(1000);
    expect(flooring.totalFlooringSqFtWithWaste).toBeGreaterThan(1000);
    expect(flooring.tilePieces).toBeGreaterThan(250);
    expect(flooring.boxesCount).toBeGreaterThan(60);
    expect(flooring.beddingCementBags).toBeGreaterThan(30);
    expect(flooring.warning).toBeDefined();
  });

  it('calculates painting requirements with primer, putty and emulsion liters', () => {
    const paint = calculatePaintingQuantity(1000, 10, 2, true, true);
    expect(paint.effectiveWallCeilingSqFt).toBeGreaterThanOrEqual(3000);
    expect(paint.primerLiters).toBeGreaterThan(15);
    expect(paint.puttyKg).toBeGreaterThan(150);
    expect(paint.emulsionLiters).toBeGreaterThan(20);
  });

  it('calculates brickwork and mortar for 9-inch load-bearing wall', () => {
    const bricks = calculateBrickworkQuantity(30, 10, 9, 'red_clay', 40); // 30x10ft wall with 40sqft opening
    expect(bricks.grossAreaSqFt).toBe(300);
    expect(bricks.netAreaSqFt).toBe(260);
    expect(bricks.brickCount).toBeGreaterThan(2000);
    expect(bricks.mortarCementBags).toBeGreaterThan(15);
    expect(bricks.mortarSandCft).toBeGreaterThan(70);
  });

  it('calculates concrete mix dry batching per IS 456-2000', () => {
    const concrete = calculateConcreteQuantity(10, 'cum', 'M20');
    expect(concrete.volumeCubicMeters).toBe(10);
    expect(concrete.cementBags).toBeGreaterThanOrEqual(80);
    expect(concrete.sandCft).toBeGreaterThan(140);
    expect(concrete.aggregateCft).toBeGreaterThan(280);
    expect(concrete.warning).toContain('CRITICAL');
  });

  it('calculates structural steel detailing ratio with mandatory safety warning', () => {
    const steel = calculateStructuralSteelQuantity(2000, 'residential_g1');
    expect(steel.totalSteelKg).toBeGreaterThan(7000);
    expect(steel.totalSteelTonnes).toBeGreaterThan(7);
    expect(steel.diameterDistribution.length).toBe(5);
    expect(steel.warning).toContain('MANDATORY SAFETY NOTICE');
  });
});

describe('India Location, Dynamic Duration & Category Milestones', () => {
  it('supports Visakhapatnam (Andhra Pradesh) regional cost calibration', () => {
    const vizagEst = calculateConstructionEstimate(2400, 'Standard', 'visakhapatnam', 'New Home Construction');
    expect(vizagEst.city.name).toBe('Visakhapatnam');
    expect(vizagEst.city.state).toBe('Andhra Pradesh');
    expect(vizagEst.totalEstimatedCostINR).toBeGreaterThan(4000000);
  });

  it('recalculates dynamic duration across area, floors, category, and quality', () => {
    const smallGround = calculateCriticalPathSchedule(1000, {
      category: 'New Home Construction',
      floorCount: 1,
      hasBasement: false,
      complexity: 'Standard',
      tier: 'Balanced',
    });

    const largeGPlus2 = calculateCriticalPathSchedule(3000, {
      category: 'New Home Construction',
      floorCount: 3,
      hasBasement: false,
      complexity: 'High',
      tier: 'Premium',
      additionalWorkCount: 3,
    });

    const kitchenOnly = calculateCriticalPathSchedule(250, {
      category: 'Kitchen Renovation',
      floorCount: 1,
    });

    expect(largeGPlus2.totalCalendarDays).toBeGreaterThan(smallGround.totalCalendarDays);
    expect(kitchenOnly.totalCalendarDays).toBeLessThan(smallGround.totalCalendarDays);
    expect(largeGPlus2.estimatedStartDate).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(largeGPlus2.targetCompletionDate).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(largeGPlus2.indicativeDisclaimer).toContain('not a guaranteed deadline');
  });

  it('generates 13 construction stages for New Home Construction and 5 stages for Kitchen Renovation', () => {
    const newHomeMilestones = generateCategoryMilestones('New Home Construction', 5000000, 240);
    expect(newHomeMilestones.length).toBe(13);
    expect(newHomeMilestones.reduce((s, m) => s + m.percentage, 0)).toBe(100);
    expect(newHomeMilestones[0].title).toBe('Site Preparation');
    expect(newHomeMilestones[12].title).toBe('Handover');

    const kitchenMilestones = generateCategoryMilestones('Kitchen Renovation', 450000, 35);
    expect(kitchenMilestones.length).toBe(5);
    expect(kitchenMilestones.reduce((s, m) => s + m.percentage, 0)).toBe(100);
  });

  it('formats dates cleanly in Indian DD/MM/YYYY format', () => {
    const d = new Date(2026, 11, 8); // 08 Dec 2026
    expect(formatIndianDateDDMMYYYY(d)).toBe('08/12/2026');
  });
});
