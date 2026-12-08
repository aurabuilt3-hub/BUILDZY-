/**
 * Buildzy Project Scheduling & Critical-Path Duration Engine
 * Deterministic CPM (Critical Path Method) implementation tailored for Indian Residential Construction.
 * Models sequential dependencies, concrete curing buffers, and crew productivity without LLM hallucination.
 */

export interface ScheduleTaskInput {
  id: string;
  name: string;
  tradeGroup: 'Civil' | 'Structural' | 'MEP' | 'Finishing' | 'Inspection';
  quantitySqFt: number;
  crewSize: number;
  baseDaysPer1000SqFt: number;
  predecessorIds: string[];
  mandatoryCuringDays?: number; // Concrete slab curing, plaster drying, tile settling
  weatherSensitivity?: 'High' | 'Medium' | 'Low';
}

export interface ScheduledTaskOutput {
  id: string;
  name: string;
  tradeGroup: string;
  durationWorkingDays: number;
  durationCalendarDays: number;
  curingDays: number;
  earlyStartDay: number;
  earlyFinishDay: number;
  lateStartDay: number;
  lateFinishDay: number;
  slackDays: number;
  isCriticalPath: boolean;
  predecessorIds: string[];
  productivityBasis: string;
}

export interface ProjectScheduleForecast {
  projectAreaSqFt: number;
  totalWorkingDays: number;
  totalCalendarDays: number;
  totalMonthsEstimate: number;
  estimatedStartDate: string; // DD/MM/YYYY Indian format
  targetCompletionDate: string; // DD/MM/YYYY indicative reference
  currentStage: string;
  indicativeDisclaimer: string;
  criticalPathTaskIds: string[];
  tasks: ScheduledTaskOutput[];
  curingBufferDaysTotal: number;
  assumptions: string[];
  confidence: 'High' | 'Moderate' | 'Preliminary';
  version: string;
}

export interface ScheduleCalculationOptions {
  category?: string;
  floorCount?: number;
  hasBasement?: boolean;
  complexity?: 'Standard' | 'Moderate' | 'High';
  tier?: 'Budget-friendly' | 'Balanced' | 'Premium';
  additionalWorkCount?: number;
  startDate?: Date;
}

const CATEGORY_DURATION_FACTORS: Record<string, number> = {
  'New Home Construction': 1.0,
  'Floor Extension': 0.85,
  'Structural Modification': 0.65,
  'Home Renovation': 0.55,
  'Interior Design': 0.48,
  'Kitchen Renovation': 0.30,
  'Bathroom Renovation': 0.25,
  'Flooring': 0.22,
  'Painting': 0.18,
  'Plumbing Work': 0.20,
  'Plumbing': 0.20,
  'Electrical Work': 0.20,
  'Other Custom Work': 0.45,
};

export function formatIndianDateDDMMYYYY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Standard Indian residential construction CPM network activities
 */
export function generateBaselineConstructionActivities(areaSqFt: number): ScheduleTaskInput[] {
  const safeArea = Math.max(200, areaSqFt);

  return [
    {
      id: 'task-1-site-survey',
      name: 'Site Topography Survey, Soil Testing & Boundary Pegging',
      tradeGroup: 'Inspection',
      quantitySqFt: safeArea,
      crewSize: 3,
      baseDaysPer1000SqFt: 4,
      predecessorIds: [],
      mandatoryCuringDays: 0,
      weatherSensitivity: 'Medium',
    },
    {
      id: 'task-2-excavation',
      name: 'Earthwork Excavation, Anti-Termite & PCC Foundation Bed',
      tradeGroup: 'Civil',
      quantitySqFt: safeArea,
      crewSize: 6,
      baseDaysPer1000SqFt: 8,
      predecessorIds: ['task-1-site-survey'],
      mandatoryCuringDays: 3, // PCC initial set
      weatherSensitivity: 'High',
    },
    {
      id: 'task-3-plinth-beam',
      name: 'RCC Column Footings, Plinth Beam & Damp Proof Course (DPC)',
      tradeGroup: 'Structural',
      quantitySqFt: safeArea,
      crewSize: 8,
      baseDaysPer1000SqFt: 12,
      predecessorIds: ['task-2-excavation'],
      mandatoryCuringDays: 7, // Plinth beam water curing
      weatherSensitivity: 'Medium',
    },
    {
      id: 'task-4-ground-slab',
      name: 'Ground Floor RCC Columns, Shuttering & Roof Slab Casting',
      tradeGroup: 'Structural',
      quantitySqFt: safeArea,
      crewSize: 10,
      baseDaysPer1000SqFt: 16,
      predecessorIds: ['task-3-plinth-beam'],
      mandatoryCuringDays: 14, // Mandatory 14-day ponding water curing for RCC slab
      weatherSensitivity: 'High',
    },
    {
      id: 'task-5-brickwork',
      name: 'Superstructure Brickwork / AAC Masonry & Door Frame Fixing',
      tradeGroup: 'Civil',
      quantitySqFt: safeArea,
      crewSize: 6,
      baseDaysPer1000SqFt: 14,
      predecessorIds: ['task-4-ground-slab'],
      mandatoryCuringDays: 5, // Masonry wall curing
      weatherSensitivity: 'Low',
    },
    {
      id: 'task-6-mep-conduiting',
      name: 'Concealed Electrical Conduiting, Plumbing CPVC Rough-in & Chasing',
      tradeGroup: 'MEP',
      quantitySqFt: safeArea,
      crewSize: 4,
      baseDaysPer1000SqFt: 10,
      predecessorIds: ['task-5-brickwork'],
      mandatoryCuringDays: 0,
      weatherSensitivity: 'Low',
    },
    {
      id: 'task-7-internal-plaster',
      name: 'Dual-Coat Internal & External Sand-Faced Plastering',
      tradeGroup: 'Civil',
      quantitySqFt: safeArea,
      crewSize: 6,
      baseDaysPer1000SqFt: 14,
      predecessorIds: ['task-6-mep-conduiting'],
      mandatoryCuringDays: 10, // Wall plaster water curing
      weatherSensitivity: 'Medium',
    },
    {
      id: 'task-8-flooring-tiles',
      name: 'Vitrified Floor Tiles Laying, Skirting & Epoxy Grouting',
      tradeGroup: 'Finishing',
      quantitySqFt: safeArea,
      crewSize: 4,
      baseDaysPer1000SqFt: 12,
      predecessorIds: ['task-7-internal-plaster'],
      mandatoryCuringDays: 4, // Tile adhesive curing
      weatherSensitivity: 'Low',
    },
    {
      id: 'task-9-painting-fixtures',
      name: 'Acrylic Putty, Primer, 2-Coat Royale Painting & Sanitary Fixture Install',
      tradeGroup: 'Finishing',
      quantitySqFt: safeArea,
      crewSize: 5,
      baseDaysPer1000SqFt: 10,
      predecessorIds: ['task-8-flooring-tiles'],
      mandatoryCuringDays: 2,
      weatherSensitivity: 'Low',
    },
    {
      id: 'task-10-handover',
      name: 'Final Deep Clean, Snag-List Clearance & Key Handover',
      tradeGroup: 'Inspection',
      quantitySqFt: safeArea,
      crewSize: 3,
      baseDaysPer1000SqFt: 3,
      predecessorIds: ['task-9-painting-fixtures'],
      mandatoryCuringDays: 0,
      weatherSensitivity: 'Low',
    },
  ];
}

/**
 * Computes Critical Path Schedule for Indian Residential Projects
 * Supports multi-factor dynamic duration via optional options parameter while keeping
 * single-argument baseline calculation deterministic.
 */
export function calculateCriticalPathSchedule(
  areaSqFt: number,
  options?: ScheduleCalculationOptions
): ProjectScheduleForecast {
  const activities = generateBaselineConstructionActivities(areaSqFt);
  const baseScaleFactor = Math.max(0.6, areaSqFt / 1000);

  // Dynamic multipliers when options are provided
  let dynamicMultiplier = 1.0;
  let floorMultiplier = 1.0;
  let categoryMultiplier = 1.0;
  let tierMultiplier = 1.0;
  let complexityMultiplier = 1.0;
  let workItemsMultiplier = 1.0;

  if (options) {
    categoryMultiplier = CATEGORY_DURATION_FACTORS[options.category || 'New Home Construction'] ?? 0.75;
    const floors = Math.max(1, options.floorCount || 1);
    floorMultiplier = 1 + Math.max(0, floors - 1) * 0.22 + (options.hasBasement ? 0.25 : 0);
    tierMultiplier = options.tier === 'Premium' ? 1.12 : options.tier === 'Balanced' ? 1.05 : 1.0;
    complexityMultiplier = options.complexity === 'High' ? 1.2 : options.complexity === 'Moderate' ? 1.1 : 1.0;
    workItemsMultiplier = 1 + Math.min(0.25, (options.additionalWorkCount || 0) * 0.03);
    dynamicMultiplier = categoryMultiplier * floorMultiplier * tierMultiplier * complexityMultiplier * workItemsMultiplier;
  }

  const scaleFactor = baseScaleFactor * dynamicMultiplier;

  // 1. Calculate individual task durations
  const computedTasks: {
    input: ScheduleTaskInput;
    workingDays: number;
    calendarDays: number;
    curingDays: number;
    earlyStart: number;
    earlyFinish: number;
    lateStart: number;
    lateFinish: number;
  }[] = activities.map((act) => {
    const rawWorkingDays = Math.max(1, Math.ceil(act.baseDaysPer1000SqFt * scaleFactor));
    const curingDays = options
      ? Math.round((act.mandatoryCuringDays || 0) * Math.max(0.25, categoryMultiplier))
      : act.mandatoryCuringDays || 0;
    const calendarDays = rawWorkingDays + curingDays;
    return {
      input: act,
      workingDays: rawWorkingDays,
      calendarDays,
      curingDays,
      earlyStart: 0,
      earlyFinish: 0,
      lateStart: 0,
      lateFinish: 0,
    };
  });

  const taskMap = new Map(computedTasks.map((t) => [t.input.id, t]));

  // 2. Forward Pass: Calculate Early Start (ES) and Early Finish (EF)
  for (const task of computedTasks) {
    if (task.input.predecessorIds.length === 0) {
      task.earlyStart = 0;
    } else {
      let maxPredecessorFinish = 0;
      for (const predId of task.input.predecessorIds) {
        const pred = taskMap.get(predId);
        if (pred && pred.earlyFinish > maxPredecessorFinish) {
          maxPredecessorFinish = pred.earlyFinish;
        }
      }
      task.earlyStart = maxPredecessorFinish;
    }
    task.earlyFinish = task.earlyStart + task.calendarDays;
  }

  // 3. Project Total Duration (EF of final task)
  const totalCalendarDays = Math.max(...computedTasks.map((t) => t.earlyFinish));

  // 4. Backward Pass: Calculate Late Start (LS) and Late Finish (LF)
  for (let i = computedTasks.length - 1; i >= 0; i--) {
    const task = computedTasks[i];
    // Find all successors
    const successors = computedTasks.filter((t) => t.input.predecessorIds.includes(task.input.id));
    if (successors.length === 0) {
      task.lateFinish = totalCalendarDays;
    } else {
      task.lateFinish = Math.min(...successors.map((s) => s.lateStart));
    }
    task.lateStart = task.lateFinish - task.calendarDays;
  }

  // 5. Identify Critical Path (Slack = LS - ES == 0)
  const scheduledTasks: ScheduledTaskOutput[] = computedTasks.map((t) => {
    const slack = t.lateStart - t.earlyStart;
    const isCritical = slack <= 0.001;

    return {
      id: t.input.id,
      name: t.input.name,
      tradeGroup: t.input.tradeGroup,
      durationWorkingDays: t.workingDays,
      durationCalendarDays: t.calendarDays,
      curingDays: t.curingDays,
      earlyStartDay: t.earlyStart,
      earlyFinishDay: t.earlyFinish,
      lateStartDay: t.lateStart,
      lateFinishDay: t.lateFinish,
      slackDays: slack,
      isCriticalPath: isCritical,
      predecessorIds: t.input.predecessorIds,
      productivityBasis: `Crew of ${t.input.crewSize} workers @ ~${t.input.baseDaysPer1000SqFt} days/1k sq.ft`,
    };
  });

  const criticalPathTaskIds = scheduledTasks.filter((t) => t.isCriticalPath).map((t) => t.id);
  const totalWorkingDays = computedTasks.reduce((sum, t) => sum + t.workingDays, 0);
  const curingBufferDaysTotal = computedTasks.reduce((sum, t) => sum + t.curingDays, 0);
  const totalMonthsEstimate = Number((totalCalendarDays / 30).toFixed(1));

  const startDate = options?.startDate ? new Date(options.startDate) : new Date();
  const completionDate = new Date(startDate);
  completionDate.setDate(completionDate.getDate() + totalCalendarDays);

  const estimatedStartDate = formatIndianDateDDMMYYYY(startDate);
  const targetCompletionDate = formatIndianDateDDMMYYYY(completionDate);

  const indicativeDisclaimer =
    'Indicative Reference Estimate Only: Target completion date is not a guaranteed deadline. Actual schedule depends on labour availability, material supply lead times, weather/monsoon conditions, municipal approvals, and site readiness.';

  return {
    projectAreaSqFt: areaSqFt,
    totalWorkingDays,
    totalCalendarDays,
    totalMonthsEstimate,
    estimatedStartDate,
    targetCompletionDate,
    currentStage: options?.category ? `${options.category} — Scope Planning` : 'Planning & Pre-Construction',
    indicativeDisclaimer,
    criticalPathTaskIds,
    tasks: scheduledTasks,
    curingBufferDaysTotal,
    assumptions: [
      `Computed using Critical Path Method (CPM) with Finish-to-Start predecessor ordering`,
      `Adjusted dynamically for ${areaSqFt.toLocaleString('en-IN')} sq. ft across ${options?.floorCount || 1} floor(s)${options?.hasBasement ? ' + Basement' : ''} (${options?.category || 'Residential Construction'})`,
      `Includes mandatory concrete curing (${curingBufferDaysTotal} calendar days total across structural & plaster stages)`,
      `Assumes 6 working days per week per standard Indian construction practice`,
    ],
    confidence: areaSqFt <= 3500 ? 'High' : 'Moderate',
    version: options ? 'cpm_v2_dynamic_india' : 'cpm_v1_residential',
  };
}

export interface CategoryMilestoneTemplateItem {
  id: string;
  title: string;
  description: string;
  percentage: number;
  status: 'Completed' | 'In Progress' | 'Upcoming';
  targetDate: string;
  payoutAmount: number;
  isPaid: boolean;
}

/**
 * Generates work-category-specific milestones rather than one rigid template for all projects.
 * Totals 100% of agreed/estimated project budget and assigns sequential DD/MM/YYYY target dates.
 */
export function generateCategoryMilestones(
  category: string,
  totalBudgetINR: number,
  totalCalendarDays: number,
  startDate: Date = new Date()
): CategoryMilestoneTemplateItem[] {
  const newConstructionStages = [
    { title: 'Site Preparation', desc: 'Plot clearing, temporary water/power & benchmark marking', pct: 5 },
    { title: 'Excavation', desc: 'Footing trench excavation & anti-termite chemical barrier', pct: 6 },
    { title: 'Foundation', desc: 'PCC bed, isolated/raft footing rebar mesh & foundation concrete', pct: 10 },
    { title: 'Plinth Work', desc: 'Plinth beam casting, soil backfilling & damp-proof course (DPC)', pct: 8 },
    { title: 'RCC Columns and Beams', desc: 'Vertical column rebar cages, shuttering & beam tie-ins', pct: 10 },
    { title: 'Slab Work', desc: 'Roof shuttering, conduit boxing, M20/M25 slab casting & 14-day pond curing', pct: 12 },
    { title: 'Brickwork / Blockwork', desc: 'External 9" / 6" AAC blockwork, lintel beams & window sills', pct: 9 },
    { title: 'Plastering', desc: 'Internal gypsum/cement plaster & external waterproof sand-faced plaster', pct: 8 },
    { title: 'Electrical and Plumbing', desc: 'Concealed FR conduits, distribution boards, CPVC & SWR pressure testing', pct: 9 },
    { title: 'Flooring and Tiling', desc: 'Screeding, vitrified tiles, skirting, epoxy grouting & granite counters', pct: 9 },
    { title: 'Painting and Finishing', desc: '2-coat putty, primer, interior Royale / exterior Apex Ultima & joinery', pct: 7 },
    { title: 'Final Inspection', desc: 'Joint client-engineer snag-list audit, load test & plumbing leak check', pct: 4 },
    { title: 'Handover', desc: 'Deep site clean, warranty handover & key transfer', pct: 3 },
  ];

  const renovationStages = [
    { title: 'Site Protection & Dismantling', desc: 'Floor sheet masking, old fixture removal & safe debris carting', pct: 12 },
    { title: 'Civil & Structural Patching', desc: 'Masonry alterations, wall chasing & DPC crack injection repairs', pct: 16 },
    { title: 'Electrical and Plumbing Re-routing', desc: 'Concealed wiring upgrades, MCB panel & CPVC wet-line testing', pct: 18 },
    { title: 'Waterproofing & False Ceiling', desc: 'Bathroom polymer waterproofing membranes & gypsum framing', pct: 16 },
    { title: 'Flooring and Tiling', desc: 'Vitrified tile/stone laying, skirting & epoxy joint grouting', pct: 16 },
    { title: 'Carpentry & Modular Fitout', desc: 'Wardrobes, modular kitchen shutters & hardware alignment', pct: 10 },
    { title: 'Painting and Finishing', desc: 'Putty skimming, sanding, primer & 2-coat luxury emulsion', pct: 7 },
    { title: 'Final Inspection & Handover', desc: 'Snag-list rectification, deep cleaning & key handover', pct: 5 },
  ];

  const kitchenBathroomStages = [
    { title: 'Site Preparation & Dismantling', desc: 'Shutting off wet risers, stripping old tiles & debris disposal', pct: 15 },
    { title: 'Concealed Plumbing & Electrical', desc: 'Diverter bodies, appliance 16A points & drain slope alignment', pct: 20 },
    { title: 'Waterproofing Membrane & Flood Test', desc: '2-coat chemical waterproofing & 24-hour standing water pond test', pct: 20 },
    { title: 'Tiling, Countertop & Modular Fitout', desc: 'Anti-skid/glazed tiles, granite/quartz platform & carcase assembly', pct: 25 },
    { title: 'Fixtures, Sealants & Handover', desc: 'Sanitaryware/sink mounting, pressure check & final cleanup', pct: 20 },
  ];

  const singleTradeStages = [
    { title: 'Site Inspection & Surface Prep', desc: 'Measurement verification, substrate cleaning & protection masking', pct: 20 },
    { title: 'Primary Material Procurement', desc: 'Delivery verification of branded materials & batch checks on site', pct: 25 },
    { title: 'Core Execution Stage', desc: 'Skilled trade installation as per agreed technical specifications', pct: 35 },
    { title: 'Finishing, Testing & Touch-ups', desc: 'Quality check, pressure/voltage/alignment check & snag fixes', pct: 12 },
    { title: 'Final Inspection & Handover', desc: 'Client walkthrough sign-off & site clearance', pct: 8 },
  ];

  let selectedStages = renovationStages;
  if (category === 'New Home Construction' || category === 'Floor Extension' || category === 'Structural Modification') {
    selectedStages = newConstructionStages;
  } else if (category === 'Kitchen Renovation' || category === 'Bathroom Renovation') {
    selectedStages = kitchenBathroomStages;
  } else if (category === 'Plumbing Work' || category === 'Plumbing' || category === 'Electrical Work' || category === 'Painting' || category === 'Flooring') {
    selectedStages = singleTradeStages;
  }

  let cumulativePct = 0;
  return selectedStages.map((st, idx) => {
    cumulativePct += st.pct;
    const milestoneDate = new Date(startDate);
    milestoneDate.setDate(milestoneDate.getDate() + Math.round((totalCalendarDays * cumulativePct) / 100));

    return {
      id: `ms-cat-${idx + 1}`,
      title: st.title,
      description: st.desc,
      percentage: st.pct,
      status: idx === 0 ? 'In Progress' : 'Upcoming',
      targetDate: formatIndianDateDDMMYYYY(milestoneDate),
      payoutAmount: Math.round((totalBudgetINR * st.pct) / 100),
      isPaid: false,
    };
  });
}

/**
 * Updates project schedule forecast when actual delays or site progress occur
 */
export function recalculateScheduleWithDelays(
  baseSchedule: ProjectScheduleForecast,
  recordedDelays: { taskId: string; delayDays: number }[]
): {
  revisedCalendarDays: number;
  revisedMonthsEstimate: number;
  criticalDelayDaysAdded: number;
  impactSummary: string;
} {
  let criticalDelay = 0;

  for (const delay of recordedDelays) {
    const task = baseSchedule.tasks.find((t) => t.id === delay.taskId);
    if (task && task.isCriticalPath) {
      criticalDelay += delay.delayDays;
    }
  }

  const revisedCalendarDays = baseSchedule.totalCalendarDays + criticalDelay;
  const revisedMonthsEstimate = Number((revisedCalendarDays / 30).toFixed(1));

  return {
    revisedCalendarDays,
    revisedMonthsEstimate,
    criticalDelayDaysAdded: criticalDelay,
    impactSummary: criticalDelay > 0
      ? `Critical path delayed by ${criticalDelay} calendar days. Revised target: ~${revisedMonthsEstimate} months.`
      : `Delays occurred on non-critical tasks with available float; overall completion target unaffected.`,
  };
}
