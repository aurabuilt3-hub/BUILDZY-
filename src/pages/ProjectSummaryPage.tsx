import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Building2,
  Calendar,
  Clock,
  Edit3,
  Save,
  ArrowRight,
  Layers,
  Users,
  AlertCircle,
  IndianRupee,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR, formatCompactINR } from '../lib/pricing/formatINR';
import { calculateConstructionEstimate } from '../lib/pricing/pricingEngine';
import { calculateMaterialQuantities } from '../lib/pricing/quantityCalculator';
import { calculateCriticalPathSchedule, generateCategoryMilestones } from '../lib/pricing/schedulingEngine';

export const ProjectSummaryPage: React.FC = () => {
  const { draftPlan, setDraftPlan, addProject, showToast } = useApp();
  const navigate = useNavigate();

  const [confirmedNow, setConfirmedNow] = useState<boolean>(Boolean(draftPlan?.isConfirmed));

  const cityId = draftPlan?.cityId || 'visakhapatnam';
  const category = draftPlan?.category || 'New Home Construction';
  const areaSqFt = draftPlan?.builtUpArea || 2200;
  const floorCount = draftPlan?.floorCount || 2;
  const tier = draftPlan?.tier || 'Balanced';
  const mappedTier =
    tier === 'Budget-friendly'
      ? 'Basic'
      : tier === 'Balanced'
      ? 'Standard'
      : tier === 'Luxury'
      ? 'Luxury'
      : 'Premium';

  const estimate = useMemo(
    () =>
      calculateConstructionEstimate(areaSqFt, mappedTier, cityId, {
        category,
        floorCount,
        floorAreas: draftPlan?.floorAreas,
        hasBasement: draftPlan?.hasBasement,
        additionalWorkItems: draftPlan?.selectedWorkItems,
        complexity: draftPlan?.complexity,
      }),
    [areaSqFt, mappedTier, cityId, category, floorCount, draftPlan?.floorAreas, draftPlan?.hasBasement, draftPlan?.selectedWorkItems, draftPlan?.complexity]
  );

  const materialsBom = useMemo(
    () => calculateMaterialQuantities({ builtUpAreaSqFt: areaSqFt }, cityId),
    [areaSqFt, cityId]
  );

  const schedule = useMemo(
    () =>
      calculateCriticalPathSchedule(areaSqFt, {
        category,
        floorCount,
        hasBasement: draftPlan?.hasBasement,
        complexity: draftPlan?.complexity,
        tier: tier === 'Luxury' ? 'Premium' : tier,
        additionalWorkCount: draftPlan?.selectedWorkItems?.length || 0,
      }),
    [areaSqFt, category, floorCount, draftPlan?.hasBasement, draftPlan?.complexity, tier, draftPlan?.selectedWorkItems?.length]
  );

  const categoryMilestones = useMemo(
    () => generateCategoryMilestones(category, estimate.totalEstimatedCostINR, schedule.totalCalendarDays),
    [category, estimate.totalEstimatedCostINR, schedule.totalCalendarDays]
  );

  if (!draftPlan) {
    return (
      <div className="py-16 bg-[#F5F9FF] min-h-screen">
        <div className="site-container max-w-3xl text-center bg-white rounded-3xl p-10 border border-[#E3EAF4] shadow-soft">
          <FileText className="w-12 h-12 text-brand-500 mx-auto mb-3" />
          <h1 className="text-2xl font-extrabold text-navy-900">No Active Project Configuration Yet</h1>
          <p className="text-sm text-slate-500 mt-2 mb-6">
            Start configuring your home construction, Visakhapatnam site location, floor areas, and custom requirements to view a complete project summary.
          </p>
          <button
            type="button"
            onClick={() => navigate('/plan-project')}
            className="bg-brand-500 hover:bg-brand-600 text-white font-bold px-6 py-3 rounded-2xl shadow-soft inline-flex items-center gap-2 text-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Configure New Project</span>
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProject = () => {
    setDraftPlan({ ...draftPlan, isConfirmed: confirmedNow });
    showToast('Project details saved to your browser session. You can return or compare contractors anytime.', 'success');
  };

  const handleConfirmDetails = () => {
    setConfirmedNow(true);
    setDraftPlan({ ...draftPlan, isConfirmed: true });
    showToast('Project summary confirmed! Proceed to discover matching contractors or compare quotations.', 'success');
  };

  const handleInitializeWorkspace = () => {
    const newProj = addProject({
      title: draftPlan.title,
      type: draftPlan.type,
      category,
      location: draftPlan.location,
      cityId,
      locality: draftPlan.locality,
      pinCode: draftPlan.pinCode,
      customDescription: draftPlan.customDescription,
      selectedWorkItems: draftPlan.selectedWorkItems,
      floorConfigLabel: draftPlan.floorConfigLabel,
      floorAreas: draftPlan.floorAreas,
      builtUpAreaSqFt: areaSqFt,
      startDate: schedule.estimatedStartDate,
      estimatedCompletion: `${schedule.targetCompletionDate} (Indicative)`,
      estimatedDurationDays: schedule.totalCalendarDays,
      currentStage: categoryMilestones[0]?.title || 'Initial Stage',
      progressPercentage: 8,
      budgetEstimated: estimate.totalEstimatedCostINR,
      agreedQuotation: estimate.totalEstimatedCostINR,
      amountSpent: 0,
      tier,
      status: 'In Progress',
      contractor: {
        name:
          cityId === 'visakhapatnam' || cityId === 'vijayawada'
            ? 'Coastal Andhra Builders & Infra'
            : tier === 'Premium'
            ? 'Apex Heritage Builders'
            : 'Vanguard Structural & Works',
        company:
          cityId === 'visakhapatnam' || cityId === 'vijayawada'
            ? 'Coastal Andhra Infra Pvt. Ltd.'
            : 'Vanguard Civil Solutions India',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        phone: cityId === 'visakhapatnam' ? '+91 89127 54321' : '+91 98201 44521',
        rating: 4.85,
      },
      assignedWorkersCount: areaSqFt > 2000 ? 12 : 7,
      milestones: categoryMilestones,
      tasks: [
        { id: 'ts-1', title: `Verify ${draftPlan.locality || 'site'} plot markings and setback dimensions`, status: 'Completed', assignedTo: 'Site Engineer', dueDate: schedule.estimatedStartDate, category: 'Site Prep' },
        { id: 'ts-2', title: `Finalize ${category} work scope & material grades`, status: 'In Progress', assignedTo: 'Project Coordinator', dueDate: 'Within 3 days', category: 'Planning' },
      ],
      materials: [
        { id: 'ms-1', name: 'Cement Allocation (50kg Bags)', quantity: `${materialsBom.cementBags} Bags`, estimatedCost: Math.round(materialsBom.cementBags * 385), status: 'Requisitioned', supplier: `${estimate.city.name} Supply Hub` },
        { id: 'ms-2', name: 'Fe-550D TMT Reinforcement Steel', quantity: `${(materialsBom.steelKg / 1000).toFixed(1)} Metric Tons`, estimatedCost: Math.round(materialsBom.steelKg * 70), status: 'Requisitioned', supplier: 'Regional Steel Depot' },
      ],
      photos: [
        {
          id: 'ps-1',
          title: 'Pre-commencement site photo log',
          date: schedule.estimatedStartDate,
          imageUrl: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80',
          milestoneTitle: categoryMilestones[0]?.title || 'Site Preparation',
        },
      ],
      delayNotifications: [],
    });

    navigate(`/projects/${newProj.id}`);
  };

  return (
    <div className="py-8 sm:py-10 bg-[#F5F9FF] min-h-screen">
      <div className="site-container max-w-6xl space-y-6">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-navy-900 to-brand-900 text-white rounded-3xl p-6 sm:p-8 shadow-soft-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-300 bg-brand-500/20 px-3 py-1 rounded-full border border-brand-400/30">
                Complete Project Summary &amp; Details
              </span>
              {confirmedNow && (
                <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full border border-emerald-400/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Details Confirmed
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{draftPlan.title}</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {category} &bull; {draftPlan.locality ? `${draftPlan.locality}, ` : ''}{estimate.city.name}, {estimate.city.state} {draftPlan.pinCode ? `(${draftPlan.pinCode})` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/plan-project?step=1')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Project</span>
            </button>

            <button
              type="button"
              onClick={handleSaveProject}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Project</span>
            </button>

            {!confirmedNow && (
              <button
                type="button"
                onClick={handleConfirmDetails}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-soft flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Project Details</span>
              </button>
            )}
          </div>
        </div>

        {/* Core Project Information Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (7 cols): Configuration, Location, Floor Areas, Custom Requirements */}
          <div className="lg:col-span-7 space-y-6">
            {/* Location & Identity Details */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-4">
              <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin className="w-4 h-4 text-brand-500" />
                <span>Project Identity &amp; Site Address</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block font-semibold">Project Name</span>
                  <span className="font-bold text-navy-900 text-sm mt-0.5 block">{draftPlan.title}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block font-semibold">Project Category / Type</span>
                  <span className="font-bold text-brand-700 text-sm mt-0.5 block">{category}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block font-semibold">City &amp; State</span>
                  <span className="font-bold text-navy-900 mt-0.5 block">
                    {estimate.city.name}, {estimate.city.state} ({estimate.city.regionTier})
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block font-semibold">Locality &amp; PIN Code</span>
                  <span className="font-bold text-navy-900 mt-0.5 block">
                    {draftPlan.locality || 'Standard Locality'} {draftPlan.pinCode ? `— ${draftPlan.pinCode}` : ''}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="text-slate-400 font-semibold block mb-0.5">Complete Project Address:</span>
                <span className="font-bold text-navy-900">{draftPlan.location}</span>
              </div>
            </div>

            {/* Floor Configuration & Individual Areas */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-brand-500" />
                  <span>Floor Configuration &amp; Built-Up Area</span>
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/plan-project?step=3')}
                  className="text-xs font-bold text-brand-600 hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" /> Edit Floors
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                <span className="px-3 py-1.5 bg-brand-50 text-brand-700 font-bold rounded-xl border border-brand-200">
                  Configuration: {draftPlan.floorConfigLabel || `${floorCount} Floor(s)`}
                </span>
                <span className="px-3 py-1.5 bg-slate-100 text-navy-900 font-bold rounded-xl">
                  Total Floors: {floorCount}
                </span>
                <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 font-extrabold rounded-xl border border-emerald-200">
                  Total Built-Up Area: {areaSqFt.toLocaleString('en-IN')} sq. ft.
                </span>
              </div>

              <div className="space-y-2">
                {(draftPlan.floorAreas || [{ floorName: 'Total Built-up Floor Area', areaSqFt }]).map((f, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4] text-xs">
                    <span className="font-bold text-navy-900">{f.floorName}</span>
                    <span className="font-extrabold text-brand-600">{f.areaSqFt.toLocaleString('en-IN')} sq. ft.</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Work Description, Quality & Selected Requirements */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-navy-900">Requirements, Specifications &amp; Materials</h2>
                <button
                  type="button"
                  onClick={() => navigate('/plan-project?step=1')}
                  className="text-xs font-bold text-brand-600 hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" /> Edit Scope
                </button>
              </div>

              <div className="text-xs space-y-3">
                <div className="p-3.5 rounded-xl bg-brand-50/40 border border-brand-100">
                  <span className="text-[11px] font-bold text-brand-800 uppercase tracking-wider block mb-1">
                    Custom Work Description:
                  </span>
                  <p className="text-slate-700 leading-relaxed">
                    {draftPlan.customDescription?.trim() || 'No extra custom notes added. Standard Indian construction quality specifications apply.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                    <span className="text-slate-400 font-semibold block">Selected Quality Level</span>
                    <span className="font-extrabold text-navy-900 mt-0.5 block">{tier} Specification</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                    <span className="text-slate-400 font-semibold block">Site Complexity</span>
                    <span className="font-extrabold text-navy-900 mt-0.5 block">{draftPlan.complexity || 'Standard'}</span>
                  </div>
                </div>

                {draftPlan.materialPreferences && (
                  <div className="p-3.5 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                    <span className="text-slate-400 font-semibold block mb-0.5">Material &amp; Brand Preferences:</span>
                    <p className="text-navy-900 font-medium">{draftPlan.materialPreferences}</p>
                  </div>
                )}

                {draftPlan.selectedWorkItems && draftPlan.selectedWorkItems.length > 0 && (
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1.5">Selected Additional Work Items:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {draftPlan.selectedWorkItems.map((item) => (
                        <span key={item} className="text-[11px] font-bold bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-1 rounded-lg">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Indicative Budget, Dynamic Duration & Category Milestones */}
          <div className="lg:col-span-5 space-y-6">
            {/* Estimated Budget Summary Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-brand-500" />
                  <span>Indicative Budget Estimate</span>
                </h2>
                <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200">
                  Demo Benchmark
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4]">
                <span className="text-xs text-slate-500 block">Indicative Cost Range ({estimate.city.name})</span>
                <div className="text-2xl font-black text-navy-900 mt-0.5">
                  {formatCompactINR(estimate.rangeMinINR)} – {formatCompactINR(estimate.rangeMaxINR)}
                </div>
                <span className="text-xs font-bold text-brand-600 block mt-1">
                  Point Benchmark: {formatINR(estimate.totalEstimatedCostINR)} ({formatINR(estimate.adjustedRatePerSqFt)}/sq. ft. base)
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between"><span>Materials &amp; Equipment (~56%)</span><span className="font-bold text-navy-900">{formatINR(estimate.materialCost + estimate.equipmentCost)}</span></div>
                <div className="flex justify-between"><span>Skilled Labour (~26%)</span><span className="font-bold text-navy-900">{formatINR(estimate.labourCost)}</span></div>
                <div className="flex justify-between"><span>Overheads, Transport &amp; Margin</span><span className="font-bold text-navy-900">{formatINR(estimate.contractorOverheads + estimate.transportCost + estimate.wastageCost + estimate.contractorProfit)}</span></div>
                <div className="flex justify-between"><span>Architect &amp; Contingency</span><span className="font-bold text-navy-900">{formatINR(estimate.architecturalFee + estimate.contingencyReserve)}</span></div>
                <div className="flex justify-between"><span>Applicable GST Estimate (SAC 9954 ref.)</span><span className="font-bold text-navy-900">{formatINR(estimate.statutoryGst)}</span></div>
              </div>
              <p className="text-[10px] text-slate-400">
                * Illustrative estimate for budgeting only. Final pricing depends on contractor quotations and site survey.
              </p>
            </div>

            {/* Dynamic Duration & Dates Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-4">
              <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Clock className="w-4 h-4 text-brand-500" />
                <span>Estimated Duration &amp; Dates</span>
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block font-medium">Estimated Start Date</span>
                  <span className="font-extrabold text-navy-900 mt-0.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-brand-500" />
                    {schedule.estimatedStartDate}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block font-medium">Estimated Duration</span>
                  <span className="font-extrabold text-brand-600 mt-0.5 block">
                    {schedule.totalMonthsEstimate} Months ({schedule.totalCalendarDays} days)
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 col-span-2">
                  <span className="text-emerald-700 block font-semibold">Expected Completion Date (Indicative Reference)</span>
                  <span className="font-extrabold text-emerald-900 text-sm mt-0.5 block">
                    {schedule.targetCompletionDate}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{schedule.indicativeDisclaimer}</span>
              </div>
            </div>

            {/* Category Milestones Preview */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-3">
              <h2 className="text-sm font-extrabold text-navy-900">
                Planned Milestones for {category} ({categoryMilestones.length} Stages)
              </h2>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {categoryMilestones.map((m, idx) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#E3EAF4] flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-navy-900 truncate">{m.title}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">{m.targetDate}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Next Step Action Bar */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-extrabold text-navy-900">Ready for Next Step?</h3>
            <p className="text-xs text-slate-500">
              All your configured project details ({estimate.city.name}, {areaSqFt.toLocaleString('en-IN')} sq. ft., {category}) carry automatically into contractor discovery and comparisons.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setDraftPlan({ ...draftPlan, isConfirmed: true });
                navigate(`/professionals?city=${encodeURIComponent(estimate.city.name)}&category=${encodeURIComponent(category)}`);
              }}
              className="px-5 py-3 bg-white hover:bg-brand-50 border border-brand-200 text-brand-600 font-bold text-xs sm:text-sm rounded-2xl flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>Discover {estimate.city.name} Contractors</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftPlan({ ...draftPlan, isConfirmed: true });
                navigate('/compare');
              }}
              className="px-5 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-navy-900 font-bold text-xs sm:text-sm rounded-2xl flex items-center gap-2"
            >
              <Layers className="w-4 h-4 text-brand-500" />
              <span>Compare Quotations</span>
            </button>

            <button
              type="button"
              onClick={handleInitializeWorkspace}
              className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-soft flex items-center gap-2"
            >
              <span>Create Project &amp; Open Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
