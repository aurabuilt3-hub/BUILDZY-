import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Layers,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Cpu,
  Calculator,
  Plus,
  Trash2,
  Check,
  X,
  HelpCircle,
  Calendar,
  Clock,
  Building2,
  AlertCircle,
  Save,
  FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactINR } from '../lib/pricing/formatINR';
import { CITIES, CONSTRUCTION_TIERS, calculateConstructionEstimate } from '../lib/pricing/pricingEngine';
import {
  calculateMaterialQuantities,
  calculateFlooringQuantity,
  calculatePaintingQuantity,
  calculateBrickworkQuantity,
  calculateConcreteQuantity,
  calculateStructuralSteelQuantity,
} from '../lib/pricing/quantityCalculator';
import { calculateCriticalPathSchedule, generateCategoryMilestones } from '../lib/pricing/schedulingEngine';
import { aiEstimationService } from '../lib/pricing/aiEstimationService';
import { estimationService } from '../services/estimationService';
import {
  PROJECT_CATEGORIES,
  ADDITIONAL_WORK_ITEMS,
  VIZAG_LOCALITIES,
  CITY_DEFAULT_DETAILS,
} from '../data/mockData';

interface FloorPresetConfig {
  label: string;
  floors: { floorName: string; defaultSqFt: number }[];
  hasBasement: boolean;
}

const FLOOR_PRESETS: FloorPresetConfig[] = [
  { label: 'Ground Floor', hasBasement: false, floors: [{ floorName: 'Ground Floor', defaultSqFt: 1200 }] },
  {
    label: 'Ground + 1 Floor',
    hasBasement: false,
    floors: [
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
      { floorName: 'First Floor', defaultSqFt: 1100 },
    ],
  },
  {
    label: 'Ground + 2 Floors',
    hasBasement: false,
    floors: [
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
      { floorName: 'First Floor', defaultSqFt: 1000 },
      { floorName: 'Second Floor', defaultSqFt: 800 },
    ],
  },
  {
    label: 'Ground + 3 Floors',
    hasBasement: false,
    floors: [
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
      { floorName: 'First Floor', defaultSqFt: 1100 },
      { floorName: 'Second Floor', defaultSqFt: 1100 },
      { floorName: 'Third Floor', defaultSqFt: 900 },
    ],
  },
  {
    label: 'Ground + 4 Floors',
    hasBasement: false,
    floors: [
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
      { floorName: 'First Floor', defaultSqFt: 1200 },
      { floorName: 'Second Floor', defaultSqFt: 1200 },
      { floorName: 'Third Floor', defaultSqFt: 1000 },
      { floorName: 'Fourth Floor', defaultSqFt: 800 },
    ],
  },
  {
    label: 'Basement + Ground Floor',
    hasBasement: true,
    floors: [
      { floorName: 'Basement Floor', defaultSqFt: 1000 },
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
    ],
  },
  {
    label: 'Basement + Ground + 1 Floor',
    hasBasement: true,
    floors: [
      { floorName: 'Basement Floor', defaultSqFt: 1000 },
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
      { floorName: 'First Floor', defaultSqFt: 1100 },
    ],
  },
  {
    label: 'Custom Configuration',
    hasBasement: false,
    floors: [
      { floorName: 'Ground Floor', defaultSqFt: 1200 },
      { floorName: 'First Floor', defaultSqFt: 1000 },
    ],
  },
];

export const PlanProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addProject, selectedTier, setSelectedTier, draftPlan, setDraftPlan, showToast } = useApp();

  const urlType = searchParams.get('type');
  const urlArea = searchParams.get('area');
  const urlCity = searchParams.get('city');
  const urlTier = searchParams.get('tier');
  const urlStep = searchParams.get('step');

  const [step, setStep] = useState<number>(() => {
    const parsed = urlStep ? parseInt(urlStep, 10) : 1;
    return parsed >= 1 && parsed <= 4 ? parsed : 1;
  });

  // Step 1: Project Classification, Custom Description & Work Items
  const [projectCategory, setProjectCategory] = useState<string>(
    urlType || draftPlan?.category || 'New Home Construction'
  );
  const [projectTitle, setProjectTitle] = useState<string>(
    draftPlan?.title || 'Grand Horizon 3BHK Residence'
  );
  const [customDescription, setCustomDescription] = useState<string>(
    draftPlan?.customDescription || ''
  );
  const [selectedWorkItems, setSelectedWorkItems] = useState<string[]>(
    draftPlan?.selectedWorkItems || ['Waterproofing & Terrace Heat-Proofing']
  );
  const [aiAnalyzing, setAiAnalyzing] = useState<boolean>(false);
  const [targetedQuestions, setTargetedQuestions] = useState<string[]>([]);

  // Step 2: Indian City (incl. Visakhapatnam), Locality, PIN Code & Address
  const [selectedCityId, setSelectedCityId] = useState<string>(
    urlCity || draftPlan?.cityId || 'visakhapatnam'
  );
  const [locality, setLocality] = useState<string>(
    draftPlan?.locality || 'MVP Colony'
  );
  const [pinCode, setPinCode] = useState<string>(
    draftPlan?.pinCode || '530017'
  );
  const [location, setLocation] = useState<string>(
    draftPlan?.location || 'Plot 14, Sector 3, MVP Colony, Visakhapatnam, Andhra Pradesh'
  );

  // Step 3: Flexible Floor Configuration & Individual Per-Floor Area
  const [floorConfigLabel, setFloorConfigLabel] = useState<string>(
    draftPlan?.floorConfigLabel || 'Ground + 1 Floor'
  );
  const [floorAreas, setFloorAreas] = useState<{ floorName: string; areaSqFt: number }[]>(() => {
    if (draftPlan?.floorAreas && draftPlan.floorAreas.length > 0) {
      return draftPlan.floorAreas;
    }
    if (urlArea) {
      return [{ floorName: 'Ground Floor', areaSqFt: Math.max(100, parseInt(urlArea, 10) || 1200) }];
    }
    return [
      { floorName: 'Ground Floor', areaSqFt: 1200 },
      { floorName: 'First Floor', areaSqFt: 1000 },
    ];
  });
  const [hasBasement, setHasBasement] = useState<boolean>(draftPlan?.hasBasement || false);
  const [complexity, setComplexity] = useState<'Standard' | 'Moderate' | 'High'>(
    draftPlan?.complexity || 'Standard'
  );

  // Calculators Drawer State
  const [calculatorOpen, setCalculatorOpen] = useState<boolean>(false);
  const [activeCalcType, setActiveCalcType] = useState<'flooring' | 'painting' | 'bricks' | 'concrete' | 'steel'>('flooring');
  const [calcFloorArea, setCalcFloorArea] = useState<number>(1000);
  const [calcPaintArea, setCalcPaintArea] = useState<number>(1200);
  const [calcWallLength, setCalcWallLength] = useState<number>(30);
  const [calcWallHeight, setCalcWallHeight] = useState<number>(10);
  const [calcWallThickness, setCalcWallThickness] = useState<4.5 | 9>(9);
  const [calcConcreteVolume, setCalcConcreteVolume] = useState<number>(10);
  const [calcSteelArea, setCalcSteelArea] = useState<number>(2200);

  // Editable Scope Items & Material Preferences
  const [materialPreferences, setMaterialPreferences] = useState<string>(
    draftPlan?.materialPreferences || 'UltraTech 53 Grade / WeatherPro Cement, Tata Tiscon or Vizag Steel Fe-550D TMT, Kajaria Vitrified Tiles, Finolex FR Wires, Ashirvad CPVC'
  );
  const [editableScopeItems, setEditableScopeItems] = useState<string[]>(
    draftPlan?.editableScopeItems || [
      'Soil bearing capacity check & site demarcation per Indian Standard guidelines',
      'Anti-termite barrier treatment prior to plinth beam casting',
      'RCC substructure & frame using Fe-550D grade corrosion-resistant TMT steel',
      'External AAC block / kiln brick masonry with double-coat sand-faced plaster',
      'Concealed Finolex / Polycab flame-retardant electrical conduits & MCB box',
      'Ashirvad CPVC water supply & Supreme SWR drainage with pressure testing',
      '2-coat polymer waterproofing for bathrooms, utility balconies & terrace roof',
      '800x800mm / 600x1200mm vitrified flooring with epoxy tile joint grouting',
    ]
  );
  const [newScopeText, setNewScopeText] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<{ title?: string; location?: string }>({});

  useEffect(() => {
    if (urlTier) {
      if (urlTier === 'Basic') setSelectedTier('Budget-friendly');
      else if (urlTier === 'Standard') setSelectedTier('Balanced');
      else if (urlTier === 'Premium') setSelectedTier('Premium');
      else if (urlTier === 'Luxury') setSelectedTier('Luxury');
    }
  }, [urlTier, setSelectedTier]);

  useEffect(() => {
    if (urlStep) {
      const parsed = parseInt(urlStep, 10);
      if (parsed >= 1 && parsed <= 4) setStep(parsed);
    }
  }, [urlStep]);

  // Automatic sum of all floor areas
  const builtUpArea = useMemo(() => {
    return floorAreas.reduce((sum, f) => sum + Math.max(0, Number(f.areaSqFt) || 0), 0);
  }, [floorAreas]);

  const floorCount = floorAreas.length;

  // Map UI tier cleanly to canonical pricingEngine tier
  const mappedTier =
    selectedTier === 'Budget-friendly'
      ? 'Basic'
      : selectedTier === 'Balanced'
      ? 'Standard'
      : selectedTier === 'Luxury'
      ? 'Luxury'
      : 'Premium';

  // Dynamic Cost & Material Engines
  const estimateData = useMemo(() => {
    return calculateConstructionEstimate(Math.max(100, builtUpArea), mappedTier, selectedCityId, {
      category: projectCategory,
      floorCount,
      floorAreas,
      hasBasement,
      additionalWorkItems: selectedWorkItems,
      complexity,
    });
  }, [builtUpArea, mappedTier, selectedCityId, projectCategory, floorCount, floorAreas, hasBasement, selectedWorkItems, complexity]);

  const materialQuantities = useMemo(() => {
    return calculateMaterialQuantities({ builtUpAreaSqFt: Math.max(100, builtUpArea) }, selectedCityId);
  }, [builtUpArea, selectedCityId]);

  // Dynamic Project Duration Formula
  const scheduleForecast = useMemo(() => {
    return calculateCriticalPathSchedule(Math.max(100, builtUpArea), {
      category: projectCategory,
      floorCount,
      hasBasement,
      complexity,
      tier: selectedTier === 'Luxury' ? 'Premium' : selectedTier,
      additionalWorkCount: selectedWorkItems.length,
    });
  }, [builtUpArea, projectCategory, floorCount, hasBasement, complexity, selectedTier, selectedWorkItems.length]);

  const estimatedBudget = estimateData.totalEstimatedCostINR;
  const budgetRangeMin = estimateData.rangeMinINR;
  const budgetRangeMax = estimateData.rangeMaxINR;

  // Build snapshot object so state never gets lost across pages
  const buildDraftSnapshot = (confirmed = false) => ({
    title: projectTitle.trim() || 'Untitled Home Project',
    category: projectCategory,
    type: `${projectCategory} (${builtUpArea.toLocaleString('en-IN')} sq. ft)`,
    builtUpArea: Math.max(100, builtUpArea),
    floorCount,
    floorConfigLabel,
    floorAreas,
    hasBasement,
    complexity,
    cityId: selectedCityId,
    cityName: estimateData.city.name,
    state: estimateData.city.state,
    locality,
    pinCode,
    location,
    customDescription,
    selectedWorkItems,
    editableScopeItems,
    materialPreferences,
    timelineMonths: Math.max(1, scheduleForecast.totalMonthsEstimate),
    estimatedDurationDays: scheduleForecast.totalCalendarDays,
    estimatedStartDate: scheduleForecast.estimatedStartDate,
    targetCompletionDate: scheduleForecast.targetCompletionDate,
    tier: selectedTier,
    estimatedBudget,
    budgetRangeMin,
    budgetRangeMax,
    isConfirmed: confirmed,
  });

  // Sync changes smoothly into draftPlan
  useEffect(() => {
    setDraftPlan(buildDraftSnapshot(draftPlan?.isConfirmed || false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    projectTitle,
    projectCategory,
    builtUpArea,
    floorConfigLabel,
    floorAreas,
    hasBasement,
    complexity,
    selectedCityId,
    locality,
    pinCode,
    location,
    customDescription,
    selectedWorkItems,
    editableScopeItems,
    materialPreferences,
    selectedTier,
    estimatedBudget,
  ]);

  const handleCityChange = (newCityId: string) => {
    setSelectedCityId(newCityId);
    const cityObj = CITIES.find((c) => c.id === newCityId);
    const preset = CITY_DEFAULT_DETAILS[newCityId];
    if (preset) {
      setLocality(preset.locality);
      setPinCode(preset.pinCode);
      setLocation(preset.address);
    } else if (cityObj) {
      setLocality('Central Area');
      setPinCode('');
      setLocation(`${cityObj.name}, ${cityObj.state}`);
    }
  };

  const handleVizagLocalitySelect = (locName: string, locPin: string) => {
    setLocality(locName);
    setPinCode(locPin);
    setLocation(`${locName}, Visakhapatnam, Andhra Pradesh - ${locPin}`);
  };

  const handleFloorPresetChange = (presetLabel: string) => {
    setFloorConfigLabel(presetLabel);
    const preset = FLOOR_PRESETS.find((p) => p.label === presetLabel);
    if (preset) {
      setHasBasement(preset.hasBasement);
      if (preset.label !== 'Custom Configuration') {
        setFloorAreas(preset.floors.map((f) => ({ floorName: f.floorName, areaSqFt: f.defaultSqFt })));
      }
    }
  };

  const handleFloorAreaChange = (index: number, newArea: number) => {
    setFloorAreas((prev) =>
      prev.map((f, idx) => (idx === index ? { ...f, areaSqFt: Math.max(0, newArea) } : f))
    );
  };

  const handleFloorNameChange = (index: number, newName: string) => {
    setFloorAreas((prev) =>
      prev.map((f, idx) => (idx === index ? { ...f, floorName: newName } : f))
    );
  };

  const handleAddCustomFloor = () => {
    const nextIdx = floorAreas.length;
    setFloorConfigLabel('Custom Configuration');
    setFloorAreas((prev) => [...prev, { floorName: `Floor ${nextIdx}`, areaSqFt: 900 }]);
  };

  const handleRemoveCustomFloor = (index: number) => {
    if (floorAreas.length <= 1) return;
    setFloorConfigLabel('Custom Configuration');
    setFloorAreas((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleWorkItem = (item: string) => {
    setSelectedWorkItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleAnalyzeWithAI = async () => {
    const promptText = customDescription.trim();
    if (!promptText) return;
    setAiAnalyzing(true);
    try {
      const res = await aiEstimationService.interpretRequirementAsync({
        userPrompt: promptText,
        projectCity: selectedCityId,
        estimatedAreaSqFt: builtUpArea,
        qualityTier: mappedTier as any,
      });

      if (res.recommendedAreaSqFt && res.recommendedAreaSqFt > 100) {
        // Proportionally adjust or update ground floor if area explicitly extracted
        const perFloor = Math.round(res.recommendedAreaSqFt / floorAreas.length);
        setFloorAreas((prev) => prev.map((f) => ({ ...f, areaSqFt: perFloor })));
      }
      if (res.detectedCategory) {
        const matched = PROJECT_CATEGORIES.find((c) =>
          res.detectedCategory.toLowerCase().includes(c.id.toLowerCase())
        );
        if (matched) setProjectCategory(matched.id);
      }
      if (res.recommendedTier) {
        if (res.recommendedTier === 'Basic') setSelectedTier('Budget-friendly');
        else if (res.recommendedTier === 'Standard') setSelectedTier('Balanced');
        else if (res.recommendedTier === 'Premium' || res.recommendedTier === 'Luxury') setSelectedTier('Premium');
      }
      if (res.targetedQuestions && res.targetedQuestions.length > 0) {
        setTargetedQuestions(res.targetedQuestions.map((q) => q.question));
      }
      if (res.inclusions && res.inclusions.length > 0) {
        setEditableScopeItems(res.inclusions);
      }
      showToast('AI analyzed your custom requirements and updated scope suggestions.', 'success');
    } catch {
      showToast('Offline heuristic applied to structure your project scope.', 'info');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleStep1Next = () => {
    if (!projectTitle.trim()) {
      setValidationErrors((prev) => ({ ...prev, title: 'Please enter a working project name' }));
      return;
    }
    setValidationErrors((prev) => ({ ...prev, title: undefined }));
    setStep(2);
  };

  const handleStep2Next = () => {
    if (!location.trim()) {
      setValidationErrors((prev) => ({ ...prev, location: 'Please enter your complete site / plot address' }));
      return;
    }
    setValidationErrors((prev) => ({ ...prev, location: undefined }));
    setStep(3);
  };

  const handleSaveAndOpenSummary = async () => {
    setIsGenerating(true);
    const completeResult = aiEstimationService.generateCompleteEstimate({
      userPrompt: customDescription.trim() || `${projectCategory} in ${location}`,
      projectCity: selectedCityId,
      estimatedAreaSqFt: Math.max(100, builtUpArea),
      qualityTier: mappedTier as any,
    });

    await estimationService.saveEstimateVersion(completeResult, 'demo-customer-id');
    setDraftPlan(buildDraftSnapshot(false));
    setIsGenerating(false);
    navigate('/project-summary');
  };

  const handleQuickCreateProject = () => {
    const startDate = new Date();
    const milestones = generateCategoryMilestones(
      projectCategory,
      estimatedBudget,
      scheduleForecast.totalCalendarDays,
      startDate
    );

    const newProj = addProject({
      title: projectTitle,
      type: `${projectCategory} (${builtUpArea.toLocaleString('en-IN')} sq. ft)`,
      category: projectCategory,
      location,
      cityId: selectedCityId,
      locality,
      pinCode,
      customDescription,
      selectedWorkItems,
      floorConfigLabel,
      floorAreas,
      builtUpAreaSqFt: builtUpArea,
      startDate: scheduleForecast.estimatedStartDate,
      estimatedCompletion: `${scheduleForecast.targetCompletionDate} (Indicative)`,
      estimatedDurationDays: scheduleForecast.totalCalendarDays,
      currentStage: milestones[0]?.title || 'Initial Stage',
      progressPercentage: 8,
      budgetEstimated: estimatedBudget,
      agreedQuotation: estimatedBudget,
      amountSpent: 0,
      tier: selectedTier,
      status: 'In Progress',
      contractor: {
        name:
          selectedCityId === 'visakhapatnam' || selectedCityId === 'vijayawada'
            ? 'Coastal Andhra Builders & Infra'
            : selectedTier === 'Premium'
            ? 'Apex Heritage Builders'
            : 'Vanguard Structural & Works',
        company:
          selectedCityId === 'visakhapatnam' || selectedCityId === 'vijayawada'
            ? 'Coastal Andhra Infra Pvt. Ltd.'
            : 'Vanguard Civil Solutions India',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        phone: selectedCityId === 'visakhapatnam' ? '+91 89127 54321' : '+91 98201 44521',
        rating: 4.85,
      },
      assignedWorkersCount: builtUpArea > 2000 ? 12 : 7,
      milestones,
      tasks: [
        { id: 'tg-1', title: `Site measurement & ${locality} access inspection`, status: 'Completed', assignedTo: 'Site Engineer', dueDate: scheduleForecast.estimatedStartDate, category: 'Site Prep' },
        { id: 'tg-2', title: `Review ${projectCategory} technical drawings & BOQ`, status: 'In Progress', assignedTo: 'Project Lead', dueDate: 'Within 3 days', category: 'Planning' },
        { id: 'tg-3', title: 'Confirm initial material delivery slot', status: 'Pending', assignedTo: 'Procurement', dueDate: 'Next Week', category: 'Materials' },
      ],
      materials: [
        { id: 'mg-1', name: 'Cement Allocation (50kg bags)', quantity: `${materialQuantities.cementBags} Bags`, estimatedCost: Math.round(materialQuantities.cementBags * 385), status: 'Requisitioned', supplier: `${estimateData.city.name} Supply Hub` },
        { id: 'mg-2', name: 'TMT Reinforcement Steel', quantity: `${(materialQuantities.steelKg / 1000).toFixed(1)} Metric Tons`, estimatedCost: Math.round(materialQuantities.steelKg * 70), status: 'Requisitioned', supplier: 'Regional Steel Depot' },
      ],
      photos: [
        {
          id: 'pg-1',
          title: 'Initial site inspection benchmark',
          date: scheduleForecast.estimatedStartDate,
          imageUrl: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80',
          milestoneTitle: milestones[0]?.title || 'Site Preparation',
        },
      ],
      delayNotifications: [],
    });

    navigate(`/projects/${newProj.id}`);
  };

  return (
    <div className="py-8 sm:py-10 bg-[#F5F9FF] min-h-screen">
      <div className="site-container max-w-5xl">
        {/* Header Breadcrumbs */}
        <div className="mb-6 sm:mb-8">
          <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            India-First Project Planning Engine
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-navy-900 tracking-tight mt-2">
            Plan Your Home Project
          </h1>
          <p className="text-slate-500 text-xs sm:text-base mt-1">
            Configure project category, Visakhapatnam / Indian site location, custom floor areas, and dynamic budget &amp; duration before viewing contractors.
          </p>
        </div>

        {/* Multi-Step Stepper Bar */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-[#E3EAF4] shadow-soft mb-6 flex items-center justify-between gap-2 overflow-x-auto">
          {[
            { num: 1, label: 'Category & Scope' },
            { num: 2, label: 'Location & Site' },
            { num: 3, label: 'Floors & Area' },
            { num: 4, label: 'Quality & Schedule' },
          ].map((item, idx) => (
            <button
              key={item.num}
              type="button"
              onClick={() => setStep(item.num)}
              className="flex items-center gap-2 flex-1 justify-center sm:justify-start focus:outline-none min-w-fit"
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs transition-colors shrink-0 ${
                  step === item.num
                    ? 'bg-brand-500 text-white shadow-soft'
                    : step > item.num
                    ? 'bg-brand-100 text-brand-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {step > item.num ? <CheckCircle2 className="w-4 h-4" /> : item.num}
              </div>
              <span className={`text-xs font-bold whitespace-nowrap hidden sm:inline ${step === item.num ? 'text-navy-900' : 'text-slate-400'}`}>
                {item.label}
              </span>
              {idx < 3 && <div className="hidden sm:block flex-1 h-0.5 bg-slate-100 mx-2" />}
            </button>
          ))}
        </div>

        {/* Persistent Live Estimate & Dynamic Duration Summary Bar */}
        <div className="bg-navy-900 text-white rounded-2xl p-4 sm:p-5 mb-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-navy-800">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 flex-1 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">Selected City</span>
              <span className="font-bold text-white block truncate">{estimateData.city.name}, {estimateData.city.state}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">Total Built-Up Area</span>
              <span className="font-bold text-brand-300 block">{builtUpArea.toLocaleString('en-IN')} sq. ft ({floorCount} fl)</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">Est. Duration (Indicative)</span>
              <span className="font-bold text-emerald-300 block">{scheduleForecast.totalMonthsEstimate} Months ({scheduleForecast.totalCalendarDays} days)</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">Est. Budget Range</span>
              <span className="font-extrabold text-white block">{formatCompactINR(budgetRangeMin)} – {formatCompactINR(budgetRangeMax)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/project-summary')}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-brand-300" />
            <span>View Summary</span>
          </button>
        </div>

        {/* STEP 1: Project Classification & Custom Requirements Description */}
        {step === 1 && (
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#E3EAF4] shadow-soft animate-fade-in space-y-6">
            <div>
              <h2 className="text-xl font-bold text-navy-900">Step 1: Project Classification &amp; Requirements</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your Indian residential work category, describe specific needs in your own words, and select optional add-on work items.
              </p>
            </div>

            {/* Project Working Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Project Name / Title
              </label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => {
                  setProjectTitle(e.target.value);
                  if (validationErrors.title) setValidationErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="e.g. Sri Sai Krupa Duplex Villa — MVP Colony, Vizag"
                className={`w-full bg-[#F8FBFF] border ${validationErrors.title ? 'border-rose-400' : 'border-[#E3EAF4]'} rounded-xl px-4 py-3 text-sm font-medium text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-500/30`}
              />
              {validationErrors.title && (
                <p className="text-xs text-rose-500 font-semibold mt-1">{validationErrors.title}</p>
              )}
            </div>

            {/* 12 Selectable Project Categories */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Select Project Category (12 Indian Home Work Categories)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {PROJECT_CATEGORIES.map((cat) => {
                  const selected = projectCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setProjectCategory(cat.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        selected
                          ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-100 shadow-xs'
                          : 'border-slate-200 hover:border-brand-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <h4 className="font-bold text-xs sm:text-sm text-navy-900">{cat.label}</h4>
                        {selected && <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500">{cat.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Required Large Textarea: "Describe Your Project Requirements" */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#F8FBFF] via-brand-50/40 to-white border border-brand-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label htmlFor="custom-req-textarea" className="text-sm font-extrabold text-navy-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-600" />
                  <span>Describe Your Project Requirements</span>
                </label>
                <button
                  type="button"
                  onClick={handleAnalyzeWithAI}
                  disabled={aiAnalyzing || !customDescription.trim()}
                  className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 self-start sm:self-auto"
                >
                  {aiAnalyzing ? (
                    <>
                      <Cpu className="w-3.5 h-3.5 animate-spin" />
                      <span>Interpreting...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-brand-200" />
                      <span>Extract Scope with AI (Optional)</span>
                    </>
                  )}
                </button>
              </div>

              <textarea
                id="custom-req-textarea"
                rows={4}
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="Describe exact details in your own words — e.g., Construct a G+1 2,400 sq. ft Vastu-compliant house in MVP Colony, Visakhapatnam with Vizag Steel Fe-550D rebar, Ramco cement, Kajaria vitrified tiles, 3 attached bathrooms, modular kitchen and terrace waterproofing."
                className="w-full p-4 bg-white border border-brand-200 rounded-xl text-xs sm:text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-500/30 leading-relaxed"
              />

              {targetedQuestions.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <span className="text-[11px] font-bold text-brand-900 block">AI Clarification Questions to Consider:</span>
                  {targetedQuestions.map((q, idx) => (
                    <div key={idx} className="p-2.5 bg-white rounded-xl border border-brand-100 flex items-start gap-2 text-xs text-slate-700">
                      <HelpCircle className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                      <span>{q}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Additional Selectable Work Items */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Select Additional Work Items &amp; Provisions (Included in Context)
              </label>
              <div className="flex flex-wrap gap-2">
                {ADDITIONAL_WORK_ITEMS.map((item) => {
                  const active = selectedWorkItems.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleWorkItem(item)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                        active
                          ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
                          : 'bg-[#F8FBFF] text-slate-700 border-[#E3EAF4] hover:border-brand-300'
                      }`}
                    >
                      {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDraftPlan(buildDraftSnapshot(false));
                  showToast('Project details saved to draft.', 'success');
                }}
                className="text-xs font-bold text-slate-600 hover:text-navy-900 px-4 py-2.5 rounded-xl border border-slate-200 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Progress</span>
              </button>

              <button
                type="button"
                onClick={handleStep1Next}
                className="bg-brand-500 hover:bg-brand-600 text-white font-bold px-6 py-3 rounded-2xl shadow-soft transition-all flex items-center gap-2 text-sm"
              >
                <span>Next: Location &amp; Visakhapatnam / City Site</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Indian Location Selection (Visakhapatnam & 31 Cities) */}
        {step === 2 && (
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#E3EAF4] shadow-soft animate-fade-in space-y-6">
            <div>
              <h2 className="text-xl font-bold text-navy-900">Step 2: Project Location &amp; Site Address</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose your city (featuring Visakhapatnam, Andhra Pradesh and 30 more Indian cities), select locality, PIN code and full plot address.
              </p>
            </div>

            {/* Quick Select Popular Indian Cities */}
            <div>
              <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Quick Select Key Regions
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'visakhapatnam', label: 'Visakhapatnam (Vizag), AP' },
                  { id: 'vijayawada', label: 'Vijayawada, AP' },
                  { id: 'hyderabad', label: 'Hyderabad, TS' },
                  { id: 'bengaluru', label: 'Bengaluru, KA' },
                  { id: 'mumbai', label: 'Mumbai MMR, MH' },
                  { id: 'chennai', label: 'Chennai, TN' },
                  { id: 'delhi-ncr', label: 'Delhi NCR' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCityChange(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      selectedCityId === c.id
                        ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
                        : 'bg-[#F8FBFF] text-slate-700 border-[#E3EAF4] hover:border-brand-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">City / District</label>
                <select
                  value={selectedCityId}
                  onChange={(e) => handleCityChange(e.target.value)}
                  className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3.5 py-2.5 text-sm font-medium text-navy-900"
                >
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.state}) — {c.regionTier}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Associated State</label>
                <input
                  type="text"
                  readOnly
                  value={estimateData.city.state}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-navy-900 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">PIN Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 530017"
                  className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3.5 py-2.5 text-sm font-medium text-navy-900"
                />
              </div>
            </div>

            {/* Visakhapatnam Locality Selector when Vizag selected */}
            {selectedCityId === 'visakhapatnam' && (
              <div className="p-4 rounded-2xl bg-brand-50/70 border border-brand-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-brand-900 block">
                      Visakhapatnam (Vizag) Locality Benchmarks — Andhra Pradesh
                    </span>
                    <span className="text-[11px] text-slate-600">
                      Regional cost benchmark factor: <strong>{estimateData.city.overallMultiplier.toFixed(2)}x</strong> (Illustrative demo reference for Coastal AP)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold bg-white text-brand-700 px-2.5 py-1 rounded-full border border-brand-200 self-start">
                    Tier 2 Metro Benchmark
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Select Vizag Locality (auto-updates PIN &amp; address):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {VIZAG_LOCALITIES.map((loc) => (
                      <button
                        key={loc.name}
                        type="button"
                        onClick={() => handleVizagLocalitySelect(loc.name, loc.pinCode)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                          locality === loc.name
                            ? 'bg-brand-500 text-white border-brand-500'
                            : 'bg-white text-slate-700 border-brand-100 hover:border-brand-300'
                        }`}
                      >
                        {loc.name} ({loc.pinCode})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Locality / Colony / Sector</label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. MVP Colony / Madhurawada"
                  className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3.5 py-2.5 text-sm font-medium text-navy-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Complete Plot / Site Address</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      if (validationErrors.location) setValidationErrors((prev) => ({ ...prev, location: undefined }));
                    }}
                    placeholder="Plot / Door No., Street, Locality, City, State - PIN"
                    className={`w-full pl-10 pr-3.5 py-2.5 bg-[#F8FBFF] border ${validationErrors.location ? 'border-rose-400' : 'border-[#E3EAF4]'} rounded-xl text-sm font-medium text-navy-900`}
                  />
                </div>
                {validationErrors.location && (
                  <p className="text-xs text-rose-500 font-semibold mt-1">{validationErrors.location}</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-slate-600 hover:text-navy-900 font-bold px-4 py-2 text-sm flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                onClick={handleStep2Next}
                className="bg-brand-500 hover:bg-brand-600 text-white font-bold px-6 py-3 rounded-2xl shadow-soft transition-all flex items-center gap-2 text-sm"
              >
                <span>Next: Floor Selection &amp; Built-up Area</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Flexible Floor Configuration & Individual Floor Areas */}
        {step === 3 && (
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#E3EAF4] shadow-soft animate-fade-in space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-navy-900">Step 3: Floor Configuration &amp; Individual Floor Areas</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose any Indian residential configuration and enter distinct sq. ft. areas per floor. Total built-up area updates automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCalculatorOpen(!calculatorOpen)}
                className="px-3.5 py-2 bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-700 font-bold text-xs rounded-xl flex items-center gap-1.5 self-start sm:self-auto shrink-0"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>{calculatorOpen ? 'Hide Calculators' : 'Material Calculators'}</span>
              </button>
            </div>

            {/* Floor Configuration Presets */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Select Floor Configuration
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {FLOOR_PRESETS.map((preset) => {
                  const active = floorConfigLabel === preset.label;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleFloorPresetChange(preset.label)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-100 shadow-xs'
                          : 'border-slate-200 hover:border-brand-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-xs text-navy-900">{preset.label}</span>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                      </div>
                      <span className="text-[10px] text-slate-500 block mt-0.5">
                        {preset.label === 'Custom Configuration'
                          ? 'Add/remove any floors manually'
                          : `${preset.floors.length} level(s)${preset.hasBasement ? ' incl. Basement' : ''}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Per-Floor Area Inputs */}
            <div className="p-5 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-navy-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-brand-600" />
                    <span>Per-Floor Built-Up Area Breakdown ({floorAreas.length} Floors)</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Each floor can have a different square-footage (e.g. Ground: 1,200 sq. ft., First Floor: 1,000 sq. ft., Second: 800 sq. ft.).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddCustomFloor}
                  className="px-3 py-1.5 bg-white hover:bg-brand-50 border border-brand-200 text-brand-600 font-bold text-xs rounded-xl flex items-center gap-1 self-start"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Floor Level</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {floorAreas.map((floor, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 flex-1">
                      <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={floor.floorName}
                        onChange={(e) => handleFloorNameChange(idx, e.target.value)}
                        className="font-bold text-xs sm:text-sm text-navy-900 bg-transparent border-b border-transparent focus:border-brand-400 focus:outline-none flex-1"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-semibold text-slate-500">Area:</label>
                      <input
                        type="number"
                        min={50}
                        max={20000}
                        value={floor.areaSqFt}
                        onChange={(e) => handleFloorAreaChange(idx, parseInt(e.target.value, 10) || 0)}
                        className="w-28 p-2 bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl text-sm font-extrabold text-navy-900 text-right"
                      />
                      <span className="text-xs font-semibold text-slate-500">sq. ft.</span>
                      {floorAreas.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomFloor(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Remove floor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Automatic Sum Total Card */}
              <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600">
                  Total Calculated Built-Up Area (Across {floorAreas.length} floor{floorAreas.length > 1 ? 's' : ''}):
                </span>
                <span className="text-xl font-black text-brand-600">
                  {builtUpArea.toLocaleString('en-IN')} sq. ft.
                </span>
              </div>
            </div>

            {/* Optional Work-Category Calculators Accordion */}
            {calculatorOpen && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-navy-900 flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-brand-600" />
                      <span>Work-Category Material Calculators</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">Preliminary indicative material estimates per trade</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCalculatorOpen(false)}
                    className="p-1 rounded-full text-slate-400 hover:bg-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {[
                    { id: 'flooring', label: 'Tiles & Flooring' },
                    { id: 'painting', label: 'Wall Painting' },
                    { id: 'bricks', label: 'Brickwork & Masonry' },
                    { id: 'concrete', label: 'Concrete Batching' },
                    { id: 'steel', label: 'Structural Steel' },
                  ].map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setActiveCalcType(ct.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                        activeCalcType === ct.id
                          ? 'bg-brand-500 text-white shadow-xs'
                          : 'bg-white text-slate-600 hover:text-navy-900 border border-slate-200'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>

                {activeCalcType === 'flooring' && (() => {
                  const res = calculateFlooringQuantity(calcFloorArea, 2, 2, 8, true);
                  return (
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="font-bold text-slate-700">Floor Area (sq. ft.):</label>
                        <input
                          type="number"
                          value={calcFloorArea}
                          onChange={(e) => setCalcFloorArea(Number(e.target.value))}
                          className="w-24 p-1.5 border border-slate-200 rounded-lg font-bold text-navy-900"
                        />
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Gross Sq. Ft</span>
                          <span className="font-extrabold text-navy-900">{res.totalFlooringSqFtWithWaste}</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Tile Pieces</span>
                          <span className="font-extrabold text-brand-600">{res.tilePieces} pcs</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Boxes (4/box)</span>
                          <span className="font-extrabold text-navy-900">{res.boxesCount}</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Bedding Cement</span>
                          <span className="font-extrabold text-navy-900">{res.beddingCementBags} bags</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {activeCalcType === 'painting' && (() => {
                  const res = calculatePaintingQuantity(calcPaintArea, 10, 2, true, true);
                  return (
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 text-xs">
                      <div className="flex items-center gap-2">
                        <label className="font-bold text-slate-700">Floor Area (sq. ft.):</label>
                        <input
                          type="number"
                          value={calcPaintArea}
                          onChange={(e) => setCalcPaintArea(Number(e.target.value))}
                          className="w-24 p-1.5 border border-slate-200 rounded-lg font-bold text-navy-900"
                        />
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Paint Surface</span>
                          <span className="font-extrabold text-navy-900">{res.effectiveWallCeilingSqFt} sq.ft</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Emulsion</span>
                          <span className="font-extrabold text-brand-600">{res.emulsionLiters} L</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Primer</span>
                          <span className="font-extrabold text-navy-900">{res.primerLiters} L</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg">
                          <span className="text-[10px] text-slate-400 block">Wall Putty</span>
                          <span className="font-extrabold text-navy-900">{res.puttyKg} kg</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {activeCalcType === 'bricks' && (() => {
                  const res = calculateBrickworkQuantity(calcWallLength, calcWallHeight, calcWallThickness, 'red_clay', 0);
                  return (
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <input type="number" value={calcWallLength} onChange={(e) => setCalcWallLength(Number(e.target.value))} className="p-1.5 border rounded-lg font-bold" placeholder="Length ft" />
                        <input type="number" value={calcWallHeight} onChange={(e) => setCalcWallHeight(Number(e.target.value))} className="p-1.5 border rounded-lg font-bold" placeholder="Height ft" />
                        <select value={calcWallThickness} onChange={(e) => setCalcWallThickness(Number(e.target.value) as any)} className="p-1.5 border rounded-lg font-bold">
                          <option value={9}>9" Main</option>
                          <option value={4.5}>4.5" Partition</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 bg-slate-50 rounded-lg"><span className="text-[10px] text-slate-400 block">Bricks</span><span className="font-extrabold text-brand-600">{res.brickCount}</span></div>
                        <div className="p-2 bg-slate-50 rounded-lg"><span className="text-[10px] text-slate-400 block">Cement</span><span className="font-extrabold">{res.mortarCementBags} bags</span></div>
                        <div className="p-2 bg-slate-50 rounded-lg"><span className="text-[10px] text-slate-400 block">M-Sand</span><span className="font-extrabold">{res.mortarSandCft} CFT</span></div>
                      </div>
                    </div>
                  );
                })()}

                {activeCalcType === 'concrete' && (() => {
                  const res = calculateConcreteQuantity(calcConcreteVolume, 'cum', 'M20');
                  return (
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 text-xs">
                      <div className="flex items-center gap-2">
                        <label className="font-bold">Volume (cu. m):</label>
                        <input type="number" value={calcConcreteVolume} onChange={(e) => setCalcConcreteVolume(Number(e.target.value))} className="w-24 p-1.5 border rounded-lg font-bold" />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 bg-slate-50 rounded-lg"><span className="text-[10px] text-slate-400 block">Cement</span><span className="font-extrabold text-brand-600">{res.cementBags} bags</span></div>
                        <div className="p-2 bg-slate-50 rounded-lg"><span className="text-[10px] text-slate-400 block">M-Sand</span><span className="font-extrabold">{res.sandCft} CFT</span></div>
                        <div className="p-2 bg-slate-50 rounded-lg"><span className="text-[10px] text-slate-400 block">20mm Agg.</span><span className="font-extrabold">{res.aggregateCft} CFT</span></div>
                      </div>
                    </div>
                  );
                })()}

                {activeCalcType === 'steel' && (() => {
                  const res = calculateStructuralSteelQuantity(calcSteelArea, 'residential_g1');
                  return (
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <label className="font-bold">Built-up (sq. ft.):</label>
                        <input type="number" value={calcSteelArea} onChange={(e) => setCalcSteelArea(Number(e.target.value))} className="w-24 p-1.5 border rounded-lg font-bold" />
                      </div>
                      <p className="font-extrabold text-brand-600">{res.totalSteelKg.toLocaleString('en-IN')} kg ({res.totalSteelTonnes} Tonnes) indicative preliminary ratio</p>
                      <p className="text-[10px] text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200">{res.warning}</p>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-slate-600 hover:text-navy-900 font-bold px-4 py-2 text-sm flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="bg-brand-500 hover:bg-brand-600 text-white font-bold px-6 py-3 rounded-2xl shadow-soft transition-all flex items-center gap-2 text-sm"
              >
                <span>Next: Quality &amp; Dynamic Duration</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Quality Specification, Material Preferences & Dynamic Duration Calculation */}
        {step === 4 && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#E3EAF4] shadow-soft space-y-6">
              <div>
                <h2 className="text-xl font-bold text-navy-900">Step 4: Quality Specification, Scope &amp; Dynamic Schedule</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Budget and duration recalculate live based on built-up area ({builtUpArea.toLocaleString('en-IN')} sq. ft.), {floorCount} floor(s), category ({projectCategory}), complexity, and material quality.
                </p>
              </div>

              {/* All 4 Canonical Specification Tier Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {CONSTRUCTION_TIERS.map((cfg) => {
                  const uiTierId: 'Budget-friendly' | 'Balanced' | 'Premium' | 'Luxury' =
                    cfg.tier === 'Basic'
                      ? 'Budget-friendly'
                      : cfg.tier === 'Standard'
                      ? 'Balanced'
                      : cfg.tier === 'Luxury'
                      ? 'Luxury'
                      : 'Premium';
                  const tierEst = calculateConstructionEstimate(builtUpArea, cfg.tier, selectedCityId, {
                    category: projectCategory,
                    floorCount,
                    floorAreas,
                    hasBasement,
                    additionalWorkItems: selectedWorkItems,
                  });
                  const isSelected = selectedTier === uiTierId;
                  return (
                    <div
                      key={cfg.tier}
                      onClick={() => setSelectedTier(uiTierId)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-brand-500 bg-brand-50/50 shadow-soft-lg ring-2 ring-brand-100'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5 gap-1">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-700">
                            {cfg.displayLabel || cfg.name}
                          </span>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0" />}
                        </div>
                        <div className="text-lg font-black text-navy-900">
                          {formatCompactINR(tierEst.totalEstimatedCostINR)}
                        </div>
                        <div className="text-[11px] font-bold text-brand-600 mb-2">
                          Civil ₹{tierEst.adjustedRatePerSqFt.toLocaleString('en-IN')}/sq.ft &bull; All-In ₹{tierEst.effectiveAllInRatePerSqFt.toLocaleString('en-IN')}/sq.ft
                        </div>
                        <p className="text-[11px] text-slate-500 mb-2">{cfg.tagline}</p>
                        <div className="text-[11px] text-slate-600 border-t border-slate-100 pt-2 space-y-1">
                          <p><strong>Steel:</strong> {cfg.specifications.steel}</p>
                          <p><strong>Flooring:</strong> {cfg.specifications.flooring}</p>
                          <p><strong>Warranty:</strong> {cfg.warrantyYears} Years</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Project Complexity & Material Preferences */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Site &amp; Engineering Complexity
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Standard', 'Moderate', 'High'] as const).map((comp) => (
                      <button
                        key={comp}
                        type="button"
                        onClick={() => setComplexity(comp)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                          complexity === comp
                            ? 'bg-brand-500 text-white border-brand-500'
                            : 'bg-[#F8FBFF] text-slate-700 border-[#E3EAF4]'
                        }`}
                      >
                        {comp}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1.5">
                    Higher complexity accounts for narrow site access, deep excavation, or custom architectural formwork.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Material &amp; Brand Preferences
                  </label>
                  <textarea
                    rows={2}
                    value={materialPreferences}
                    onChange={(e) => setMaterialPreferences(e.target.value)}
                    className="w-full p-2.5 bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl text-xs text-navy-900"
                  />
                </div>
              </div>

              {/* Dynamic Project Duration Output Card */}
              <div className="p-5 rounded-2xl bg-[#F8FBFF] border border-brand-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-brand-600" />
                    <h3 className="text-sm font-extrabold text-navy-900">Dynamic Project Duration Forecast</h3>
                  </div>
                  <span className="text-[11px] font-bold text-brand-700 bg-white px-2.5 py-0.5 rounded-full border border-brand-200 self-start">
                    Recalculated Live ({scheduleForecast.version})
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-[#E3EAF4]">
                    <span className="text-[10px] text-slate-400 font-semibold block">Estimated Start Date</span>
                    <span className="font-extrabold text-navy-900 text-sm flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-500" />
                      {scheduleForecast.estimatedStartDate}
                    </span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#E3EAF4]">
                    <span className="text-[10px] text-slate-400 font-semibold block">Estimated Duration</span>
                    <span className="font-extrabold text-brand-600 text-sm mt-0.5 block">
                      {scheduleForecast.totalMonthsEstimate} Months ({scheduleForecast.totalCalendarDays} days)
                    </span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#E3EAF4]">
                    <span className="text-[10px] text-slate-400 font-semibold block">Target Completion (Ref.)</span>
                    <span className="font-extrabold text-emerald-700 text-sm mt-0.5 block">
                      {scheduleForecast.targetCompletionDate}
                    </span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#E3EAF4]">
                    <span className="text-[10px] text-slate-400 font-semibold block">Current Stage</span>
                    <span className="font-extrabold text-navy-900 text-xs mt-0.5 block truncate">
                      {scheduleForecast.currentStage}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900 leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{scheduleForecast.indicativeDisclaimer}</span>
                </div>
              </div>

              {/* Editable Scope Inclusions Checklist */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Editable Project Scope Items ({editableScopeItems.length})
                  </label>
                </div>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {editableScopeItems.map((item, idx) => (
                    <div key={idx} className="p-2.5 bg-[#F8FBFF] rounded-xl border border-[#E3EAF4] flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="text-navy-900 font-medium">{item}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditableScopeItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newScopeText}
                    onChange={(e) => setNewScopeText(e.target.value)}
                    placeholder="Add custom work inclusion..."
                    className="flex-1 p-2.5 bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newScopeText.trim()) {
                        setEditableScopeItems((prev) => [...prev, newScopeText.trim()]);
                        setNewScopeText('');
                      }
                    }}
                    className="px-4 py-2 bg-brand-500 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-slate-600 hover:text-navy-900 font-bold px-4 py-2 text-sm flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleQuickCreateProject}
                    className="px-5 py-3 bg-white hover:bg-slate-50 border border-brand-200 text-brand-600 font-bold text-xs sm:text-sm rounded-2xl flex items-center gap-1.5"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Launch Workspace Directly</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndOpenSummary}
                    disabled={isGenerating}
                    className="bg-brand-500 hover:bg-brand-600 text-white font-extrabold px-6 py-3 rounded-2xl shadow-soft transition-all flex items-center gap-2 text-xs sm:text-sm"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{isGenerating ? 'Saving...' : 'Review Complete Project Summary'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
