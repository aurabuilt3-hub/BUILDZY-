import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Building2, 
  CalendarCheck, 
  TrendingUp, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  Layers, 
  Plus, 
  MapPin, 
  ChevronRight,
  HardHat,
  ShieldCheck,
  FileCheck2,
  IndianRupee,
  AlertTriangle,
  Upload,
  FileText,
  User,
  X,
  Send
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../lib/pricing/formatINR';
import { SafeImage } from '../components/common/SafeImage';

export const DashboardPage: React.FC = () => {
  const { user, projects, bookings, updateMilestoneStatus, addProjectDelay, acknowledgeProjectDelay, showToast, demoSignIn } = useApp();
  const navigate = useNavigate();

  // -------------------------------------------------------------
  // Contractor Workspace State
  // -------------------------------------------------------------
  const [rfqLeads, setRfqLeads] = useState([
    {
      id: 'RFQ-741',
      customerName: 'Sunita Rao',
      projectType: 'G+1 Residential Duplex Villa',
      location: 'Madhapur, Hyderabad, Telangana',
      areaSqFt: 2600,
      budgetGuide: 5500000,
      scopeBrief: 'Need full turnkey civil structure with Tata Tiscon rebar, AAC block masonry, electrical and plumbing conduits. 8-month timeline required.',
      submittedDate: '2026-10-10',
      status: 'Awaiting Quote' as 'Awaiting Quote' | 'Quoted' | 'Declined'
    },
    {
      id: 'RFQ-742',
      customerName: 'Dr. Ramesh Naidu',
      projectType: 'Complete Apartment Makeover & Retrofit',
      location: 'Beach Road, MVP Colony, Visakhapatnam, AP',
      areaSqFt: 1850,
      budgetGuide: 2400000,
      scopeBrief: 'Vitrified tile flooring (800x1600mm), false ceiling with warm LED strip troughs, bathroom waterproofing, modular kitchen carcases.',
      submittedDate: '2026-10-11',
      status: 'Awaiting Quote' as 'Awaiting Quote' | 'Quoted' | 'Declined'
    }
  ]);

  // Quotation Submission Modal State
  const [activeQuotingRfq, setActiveQuotingRfq] = useState<typeof rfqLeads[0] | null>(null);
  const [quoteLabourAmount, setQuoteLabourAmount] = useState<number>(1450000);
  const [quoteMaterialAmount, setQuoteMaterialAmount] = useState<number>(3200000);
  const [quoteTransportAmount, setQuoteTransportAmount] = useState<number>(250000);
  const [quoteTimelineMonths, setQuoteTimelineMonths] = useState<number>(8);
  const [quoteValidityDays, setQuoteValidityDays] = useState<number>(30);
  const [quoteInclusions, setQuoteInclusions] = useState<string>(
    'Structural civil frame, Tata Tiscon Fe-550D rebar, UltraTech Super cement, concealed Finolex FR wiring, Astral CPVC plumbing, 10-year structural warranty.'
  );
  const [quoteExclusions, setQuoteExclusions] = useState<string>(
    'Municipal approval sanction charges, EB electricity meter deposits, interior furniture & soft furnishings.'
  );

  // Milestone Progress Update Modal State
  const [updatingMilestone, setUpdatingMilestone] = useState<{ projectId: string; milestoneId: string; title: string } | null>(null);
  const [evidenceNote, setEvidenceNote] = useState('');

  // Contractor Delay Reporting Modal State
  const [reportingDelayProject, setReportingDelayProject] = useState<typeof projects[0] | null>(null);
  const [delayMilestoneName, setDelayMilestoneName] = useState('');
  const [delayReasonCat, setDelayReasonCat] = useState<'Material Delivery Delay' | 'Labour Availability' | 'Weather / Monsoon' | 'Approval / Site Dependency' | 'Task Duration Extension'>('Material Delivery Delay');
  const [delayOrigDate, setDelayOrigDate] = useState('20/12/2026');
  const [delayRevDate, setDelayRevDate] = useState('30/12/2026');
  const [delayAddedDays, setDelayAddedDays] = useState(10);
  const [delayMsgText, setDelayMsgText] = useState('');

  // Customer Dispute Modal State
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [disputeProject, setDisputeProject] = useState(projects[0]?.title || 'Modern 3BHK Eco Villa');
  const [disputeReason, setDisputeReason] = useState<'Timeline Delay' | 'Quality & Specification' | 'Payment & Escrow' | 'Scope Creep'>('Timeline Delay');
  const [disputeClaimINR, setDisputeClaimINR] = useState(50000);
  const [disputeDetails, setDisputeDetails] = useState('');

  // -------------------------------------------------------------
  // CONTRACTOR ACTIONS
  // -------------------------------------------------------------
  const handleOpenQuoteModal = (rfq: typeof rfqLeads[0]) => {
    setActiveQuotingRfq(rfq);
    const approx = rfq.budgetGuide;
    setQuoteLabourAmount(Math.round(approx * 0.30));
    setQuoteMaterialAmount(Math.round(approx * 0.60));
    setQuoteTransportAmount(Math.round(approx * 0.05));
  };

  const handleSubmitQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuotingRfq) return;

    const totalQuotation = quoteLabourAmount + quoteMaterialAmount + quoteTransportAmount;
    
    setRfqLeads((prev) =>
      prev.map((r) => (r.id === activeQuotingRfq.id ? { ...r, status: 'Quoted' as const } : r))
    );

    showToast(
      `Quotation of ${formatINR(totalQuotation)} sent to ${activeQuotingRfq.customerName} for ${activeQuotingRfq.id}!`,
      'success'
    );
    setActiveQuotingRfq(null);
  };

  const handleMilestoneEvidenceSubmit = () => {
    if (!updatingMilestone) return;
    updateMilestoneStatus(updatingMilestone.projectId, updatingMilestone.milestoneId, 'Completed');
    showToast(
      `Milestone "${updatingMilestone.title}" marked as Completed! Evidence logged for homeowner verification.`,
      'success'
    );
    setUpdatingMilestone(null);
    setEvidenceNote('');
  };

  // -------------------------------------------------------------
  // CUSTOMER DISPUTE ACTION
  // -------------------------------------------------------------
  const handleFileDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeDetails.trim()) return;

    showToast(
      `Dispute arbitration ticket submitted for ${disputeProject}. Platform arbitrator assigned within 24 hours.`,
      'info'
    );
    setDisputeModalOpen(false);
    setDisputeDetails('');
  };

  // =============================================================
  // 1. CONTRACTOR / PROFESSIONAL VIEWPORT
  // =============================================================
  if (user.role === 'contractor') {
    const contractorProjects = projects.filter(p => p.contractor.name.includes('Apex') || p.status === 'In Progress');
    const totalContractorValue = contractorProjects.reduce((acc, p) => acc + p.agreedQuotation, 0);
    const releasedEarnings = contractorProjects.reduce((acc, p) => acc + p.amountSpent, 0);
    const pendingInEscrow = totalContractorValue - releasedEarnings;

    return (
      <div className="py-10 bg-[#F5F9FF] min-h-screen">
        <div className="site-container">
          
          {/* Contractor Command Header */}
          <div className="bg-gradient-to-r from-navy-900 via-brand-950 to-navy-900 text-white rounded-3xl p-6 sm:p-8 mb-8 shadow-soft-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-brand-900/50">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-300 bg-brand-500/20 px-3 py-1 rounded-full border border-brand-400/30 flex items-center gap-1.5">
                  <HardHat className="w-3.5 h-3.5" />
                  Contractor Business Portal
                </span>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-400/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  RERA Verified Live
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {user.name} &middot; Apex Heritage Builders
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
                Manage assigned construction contracts, submit itemized quotations to new homeowner leads, and update physical milestone completion evidence.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => demoSignIn('customer')}
                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" />
                <span>Switch to Homeowner View</span>
              </button>
            </div>
          </div>

          {/* 4 Contractor Business Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Assigned Builds</span>
                <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-navy-900">{contractorProjects.length}</div>
              <p className="text-[11px] text-slate-500 mt-1">Active site execution contracts</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Incoming RFQ Leads</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-navy-900">{rfqLeads.filter(r => r.status === 'Awaiting Quote').length}</div>
              <p className="text-[11px] text-amber-600 font-semibold mt-1">Awaiting itemized quotations</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Contract Total Value</span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-navy-900">{formatINR(totalContractorValue)}</div>
              <p className="text-[11px] text-slate-500 mt-1">Across active client projects</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">Released Earnings</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-navy-900">{formatINR(releasedEarnings)}</div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1">{formatINR(pendingInEscrow)} in protected escrow</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Assigned Active Projects (Col 8) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Incoming Homeowner RFQ Leads */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-navy-900">Incoming Quotation Requests (RFQs)</h3>
                    <p className="text-xs text-slate-500">Homeowners in your service zone requesting itemized contractor bids</p>
                  </div>
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    {rfqLeads.filter(r => r.status === 'Awaiting Quote').length} Pending
                  </span>
                </div>

                <div className="space-y-4">
                  {rfqLeads.map((rfq) => (
                    <div key={rfq.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">{rfq.id}</span>
                            <span className="text-sm font-extrabold text-navy-900">{rfq.projectType}</span>
                          </div>
                          <span className="text-xs text-slate-500 mt-0.5 block">
                            Client: <strong>{rfq.customerName}</strong> &middot; {rfq.location}
                          </span>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] text-slate-400 block font-medium">Customer Budget Guide</span>
                          <span className="text-sm font-extrabold text-navy-900">{formatINR(rfq.budgetGuide)}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-100">
                        <strong>Project Scope:</strong> {rfq.scopeBrief} ({rfq.areaSqFt} sq. ft)
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                        <span className="text-slate-400">Received on {rfq.submittedDate}</span>
                        {rfq.status === 'Awaiting Quote' ? (
                          <button
                            onClick={() => handleOpenQuoteModal(rfq)}
                            className="bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-soft transition-colors flex items-center gap-1.5"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>Prepare Itemised Quotation</span>
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Quotation Submitted</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active Assigned Projects */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
                <h3 className="text-lg font-extrabold text-navy-900 mb-1">Active Assigned Projects & Milestone Progress</h3>
                <p className="text-xs text-slate-500 mb-6">Update milestone completion evidence to trigger homeowner review and escrow release</p>

                <div className="space-y-6">
                  {contractorProjects.map((p) => (
                    <div key={p.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-navy-900">{p.title}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                              {p.tier} Tier
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">{p.location} &middot; Target: {p.estimatedCompletion}</span>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="text-xs text-slate-400 block font-medium">Contract Value</span>
                          <span className="text-base font-black text-brand-600">{formatINR(p.agreedQuotation)}</span>
                        </div>
                      </div>

                      {/* Milestone Execution Checklist */}
                      <div className="space-y-2.5">
                        <span className="text-xs font-bold text-slate-700 block">Milestones Execution Status:</span>
                        {p.milestones.map((m, mIdx) => (
                          <div key={m.id} className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono font-bold text-slate-400">M{mIdx + 1}</span>
                                <span className="text-xs font-bold text-navy-900">{m.title}</span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  m.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : m.status === 'In Progress' ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {m.status}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 mt-0.5 block">{m.description} &middot; Value: {formatINR(m.payoutAmount)}</span>
                            </div>

                            <div>
                              {m.status !== 'Completed' ? (
                                <button
                                  type="button"
                                  onClick={() => setUpdatingMilestone({ projectId: p.id, milestoneId: m.id, title: m.title })}
                                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 flex items-center gap-1 transition-colors"
                                >
                                  <Upload className="w-3 h-3" />
                                  <span>Submit Completion Evidence</span>
                                </button>
                              ) : (
                                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Payout Authorized</span>
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReportingDelayProject(p);
                            setDelayMilestoneName(p.milestones[0]?.title || 'Plastering');
                            setDelayOrigDate(p.milestones[0]?.targetDate || '20/12/2026');
                          }}
                          className="text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-xl flex items-center gap-1"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Report Schedule Delay / Revise Date</span>
                        </button>

                        <button
                          onClick={() => navigate(`/projects/${p.id}`)}
                          className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                        >
                          <span>Open Full Project Workspace &amp; Task Manager</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Business Profile & Escrow Breakdown (Col 4) */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Verified Contractor Credentials Card */}
              <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-4">
                <div className="flex items-center gap-3">
                  <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-2xl object-cover border-2 border-brand-200" />
                  <div>
                    <h4 className="text-sm font-extrabold text-navy-900">Apex Heritage Builders</h4>
                    <span className="text-xs text-brand-600 font-semibold">Lead Turnkey Civil Contractor</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">RERA License:</span>
                    <span className="font-mono font-bold text-navy-900">RERA-MAH-2024-00184</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">GSTIN:</span>
                    <span className="font-mono font-bold text-navy-900">27AAACH1024K1Z5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Service Cities:</span>
                    <span className="font-bold text-navy-900">Mumbai MMR, Pune, Thane</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Warranty Term:</span>
                    <span className="font-bold text-emerald-700">10-15 Years Structural</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Rating: <strong className="text-navy-900">★ 4.9</strong> (142 reviews)</span>
                  <span className="text-emerald-600 font-bold">100% On-time</span>
                </div>
              </div>

              {/* Escrow Milestone Payout Pipeline */}
              <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-3">
                <div className="flex items-center gap-2 text-navy-900 font-bold text-sm">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Escrow Milestone Security</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Homeowner advance payments remain held in neutral escrow until both parties confirm completed physical milestones.
                </p>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-900 space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>Funds In Escrow:</span>
                    <span>{formatINR(pendingInEscrow)}</span>
                  </div>
                  <span className="text-[10px] text-emerald-700 block">Protected under Buildzy Guarantee</span>
                </div>
              </div>

            </div>

          </div>

          {/* Modal: Submit Itemised Quotation */}
          {activeQuotingRfq && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#E3EAF4] space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-navy-900">Itemised Quotation Submission</h3>
                    <span className="text-xs text-slate-500">Client: {activeQuotingRfq.customerName} &middot; {activeQuotingRfq.projectType}</span>
                  </div>
                  <button
                    onClick={() => setActiveQuotingRfq(null)}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmitQuotation} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Labour Charges (INR)</label>
                      <input
                        type="number"
                        required
                        value={quoteLabourAmount}
                        onChange={(e) => setQuoteLabourAmount(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Materials Charges (INR)</label>
                      <input
                        type="number"
                        required
                        value={quoteMaterialAmount}
                        onChange={(e) => setQuoteMaterialAmount(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Transport & Site (INR)</label>
                      <input
                        type="number"
                        required
                        value={quoteTransportAmount}
                        onChange={(e) => setQuoteTransportAmount(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-brand-50/70 border border-brand-100 rounded-xl flex items-center justify-between font-bold text-xs">
                    <span className="text-brand-900">Total Indicative Quotation:</span>
                    <span className="text-base text-brand-600">
                      {formatINR(quoteLabourAmount + quoteMaterialAmount + quoteTransportAmount)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Execution Timeline (Months)</label>
                      <input
                        type="number"
                        value={quoteTimelineMonths}
                        onChange={(e) => setQuoteTimelineMonths(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Quotation Validity (Days)</label>
                      <input
                        type="number"
                        value={quoteValidityDays}
                        onChange={(e) => setQuoteValidityDays(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Explicit Inclusions</label>
                    <textarea
                      rows={2}
                      value={quoteInclusions}
                      onChange={(e) => setQuoteInclusions(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Explicit Exclusions</label>
                    <textarea
                      rows={2}
                      value={quoteExclusions}
                      onChange={(e) => setQuoteExclusions(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-soft transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Deliver Itemised Bid to Homeowner</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveQuotingRfq(null)}
                      className="px-4 py-3 border border-slate-200 text-slate-600 font-bold text-xs rounded-xl hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Submit Milestone Completion Evidence */}
          {updatingMilestone && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E3EAF4] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-base font-extrabold text-navy-900">Milestone Evidence Submission</h4>
                    <span className="text-xs text-slate-500">{updatingMilestone.title}</span>
                  </div>
                  <button
                    onClick={() => setUpdatingMilestone(null)}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Site Inspection Notes & Test Slips</label>
                    <textarea
                      rows={3}
                      value={evidenceNote}
                      onChange={(e) => setEvidenceNote(e.target.value)}
                      placeholder="e.g. Slump test and 7-day cube curing records verified. Concrete slab passed rebound hammer check."
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div className="p-3 bg-brand-50/70 border border-brand-100 rounded-xl space-y-1 text-slate-600">
                    <span className="font-bold text-brand-900 block">Photo Log Linked:</span>
                    <span>Recent on-site photograph tagged to milestone will be presented to homeowner for approval.</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleMilestoneEvidenceSubmit}
                    className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-soft transition-colors"
                  >
                    Confirm Milestone & Request Escrow Release
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpdatingMilestone(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal: Contractor Report Schedule Delay */}
          {reportingDelayProject && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E3EAF4] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-base font-extrabold text-navy-900">Report Schedule Delay</h4>
                    <span className="text-xs text-slate-500">{reportingDelayProject.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportingDelayProject(null)}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addProjectDelay(reportingDelayProject.id, {
                      milestoneTitle: delayMilestoneName,
                      reasonCategory: delayReasonCat,
                      originalTargetDate: delayOrigDate,
                      revisedExpectedDate: delayRevDate,
                      delayDays: delayAddedDays,
                      message:
                        delayMsgText.trim() ||
                        `Project Update: Your ${delayMilestoneName.toLowerCase()} is taking longer than initially estimated due to ${delayReasonCat.toLowerCase()}. Your contractor has updated the expected completion date. Please review your revised project schedule.`,
                      milestoneStatus: 'In Progress (Delayed)',
                      reportedBy: `${user.name} (Contractor)`,
                    });
                    setReportingDelayProject(null);
                    setDelayMsgText('');
                  }}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Affected Milestone</label>
                    <select
                      value={delayMilestoneName}
                      onChange={(e) => setDelayMilestoneName(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    >
                      {reportingDelayProject.milestones.map((m) => (
                        <option key={m.id} value={m.title}>{m.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Delay Reason</label>
                    <select
                      value={delayReasonCat}
                      onChange={(e) => setDelayReasonCat(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    >
                      <option value="Material Delivery Delay">Material Delivery Delay</option>
                      <option value="Labour Availability">Labour Availability</option>
                      <option value="Weather / Monsoon">Weather / Monsoon</option>
                      <option value="Approval / Site Dependency">Approval / Site Dependency</option>
                      <option value="Task Duration Extension">Task Duration Extension</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Original Date</label>
                      <input type="text" value={delayOrigDate} onChange={(e) => setDelayOrigDate(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Revised Date</label>
                      <input type="text" value={delayRevDate} onChange={(e) => setDelayRevDate(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Days Added</label>
                      <input type="number" min={1} value={delayAddedDays} onChange={(e) => setDelayAddedDays(Number(e.target.value))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Detailed Reason for Customer</label>
                    <textarea
                      rows={3}
                      value={delayMsgText}
                      onChange={(e) => setDelayMsgText(e.target.value)}
                      placeholder="Explain material shortage, curing delay, or site weather condition..."
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="pt-2 flex gap-2">
                    <button type="submit" className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl">
                      Notify Customer &amp; Update Date
                    </button>
                    <button type="button" onClick={() => setReportingDelayProject(null)} className="px-4 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-600">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </div>
    );
  }

  // =============================================================
  // 2. CUSTOMER / HOMEOWNER VIEWPORT
  // =============================================================
  const activeProjects = projects.filter((p) => p.status === 'In Progress' || p.status === 'Planning');
  const activeBookings = bookings.filter((b) => b.status === 'Scheduled' || b.status === 'In Progress');
  const totalCommitted = projects.reduce((acc, p) => acc + p.agreedQuotation, 0);
  const totalSpent = projects.reduce((acc, p) => acc + p.amountSpent, 0);

  return (
    <div className="py-10 bg-[#F5F9FF] min-h-screen">
      <div className="site-container">
        
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-navy-900 to-navy-800 text-white rounded-3xl p-6 sm:p-8 mb-8 shadow-soft-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-300 bg-brand-500/20 px-2.5 py-0.5 rounded-full border border-brand-400/30">
                Customer Project Command Center
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Monitor active construction milestones, track scheduled labour crews, compare bids, and inspect verified progress photos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setDisputeModalOpen(true)}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
              <span>Raise Issue / Dispute</span>
            </button>
            <button
              onClick={() => navigate('/book-service')}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Book Labour</span>
            </button>
            <button
              onClick={() => navigate('/plan-project')}
              className="bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-soft transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-brand-200" />
              <span>Start New Project</span>
            </button>
          </div>
        </div>

        {/* 4 Overview Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Active Projects</span>
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{activeProjects.length}</div>
            <p className="text-[11px] text-slate-500 mt-1">{activeProjects.length} Ongoing build{activeProjects.length !== 1 ? 's' : ''} on site</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Active Bookings</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{activeBookings.length}</div>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1">{activeBookings.length} Active booking{activeBookings.length !== 1 ? 's' : ''}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Total Committed</span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{formatINR(totalCommitted)}</div>
            <p className="text-[11px] text-slate-500 mt-1">Across {projects.length} contracted project{projects.length !== 1 ? 's' : ''}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Total Disbursed</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{formatINR(totalSpent)}</div>
            <p className="text-[11px] text-slate-500 mt-1">Milestone verified releases</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Active Projects Column (Col 8) */}
          <div className="lg:col-span-8 space-y-6">

            {/* Customer Project Delay Notifications Center */}
            {projects.some((p) => p.delayNotifications && p.delayNotifications.length > 0) && (
              <div className="bg-amber-50 rounded-3xl p-5 sm:p-6 border border-amber-200 shadow-soft space-y-3">
                <div className="flex items-center gap-2 text-amber-900">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="text-sm font-extrabold">Project Schedule Updates &amp; Delay Notifications</h3>
                </div>
                {projects.flatMap((proj) =>
                  (proj.delayNotifications || []).map((d) => (
                    <div key={d.id} className="bg-white rounded-2xl p-4 border border-amber-200 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-navy-900">{proj.title} &bull; {d.milestoneTitle}</span>
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">{d.reasonCategory}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{d.message}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                        <div>
                          Original: <strong>{d.originalTargetDate}</strong> &rarr; Revised: <strong className="text-amber-800">{d.revisedExpectedDate}</strong> (+{d.delayDays}d)
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${proj.id}`)}
                            className="text-brand-600 font-bold hover:underline"
                          >
                            Review Schedule
                          </button>
                          {!d.acknowledged && (
                            <button
                              type="button"
                              onClick={() => acknowledgeProjectDelay(proj.id, d.id)}
                              className="px-2.5 py-1 bg-amber-600 text-white rounded-lg font-bold"
                            >
                              Acknowledge
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-navy-900">Ongoing Projects</h2>
              <button
                onClick={() => navigate('/plan-project')}
                className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
              >
                <span>Plan Another Build</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-6">
              {projects.map((project) => {
                const completedMilestones = project.milestones.filter((m) => m.status === 'Completed').length;
                const totalMilestones = project.milestones.length;

                return (
                  <div
                    key={project.id}
                    className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E3EAF4] shadow-soft hover:shadow-soft-lg transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
                            {project.tier}
                          </span>
                          <span className="text-xs font-semibold text-slate-400">
                            ID: {project.id}
                          </span>
                        </div>
                        <h3 className="text-xl font-extrabold text-navy-900">
                          {project.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{project.location}</span>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-xs text-slate-400 block font-medium">Agreed Contract</span>
                        <span className="text-xl font-extrabold text-navy-900 block">
                          {formatINR(project.agreedQuotation)}
                        </span>
                        <span className="text-[11px] text-emerald-600 font-semibold">
                          {formatINR(project.amountSpent)} released to date
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold text-slate-700">Project Progress</span>
                        <span className="font-extrabold text-brand-600">{project.progressPercentage}% Complete</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-500"
                          style={{ width: `${project.progressPercentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Contractor & Milestone Summary Footer */}
                    <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={project.contractor.avatar}
                          alt={project.contractor.name}
                          fallbackText={project.contractor.name}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <span className="text-xs font-bold text-navy-900 block">
                            {project.contractor.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {project.assignedWorkersCount} Assigned Workers &middot; ★ {project.contractor.rating}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-left sm:text-right hidden sm:block">
                          <span className="text-xs font-bold text-navy-900 block">
                            {completedMilestones}/{totalMilestones} Milestones
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Est. {project.estimatedCompletion}
                          </span>
                        </div>

                        <button
                          onClick={() => navigate(`/projects/${project.id}`)}
                          className="bg-brand-50 hover:bg-brand-100 text-brand-600 hover:text-brand-700 font-bold text-xs px-4 py-2.5 rounded-xl border border-brand-200 transition-colors flex items-center gap-1.5"
                        >
                          <span>Manage Workspace</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Bookings & Quick Tools Aside (Col 4) */}
          <div className="lg:col-span-4 space-y-6">
            
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-navy-900">Service Bookings</h2>
              <Link to="/bookings" className="text-xs font-bold text-brand-600 hover:text-brand-700">
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {bookings.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  onClick={() => navigate('/bookings')}
                  className="bg-white rounded-2xl p-4 border border-[#E3EAF4] hover:border-brand-200 shadow-soft transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {b.id}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        b.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : b.status === 'In Progress'
                          ? 'bg-brand-50 text-brand-700 border border-brand-200 animate-pulse'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <h4 className="font-bold text-xs text-navy-900 group-hover:text-brand-600 transition-colors line-clamp-1">
                    {b.serviceName}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{b.professionalName}</p>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">{b.date}</span>
                    <span className="font-extrabold text-navy-900">{formatINR(b.totalPrice)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Side Card: Quotation Comparison Hub */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-500" />
                <h3 className="font-bold text-sm text-navy-900">Compare Contractor Bids</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Review side-by-side quotations from verified builders for scope, materials, and warranty.
              </p>
              <button
                onClick={() => navigate('/compare')}
                className="w-full bg-brand-50 hover:bg-brand-100 text-brand-600 font-bold text-xs py-2.5 rounded-xl border border-brand-200 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>View Comparison Table</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Property Details Snapshot */}
            <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft space-y-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-500" />
                <h3 className="font-bold text-sm text-navy-900">My Property Profile</h3>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1.5 text-slate-600">
                <div className="flex justify-between">
                  <span>Site Address:</span>
                  <span className="font-bold text-navy-900">{user.address || 'Flat 402, Bandra West'}</span>
                </div>
                <div className="flex justify-between">
                  <span>City / State:</span>
                  <span className="font-bold text-navy-900">{user.city || 'Mumbai, Maharashtra'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Phone:</span>
                  <span className="font-mono font-bold text-navy-900">{user.phone}</span>
                </div>
              </div>
              <Link
                to="/profile"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 block text-center"
              >
                Update Property & Profile Details
              </Link>
            </div>

          </div>

        </div>

        {/* Modal: Customer Raise Dispute */}
        {disputeModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E3EAF4] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <h4 className="text-base font-extrabold text-navy-900">File Milestone Dispute</h4>
                </div>
                <button
                  onClick={() => setDisputeModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleFileDispute} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Active Project</label>
                  <select
                    value={disputeProject}
                    onChange={(e) => setDisputeProject(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.title}>{p.title} ({p.id})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dispute Classification</label>
                  <select
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    <option value="Timeline Delay">Timeline Delay (Critical Path Lapsed)</option>
                    <option value="Quality & Specification">Quality & Material Brand Mismatch</option>
                    <option value="Payment & Escrow">Premature Milestone Release Request</option>
                    <option value="Scope Creep">Scope Dispute / Unagreed Variations</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contested Amount (INR)</label>
                  <input
                    type="number"
                    value={disputeClaimINR}
                    onChange={(e) => setDisputeClaimINR(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Describe the Issue</label>
                  <textarea
                    rows={3}
                    required
                    value={disputeDetails}
                    onChange={(e) => setDisputeDetails(e.target.value)}
                    placeholder="Provide details of the delayed milestone, deviation from specifications, or contested amount..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-soft transition-colors"
                  >
                    Submit Arbitration Claim
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisputeModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
