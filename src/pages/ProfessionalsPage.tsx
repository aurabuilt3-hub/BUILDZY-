import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Star,
  MapPin,
  Clock,
  CheckCircle2,
  Layers,
  ArrowRight,
  Check,
  Phone,
  Mail,
  X,
  Award,
  Building2,
  ShieldCheck,
  Send,
  Info,
  Briefcase,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Professional } from '../types';
import { SafeImage } from '../components/common/SafeImage';
import { formatINR } from '../lib/pricing/formatINR';

export const ProfessionalsPage: React.FC = () => {
  const { professionals, toggleCompare, isInCompare, compareIds, draftPlan, isAuthenticated, showToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const urlCity = searchParams.get('city');
  const urlCategory = searchParams.get('category');

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState<string>(
    urlCity || (draftPlan?.cityName ? draftPlan.cityName : 'All')
  );
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>(
    urlCategory || (draftPlan?.category ? draftPlan.category : 'All')
  );
  const [selectedTier, setSelectedTier] = useState('All');
  const [minRating, setMinRating] = useState(0);
  const [selectedProForModal, setSelectedProForModal] = useState<Professional | null>(null);
  const [enquiryText, setEnquiryText] = useState('');

  const cityFilterOptions = [
    'All',
    'Visakhapatnam',
    'Vijayawada',
    'Hyderabad',
    'Bengaluru',
    'Mumbai',
    'Delhi NCR',
    'Chennai',
    'Pune',
  ];

  const categoryFilterOptions = [
    'All',
    'New Home Construction',
    'Home Renovation',
    'Interior Design',
    'Kitchen Renovation',
    'Bathroom Renovation',
    'Floor Extension',
    'Structural Modification',
    'Plumbing Work',
    'Electrical Work',
    'Painting',
    'Flooring',
  ];

  const tiers = ['All', 'Budget-friendly', 'Balanced', 'Premium'];

  const filteredPros = useMemo(() => {
    return professionals.filter((pro) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        pro.name.toLowerCase().includes(q) ||
        pro.trade.toLowerCase().includes(q) ||
        pro.area.toLowerCase().includes(q) ||
        (pro.serviceAreas || []).some((a) => a.toLowerCase().includes(q)) ||
        pro.skills.some((s) => s.toLowerCase().includes(q));

      const matchCity =
        selectedCityFilter === 'All' ||
        pro.area.toLowerCase().includes(selectedCityFilter.toLowerCase()) ||
        (pro.serviceAreas || []).some((a) => a.toLowerCase().includes(selectedCityFilter.toLowerCase())) ||
        pro.area.toLowerCase().includes('pan-india');

      const matchCategory =
        selectedCategoryFilter === 'All' ||
        (pro.categories || []).some((c) => c.toLowerCase() === selectedCategoryFilter.toLowerCase()) ||
        pro.trade.toLowerCase().includes(selectedCategoryFilter.split(' ')[0].toLowerCase());

      const matchTier = selectedTier === 'All' || pro.tier === selectedTier;
      const matchRating = pro.rating >= minRating;

      return matchSearch && matchCity && matchCategory && matchTier && matchRating;
    });
  }, [professionals, searchQuery, selectedCityFilter, selectedCategoryFilter, selectedTier, minRating]);

  const handleSendEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProForModal || !enquiryText.trim()) return;
    showToast(
      `Enquiry recorded (Demo) for ${selectedProForModal.name}. Your configured project context has been attached.`,
      'info'
    );
    setEnquiryText('');
  };

  return (
    <div className="py-8 sm:py-10 bg-[#F5F9FF] min-h-screen">
      <div className="site-container">
        {/* Header Breadcrumbs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              Location-Aware Marketplace (Demo Directory)
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-navy-900 tracking-tight mt-2">
              Discover Contractors &amp; Specialists
            </h1>
            <p className="text-slate-500 text-xs sm:text-base mt-1">
              Inspect verified dossiers, regional service zones (including Visakhapatnam / Vizag), work portfolios, and indicative INR pricing before requesting quotes.
            </p>
          </div>

          {compareIds.length > 0 && (
            <div className="bg-white border border-brand-200 rounded-2xl p-3 shadow-soft flex items-center gap-3 self-start md:self-auto">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-500 text-white font-extrabold text-xs flex items-center justify-center">
                  {compareIds.length}
                </span>
                <span className="text-xs font-bold text-navy-900">Providers in Compare</span>
              </div>
              <button
                onClick={() => navigate('/compare')}
                className="bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl shadow-xs transition-colors flex items-center gap-1"
              >
                <span>Open Matrix</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Active Project Context Carry-Forward Banner */}
        {draftPlan && (
          <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-2xl p-4 sm:p-5 mb-6 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="text-xs space-y-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-100 bg-white/15 px-2.5 py-0.5 rounded-full inline-block mb-1">
                Active Configured Project Context
              </span>
              <h3 className="text-sm sm:text-base font-extrabold">
                {draftPlan.title} — {draftPlan.category || 'Project'} ({draftPlan.builtUpArea.toLocaleString('en-IN')} sq. ft.)
              </h3>
              <p className="text-brand-100">
                Location: {draftPlan.locality ? `${draftPlan.locality}, ` : ''}{draftPlan.cityName || draftPlan.location} &bull; Est. Budget: {formatINR(draftPlan.estimatedBudget)}
              </p>
              {draftPlan.customDescription && (
                <p className="text-brand-100 italic truncate max-w-2xl">
                  &ldquo;{draftPlan.customDescription}&rdquo;
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/project-summary')}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 border border-white/20 rounded-xl text-xs font-bold text-white"
              >
                View Summary
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCityFilter('All');
                  setSelectedCategoryFilter('All');
                }}
                className="px-3.5 py-2 bg-white text-brand-600 rounded-xl text-xs font-bold hover:bg-brand-50"
              >
                Show All Pros
              </button>
            </div>
          </div>
        )}

        {/* Demonstration Disclaimer */}
        <div className="bg-white rounded-2xl p-3.5 border border-amber-200 mb-6 flex items-start gap-2.5 text-xs text-slate-600">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <strong className="text-navy-900">Illustrative Directory Notice:</strong> Provider ratings, experience histories, sample project portfolios, and review badges shown below represent <strong>demonstration profile data</strong>. Real contractor onboarding undergoes separate administrative credential verification.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E3EAF4] shadow-soft mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, Vizag locality, trade..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl text-xs font-medium text-navy-900 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={selectedCityFilter}
                onChange={(e) => setSelectedCityFilter(e.target.value)}
                className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3 py-2.5 text-xs font-medium text-navy-900 focus:outline-none focus:border-brand-500"
              >
                {cityFilterOptions.map((c) => (
                  <option key={c} value={c}>City: {c}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3 py-2.5 text-xs font-medium text-navy-900 focus:outline-none focus:border-brand-500"
              >
                {categoryFilterOptions.map((cat) => (
                  <option key={cat} value={cat}>Work: {cat}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value)}
                className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3 py-2.5 text-xs font-medium text-navy-900 focus:outline-none focus:border-brand-500"
              >
                {tiers.map((t) => (
                  <option key={t} value={t}>Tier: {t}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-1">
              <select
                value={minRating}
                onChange={(e) => setMinRating(parseFloat(e.target.value))}
                className="w-full bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-2 py-2.5 text-xs font-medium text-navy-900 focus:outline-none focus:border-brand-500"
              >
                <option value={0}>Any ★</option>
                <option value={4.5}>4.5+</option>
                <option value={4.8}>4.8+</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Grid */}
        {filteredPros.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#E3EAF4] shadow-soft">
            <h3 className="text-lg font-extrabold text-navy-900 mb-2">No providers matched those exact filters</h3>
            <p className="text-xs text-slate-500 mb-4">Reset city or category filters to view all pan-India and Visakhapatnam service providers.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCityFilter('All');
                setSelectedCategoryFilter('All');
                setSelectedTier('All');
              }}
              className="px-5 py-2.5 bg-brand-500 text-white text-xs font-bold rounded-xl"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPros.map((pro) => {
              const inCompare = isInCompare(pro.id);

              return (
                <div
                  key={pro.id}
                  className="bg-white rounded-3xl border border-[#E3EAF4] hover:border-brand-300 shadow-soft hover:shadow-soft-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group"
                >
                  <div className="p-6">
                    {/* Avatar and Badges */}
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="relative">
                        <SafeImage
                          src={pro.avatar}
                          alt={pro.name}
                          fallbackText={pro.name}
                          className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shadow-xs group-hover:scale-105 transition-transform"
                        />
                        {pro.verified && (
                          <div className="absolute -bottom-1 -right-1 bg-brand-500 text-white rounded-full p-0.5 shadow-xs" title="Demo Profile Reviewed">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            pro.tier === 'Premium'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : pro.tier === 'Balanced'
                              ? 'bg-brand-50 text-brand-700 border border-brand-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {pro.tier}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {pro.experienceYears} yrs exp &bull; Demo Profile
                        </span>
                      </div>
                    </div>

                    {/* Name, Specialization & Company */}
                    <h3 className="font-extrabold text-navy-900 text-lg group-hover:text-brand-600 transition-colors">
                      {pro.name}
                    </h3>
                    <p className="text-xs font-semibold text-brand-600 mt-0.5">{pro.trade}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{pro.companyName}</p>

                    {/* Rating & Completed Builds */}
                    <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                      <div className="flex items-center gap-1 bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded-lg border border-amber-200">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{pro.rating.toFixed(1)}</span>
                      </div>
                      <span className="text-slate-400">({pro.reviewCount} demo reviews)</span>
                      <span className="text-slate-300">•</span>
                      <span className="font-semibold text-slate-600">{pro.completedProjects} projects</span>
                    </div>

                    {/* Location, Service Areas & Contact */}
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{pro.area}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-medium text-emerald-700">{pro.availability}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{isAuthenticated ? pro.phone : `${pro.phone.slice(0, 7)}XXXXX (View in profile)`}</span>
                      </div>
                    </div>

                    {/* Skills / Services Offered */}
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {pro.skills.slice(0, 4).map((s, i) => (
                        <span key={i} className="text-[10px] bg-slate-50 text-slate-600 border border-slate-200/80 px-2 py-0.5 rounded-md font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Rate Bar */}
                  <div className="bg-[#F8FBFF] border-y border-[#E3EAF4] px-6 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Starting / Indicative Rate:</span>
                    <span className="font-extrabold text-navy-900">
                      {pro.projectRateRange || (pro.dailyRate ? `₹${pro.dailyRate}/day` : 'Contact for Quote')}
                    </span>
                  </div>

                  {/* Buttons */}
                  <div className="p-6 pt-4 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCompare(pro.id)}
                      className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 border ${
                        inCompare
                          ? 'bg-brand-50 border-brand-500 text-brand-600 shadow-xs'
                          : 'bg-white border-[#E3EAF4] hover:border-brand-200 text-slate-700 hover:text-brand-600'
                      }`}
                    >
                      {inCompare ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-brand-600 stroke-[3]" />
                          <span>In Compare</span>
                        </>
                      ) : (
                        <>
                          <Layers className="w-3.5 h-3.5 text-slate-400" />
                          <span>Compare</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedProForModal(pro)}
                      className="flex-1 py-2.5 px-3 rounded-xl font-bold text-xs bg-brand-500 hover:bg-brand-600 text-white transition-all shadow-soft flex items-center justify-center gap-1"
                    >
                      <span>View Full Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Comprehensive Full Provider Profile Modal */}
        {selectedProForModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-navy-900/60 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-8 border border-[#E3EAF4] shadow-soft-xl max-h-[92vh] overflow-y-auto space-y-6">
              {/* Top Profile Banner */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-4">
                  <SafeImage
                    src={selectedProForModal.avatar}
                    alt={selectedProForModal.name}
                    fallbackText={selectedProForModal.name}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-100 shadow-xs"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                        {selectedProForModal.tier} Tier
                      </span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {selectedProForModal.verificationDetails?.statusLabel || 'Illustrative Demo Profile'}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-navy-900">{selectedProForModal.name}</h3>
                    <p className="text-xs font-bold text-brand-600">{selectedProForModal.title}</p>
                    <p className="text-xs text-slate-400">{selectedProForModal.companyName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProForModal(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Demo Information Notice */}
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {selectedProForModal.verificationDetails?.note ||
                    'Demonstration Provider Record: Displayed ratings, certifications, and portfolio projects are illustrative demonstration samples.'}
                </span>
              </div>

              {/* Quick Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block">Experience</span>
                  <span className="font-extrabold text-navy-900 text-sm">{selectedProForModal.experienceYears} Years</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block">Completed Builds</span>
                  <span className="font-extrabold text-navy-900 text-sm">{selectedProForModal.completedProjects}+ Done</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block">Demo Rating</span>
                  <span className="font-extrabold text-amber-700 text-sm">{selectedProForModal.rating.toFixed(1)} ★ ({selectedProForModal.reviewCount})</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4]">
                  <span className="text-slate-400 block">Starting Price</span>
                  <span className="font-extrabold text-brand-600 text-xs">{selectedProForModal.projectRateRange || `₹${selectedProForModal.dailyRate}/day`}</span>
                </div>
              </div>

              {/* Introduction & Service Areas */}
              <div className="space-y-3 text-xs">
                <div>
                  <h4 className="font-extrabold text-navy-900 uppercase tracking-wider mb-1">Company Introduction</h4>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    {selectedProForModal.bio}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-2xl border border-slate-200 space-y-1.5">
                    <h5 className="font-bold text-navy-900 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-500" />
                      <span>Areas &amp; Cities Served</span>
                    </h5>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedProForModal.serviceAreas || [selectedProForModal.area]).map((area, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 font-semibold text-[11px]">
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-slate-200 space-y-1.5">
                    <h5 className="font-bold text-navy-900 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-brand-500" />
                      <span>Service Categories Offered</span>
                    </h5>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedProForModal.categories || selectedProForModal.skills.slice(0, 3)).map((cat, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verification & Qualifications */}
              <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#E3EAF4] text-xs space-y-2">
                <h4 className="font-extrabold text-navy-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-brand-600" />
                  <span>Qualifications, Certifications &amp; Verification Info</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                  <div><strong>Review Method:</strong> {selectedProForModal.verificationDetails?.method || 'Manual Dossier Review (Demo)'}</div>
                  <div><strong>GSTIN Status:</strong> {selectedProForModal.verificationDetails?.gstinStatus || 'Sample Tax Profile'}</div>
                  <div className="sm:col-span-2"><strong>RERA Applicability:</strong> {selectedProForModal.verificationDetails?.reraInfo || 'Checked per project size'}</div>
                </div>
                {selectedProForModal.certifications && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedProForModal.certifications.map((cert, i) => (
                      <span key={i} className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                        {cert}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Portfolio Showcase */}
              {selectedProForModal.portfolio && selectedProForModal.portfolio.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-brand-500" />
                    <span>Completed Work Portfolio (Illustrative)</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedProForModal.portfolio.map((item) => (
                      <div key={item.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                        <div className="aspect-video overflow-hidden">
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-3 text-xs space-y-1">
                          <span className="font-bold text-navy-900 block">{item.title}</span>
                          <span className="text-[11px] text-brand-600 font-semibold block">
                            {item.location} &bull; {item.areaSqFt.toLocaleString('en-IN')} sq. ft. &bull; {item.completedYear}
                          </span>
                          <p className="text-[11px] text-slate-500 leading-snug">{item.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Customer Reviews */}
              {selectedProForModal.reviews && selectedProForModal.reviews.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
                    Customer Reviews (Demo Sample Feedback)
                  </h4>
                  {selectedProForModal.reviews.map((rev) => (
                    <div key={rev.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-navy-900">{rev.authorName} &middot; {rev.location}</span>
                        <span className="font-bold text-amber-700">{rev.rating.toFixed(1)} ★ &bull; {rev.date}</span>
                      </div>
                      <span className="text-[10px] font-bold text-brand-600 block">{rev.projectType}</span>
                      <p className="text-slate-600 italic">&ldquo;{rev.comment}&rdquo;</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Sample Quotation Scope */}
              {selectedProForModal.quotationSample && (
                <div className="space-y-2 p-4 rounded-2xl border border-slate-200 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold uppercase tracking-wider text-navy-900">Sample Quotation Scope</h4>
                    <span className="font-extrabold text-brand-600">{formatINR(selectedProForModal.quotationSample.indicativePrice)}</span>
                  </div>
                  <ul className="space-y-1 text-slate-600">
                    {selectedProForModal.quotationSample.scope.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-slate-500 pt-1">
                    <strong>Materials:</strong> {selectedProForModal.quotationSample.materialsDetails} &bull; <strong>Warranty:</strong> {selectedProForModal.quotationSample.warranty}
                  </p>
                </div>
              )}

              {/* Contact & Quick Enquiry Option */}
              <div className="bg-[#F8FBFF] rounded-2xl p-4 border border-[#E3EAF4] space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-brand-500" />
                    <span className="font-semibold">{selectedProForModal.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-brand-500" />
                    <span className="font-semibold">{selectedProForModal.email}</span>
                  </div>
                </div>

                <form onSubmit={handleSendEnquiry} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={enquiryText}
                    onChange={(e) => setEnquiryText(e.target.value)}
                    placeholder={`Send project enquiry to ${selectedProForModal.name} (attaches your project brief)...`}
                    className="flex-1 px-3 py-2 bg-white border border-brand-200 rounded-xl text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Enquiry</span>
                  </button>
                </form>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => toggleCompare(selectedProForModal.id)}
                  className="flex-1 py-3 rounded-xl border border-brand-200 text-brand-600 font-bold text-xs hover:bg-brand-50"
                >
                  {isInCompare(selectedProForModal.id) ? 'Remove from Compare' : 'Add to Compare Matrix'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isInCompare(selectedProForModal.id)) toggleCompare(selectedProForModal.id);
                    setSelectedProForModal(null);
                    navigate('/compare');
                  }}
                  className="flex-1 py-3 rounded-xl bg-brand-500 text-white font-bold text-xs hover:bg-brand-600 shadow-soft"
                >
                  Compare Quotations Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
