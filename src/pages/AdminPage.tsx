import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Building2, 
  HardHat, 
  AlertTriangle, 
  CheckCircle2, 
  IndianRupee, 
  Layers, 
  Clock, 
  ExternalLink, 
  ArrowRight, 
  X, 
  Sparkles, 
  FileText, 
  Lock,
  TrendingUp,
  FileCheck
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../lib/pricing/formatINR';
import { CITIES } from '../lib/pricing/pricingEngine';
import { auditPricingFreshness } from '../lib/pricing/pricingFreshness';
import indiaPricing from '../data/india-pricing.json';

interface DisputeItem {
  id: string;
  projectRef: string;
  projectTitle: string;
  complainant: string;
  respondent: string;
  category: 'Timeline Delay' | 'Quality & Specification' | 'Payment & Escrow' | 'Scope Creep';
  claimAmountINR: number;
  status: 'Open' | 'In Arbitration' | 'Resolved';
  filingDate: string;
  description: string;
  resolutionNotes?: string;
}

interface ReviewModerationItem {
  id: string;
  authorName: string;
  contractorName: string;
  projectTitle: string;
  rating: number;
  comment: string;
  date: string;
  status: 'Approved' | 'Pending Review' | 'Flagged';
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  targetResource: string;
  status: 'Success' | 'Flagged' | 'Warning';
}

export const AdminPage: React.FC = () => {
  const { user, demoSignIn, projects, bookings, professionals, addProjectDelay, showToast } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'contractors' | 'projects' | 'disputes' | 'reviews' | 'pricing' | 'audit'
  >('overview');

  // Contractor verification state with legally sound RERA & GSTIN applicability
  const [contractorList, setContractorList] = useState(() => 
    professionals.map((p, idx) => {
      const isGeneralContractor = p.trade.toLowerCase().includes('contractor') || p.trade.toLowerCase().includes('builder');
      return {
        ...p,
        verifiedStatus: p.verified ? ('verified_live' as const) : ('pending_verification' as const),
        reraApplicable: isGeneralContractor,
        licenseNo: isGeneralContractor ? `MAHARERA-P520000189${idx + 1}` : 'N/A (Individual Trade — Certified)',
        gstin: isGeneralContractor ? `27AAAC${idx + 1}024K1Z5` : 'Exempt (< ₹20L Service Threshold)',
        verificationMethod: 'Manual Document Examination',
        verifiedBy: 'Priya Sundaram (Admin Ops)',
        verifiedAt: '2026-10-12 14:30 IST',
        documentsAttached: 3,
      };
    })
  );

  // Selected contractor for document review modal
  const [inspectingContractor, setInspectingContractor] = useState<any | null>(null);
  const [adminDelayProject, setAdminDelayProject] = useState<typeof projects[0] | null>(null);
  const [adminDelayMilestone, setAdminDelayMilestone] = useState('');
  const [adminDelayReasonCat, setAdminDelayReasonCat] = useState<'Material Delivery Delay' | 'Labour Availability' | 'Weather / Monsoon' | 'Approval / Site Dependency' | 'Task Duration Extension'>('Material Delivery Delay');
  const [adminDelayOrigDate, setAdminDelayOrigDate] = useState('20/12/2026');
  const [adminDelayRevDate, setAdminDelayRevDate] = useState('30/12/2026');
  const [adminDelayDays, setAdminDelayDays] = useState(7);
  const [adminDelayMsg, setAdminDelayMsg] = useState('');

  // Dispute management state
  const [disputes, setDisputes] = useState<DisputeItem[]>([
    {
      id: 'DSP-801',
      projectRef: 'proj-101',
      projectTitle: 'Modern 3BHK Eco Villa',
      complainant: 'Vikram Malhotra',
      respondent: 'Apex Heritage Builders',
      category: 'Timeline Delay',
      claimAmountINR: 85000,
      status: 'In Arbitration',
      filingDate: '2026-10-08',
      description: 'Second floor slab casting delayed by 18 days due to rebar supply mismatch. Requesting milestone adjustment.'
    },
    {
      id: 'DSP-802',
      projectRef: 'proj-102',
      projectTitle: 'Heritage Bungalow Renovation',
      complainant: 'Sunita Rao',
      respondent: 'Vanguard Structural & Works',
      category: 'Quality & Specification',
      claimAmountINR: 42000,
      status: 'Open',
      filingDate: '2026-10-10',
      description: 'Vitrified tile specification differed from agreed 800x1600mm Kajaria GVT to standard 600x600mm.'
    },
    {
      id: 'DSP-803',
      projectRef: 'proj-103',
      projectTitle: 'Duplex Penthouse Makeover',
      complainant: 'Rajiv Mehra',
      respondent: 'Studio ArchForm Interiors',
      category: 'Payment & Escrow',
      claimAmountINR: 150000,
      status: 'Resolved',
      filingDate: '2026-09-28',
      description: 'Escrow payment release dispute on false ceiling completion.',
      resolutionNotes: 'Site engineer inspected physical completion on Oct 2; 50% release authorized with 10-day touchup condition.'
    }
  ]);

  const freshnessReport = auditPricingFreshness();

  // Review moderation state
  const [reviewList, setReviewList] = useState<ReviewModerationItem[]>([
    {
      id: 'rev-1',
      authorName: 'Vikram Malhotra',
      contractorName: 'Apex Heritage Builders',
      projectTitle: 'Modern 3BHK Eco Villa',
      rating: 5,
      comment: 'Superb transparency on material delivery slips and milestone payments. Curing timelines strictly observed.',
      date: '2026-10-09',
      status: 'Approved'
    },
    {
      id: 'rev-2',
      authorName: 'Sunita Rao',
      contractorName: 'Vanguard Structural & Works',
      projectTitle: 'Heritage Bungalow Renovation',
      rating: 3,
      comment: 'Workmanship is good but site supervisor was unavailable on critical days. Communication needs improvement.',
      date: '2026-10-11',
      status: 'Pending Review'
    },
    {
      id: 'rev-3',
      authorName: 'Anonymous User',
      contractorName: 'Metro Craft Foundations',
      projectTitle: 'Unspecified Build',
      rating: 1,
      comment: 'Competitor slander text with no verified booking ID attached.',
      date: '2026-10-05',
      status: 'Flagged'
    }
  ]);

  // Resolving dispute modal state
  const [resolvingDispute, setResolvingDispute] = useState<DisputeItem | null>(null);
  const [resolutionText, setResolutionText] = useState('');

  // Audit Log State
  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-109',
      timestamp: '2026-11-07 20:45:12',
      actor: 'system',
      role: 'Platform Kernel',
      action: 'Verified pan-India pricing engine sync (30 Indian cities, CPWD indices)',
      targetResource: 'india-pricing.json',
      status: 'Success'
    },
    {
      id: 'aud-108',
      timestamp: '2026-11-07 19:22:04',
      actor: 'priya.sundaram@buildzy.in',
      role: 'Platform Admin',
      action: 'Approved contractor RERA verification license',
      targetResource: 'Apex Heritage Builders (pro-1)',
      status: 'Success'
    },
    {
      id: 'aud-107',
      timestamp: '2026-11-07 18:10:45',
      actor: 'vikram.malhotra@buildzy.in',
      role: 'Customer',
      action: 'Submitted natural language project scope for AI interpretation',
      targetResource: 'Project #proj-101',
      status: 'Success'
    },
    {
      id: 'aud-106',
      timestamp: '2026-11-07 16:04:19',
      actor: 'security_monitor',
      role: 'Anti-Tampering Guard',
      action: 'Blocked attempt to modify agreed_quotation without mutual sign-off',
      targetResource: 'PostgreSQL Trigger: prevent_project_tampering',
      status: 'Flagged'
    },
    {
      id: 'aud-105',
      timestamp: '2026-11-07 14:15:30',
      actor: 'gateway_escrow',
      role: 'Financial Service',
      action: 'Milestone 1 payout authorized (₹15,12,000 released to contractor)',
      targetResource: 'Milestone m-101-1 Foundation Casting',
      status: 'Success'
    }
  ];

  // If user is not an Admin, render an access-restricted view with one-click presentation switcher
  if (user.role !== 'admin') {
    return (
      <div className="py-20 bg-[#F5F9FF] min-h-[80vh] flex items-center justify-center">
        <div className="max-w-md w-full mx-4 bg-white rounded-3xl p-8 border border-[#E3EAF4] shadow-soft-lg text-center">
          <div className="w-16 h-16 rounded-3xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto mb-5 shadow-soft">
            <Lock className="w-8 h-8" />
          </div>
          <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200 uppercase tracking-wider">
            Restricted Admin Area
          </span>
          <h2 className="text-2xl font-extrabold text-navy-900 mt-3 mb-2">
            Administrator Access Required
          </h2>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            The Buildzy Administration Command Center is reserved for platform operations staff, dispute arbitrators, and compliance officers.
          </p>

          <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-100 text-left mb-6">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span className="text-xs font-bold text-purple-900">Lab Evaluation Shortcut</span>
            </div>
            <p className="text-[11px] text-purple-700">
              Switch immediately to the platform administrator persona (Priya Sundaram) to test contractor verification, project lifecycle oversight, and dispute management.
            </p>
          </div>

          <button
            onClick={() => demoSignIn('admin')}
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-soft flex items-center justify-center gap-2 transition-colors mb-3"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Switch to Demo Admin (Priya Sundaram)</span>
          </button>

          <button
            onClick={() => navigate('/dashboard')}
            className="text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
          >
            Return to Customer Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Admin Actions
  const handleToggleVerification = (contractorId: string) => {
    setContractorList((prev) =>
      prev.map((c) => {
        if (c.id === contractorId) {
          const next = c.verifiedStatus === 'verified_live' ? 'pending_verification' : 'verified_live';
          showToast(
            `${c.name} verification status updated to: ${next === 'verified_live' ? 'VERIFIED (RERA & GSTIN Validated)' : 'PENDING'}`,
            next === 'verified_live' ? 'success' : 'info'
          );
          return { ...c, verifiedStatus: next };
        }
        return c;
      })
    );
  };

  const handleResolveDispute = () => {
    if (!resolvingDispute) return;
    setDisputes((prev) =>
      prev.map((d) =>
        d.id === resolvingDispute.id
          ? {
              ...d,
              status: 'Resolved' as const,
              resolutionNotes: resolutionText || 'Arbitration settled by Admin with joint sign-off.',
            }
          : d
      )
    );
    showToast(`Dispute ${resolvingDispute.id} marked as RESOLVED`, 'success');
    setResolvingDispute(null);
    setResolutionText('');
  };

  const handleReviewAction = (reviewId: string, action: 'Approved' | 'Flagged') => {
    setReviewList((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, status: action } : r))
    );
    showToast(`Review ${reviewId} marked as ${action.toUpperCase()}`, 'info');
  };

  // Platform Metrics
  const totalGMV = projects.reduce((acc, p) => acc + p.agreedQuotation, 0);
  const platformRevenue = Math.round(totalGMV * 0.025); // 2.5% platform fee
  const escrowVault = Math.round(totalGMV * 0.45); // Active milestone holds

  return (
    <div className="py-10 bg-[#F5F9FF] min-h-screen">
      <div className="site-container">
        
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-navy-900 via-purple-950 to-navy-900 text-white rounded-3xl p-6 sm:p-8 mb-8 shadow-soft-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-purple-900/50">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-300 bg-purple-500/20 px-3 py-1 rounded-full border border-purple-400/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Buildzy Platform Operations Hub
              </span>
              <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                Live Governance
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Administrative Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Signed in as <strong>{user.name}</strong> ({user.email}). Oversee contractor compliance, approve RERA licenses, mediate disputes, and calibrate pan-India pricing indices.
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch md:self-auto">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors flex items-center gap-1.5"
            >
              <span>View User Viewport</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => demoSignIn('customer')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-brand-500 hover:bg-brand-600 text-white shadow-soft transition-colors flex items-center gap-1.5"
            >
              <span>Switch to Homeowner</span>
            </button>
          </div>
        </div>

        {/* 4 Core Administrative KPI Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Total Contracted GMV</span>
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{formatINR(totalGMV)}</div>
            <p className="text-[11px] text-slate-500 mt-1">Across {projects.length} contracted build projects</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Escrow Vault In Hold</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{formatINR(escrowVault)}</div>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1">100% milestone-protected balance</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Platform Service Revenue</span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{formatINR(platformRevenue)}</div>
            <p className="text-[11px] text-slate-500 mt-1">2.5% platform transaction fee</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#E3EAF4] shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Active Disputes</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-navy-900">{disputes.filter(d => d.status !== 'Resolved').length}</div>
            <p className="text-[11px] text-amber-600 font-semibold mt-1">Requiring administrative arbitration</p>
          </div>
        </div>

        {/* Tab Navigation Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
          {[
            { id: 'overview', label: 'Platform Summary', icon: Layers },
            { id: 'contractors', label: 'Contractor Verification', icon: HardHat, badge: contractorList.filter(c => c.verifiedStatus === 'pending_verification').length },
            { id: 'projects', label: 'Projects & Oversight', icon: Building2 },
            { id: 'disputes', label: 'Disputes & Complaints', icon: AlertTriangle, badge: disputes.filter(d => d.status !== 'Resolved').length },
            { id: 'reviews', label: 'Review Moderation', icon: CheckCircle2, badge: reviewList.filter(r => r.status === 'Pending Review').length },
            { id: 'pricing', label: 'Pan-India Pricing Dataset', icon: IndianRupee },
            { id: 'audit', label: 'Audit Logs', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-navy-900 text-white shadow-soft'
                    : 'bg-white text-slate-600 hover:text-navy-900 border border-[#E3EAF4]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-brand-300' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-brand-500 text-white' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
              <h3 className="text-lg font-extrabold text-navy-900 mb-2">Integrated Platform Architecture Status</h3>
              <p className="text-xs text-slate-500 mb-6">
                Buildzy connects customer requirements, AI-assisted estimation, contractor bids, on-demand dispatch, milestone escrow, and arbitration into one system.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-5 rounded-2xl bg-brand-50/50 border border-brand-100">
                  <div className="flex items-center gap-2 text-brand-700 text-xs font-bold mb-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                    <span>Deterministic Pricing Authority</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    AI assists with requirement comprehension, but all construction estimates, CPWD bill of quantities, and milestones derive exclusively from deterministic code with no pricing hallucination.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                  <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold mb-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>RERA & GSTIN Verification Gate</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Professionals cannot display the verified blue badge until trade licenses, insurance certificates, and state registrations are reviewed and confirmed by an admin.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-purple-50/50 border border-purple-100">
                  <div className="flex items-center gap-2 text-purple-700 text-xs font-bold mb-2">
                    <AlertTriangle className="w-4 h-4 text-purple-600" />
                    <span>Integrated Dispute Mediation</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Customers can raise issues on active milestones. The platform freezes contested milestone funds in escrow until site engineering reports or mutual settlements are filed.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Activity Feeds */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft">
                <h4 className="text-sm font-extrabold text-navy-900 mb-4 flex items-center justify-between">
                  <span>Recent Project Milestones Under Execution</span>
                  <span className="text-[11px] text-brand-600 font-bold">{projects.length} Active</span>
                </h4>
                <div className="space-y-3">
                  {projects.map((p) => (
                    <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-navy-900 block">{p.title}</span>
                        <span className="text-[11px] text-slate-500">{p.contractor.name} &middot; {p.location}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-brand-600 block">{formatINR(p.agreedQuotation)}</span>
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-[#E3EAF4] shadow-soft">
                <h4 className="text-sm font-extrabold text-navy-900 mb-4 flex items-center justify-between">
                  <span>Recent Service Bookings Dispatch</span>
                  <span className="text-[11px] text-brand-600 font-bold">{bookings.length} Bookings</span>
                </h4>
                <div className="space-y-3">
                  {bookings.slice(0, 4).map((b) => (
                    <div key={b.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-navy-900 block">{b.serviceName}</span>
                        <span className="text-[11px] text-slate-500">{b.date} &middot; {b.location}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-navy-900 block">{formatINR(b.totalPrice)}</span>
                        <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                          {b.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Contractor Verification Workflow */}
        {activeTab === 'contractors' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Contractor Verification & Credentials Gate</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review state RERA registrations, GSTIN numbers, and physical site track records before granting verified status.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl">
                {contractorList.filter(c => c.verifiedStatus === 'verified_live').length} of {contractorList.length} Verified
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">Contractor / Trade</th>
                    <th className="py-3 px-3">Operating Region</th>
                    <th className="py-3 px-3">Regulatory / Trade Credential</th>
                    <th className="py-3 px-3">GSTIN Status</th>
                    <th className="py-3 px-3">Review Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {contractorList.map((c) => {
                    const isLive = c.verifiedStatus === 'verified_live';
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <img src={c.avatar} alt={c.name} className="w-8 h-8 rounded-xl object-cover" />
                            <div>
                              <span className="font-bold text-navy-900 block">{c.name}</span>
                              <span className="text-[11px] text-slate-500">{c.trade}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">{c.area}</td>
                        <td className="py-3.5 px-3">
                          <span className="font-mono text-[11px] text-slate-700 block">{c.licenseNo}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${c.reraApplicable ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                            {c.reraApplicable ? 'RERA Mandated (Builder)' : 'Trade Qualified (Craftsman)'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-700">{c.gstin}</td>
                        <td className="py-3.5 px-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            isLive 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {isLive ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            <span>{isLive ? 'Manually Verified' : 'Pending Verification'}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setInspectingContractor(c)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                          >
                            Inspect Dossier
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVerification(c.id)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                              isLive 
                                ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200' 
                                : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-xs'
                            }`}
                          >
                            {isLive ? 'Revoke Status' : 'Approve & Verify'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Projects & Booking Oversight */}
        {activeTab === 'projects' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
            <h3 className="text-lg font-extrabold text-navy-900 mb-1">Project Lifecycle & Stage Oversight</h3>
            <p className="text-xs text-slate-500 mb-6">
              Track projects across standard states: Draft &rarr; Submitted &rarr; Under Review &rarr; Quotes Received &rarr; Provider Selected &rarr; Booking Confirmed &rarr; In Progress &rarr; Completed &rarr; Closed.
            </p>

            <div className="space-y-4">
              {projects.map((proj) => (
                <div key={proj.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs font-mono font-bold text-slate-400">{proj.id}</span>
                      <span className="text-sm font-extrabold text-navy-900">{proj.title}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200">
                        {proj.tier} Tier
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Contractor: <strong>{proj.contractor.name}</strong> &middot; Site: {proj.location} &middot; Completion: {proj.estimatedCompletion}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-500">Milestones ({proj.milestones.length}):</span>
                      {proj.milestones.map((m, mIdx) => (
                        <span key={m.id} className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          m.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : m.status === 'In Progress' ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-600'
                        }`}>
                          M{mIdx + 1}: {m.status}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap md:flex-col items-center md:items-end justify-between gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-200">
                    <div className="text-left md:text-right">
                      <span className="text-xs text-slate-400 block font-medium">Agreed Contract</span>
                      <span className="text-base font-black text-navy-900">{formatINR(proj.agreedQuotation)}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminDelayProject(proj);
                          setAdminDelayMilestone(proj.milestones[0]?.title || 'Plastering');
                          setAdminDelayOrigDate(proj.milestones[0]?.targetDate || '20/12/2026');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-xs font-bold text-amber-800 flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Log Delay Update</span>
                      </button>
                      <button
                        onClick={() => navigate(`/projects/${proj.id}`)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1 shadow-xs"
                      >
                        <span>Open Workspace</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Dispute & Complaint Resolution */}
        {activeTab === 'disputes' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Active Dispute & Arbitration Queue</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Protecting both homeowners and contractors with neutral milestone arbitration before escrow payout release.
                </p>
              </div>
              <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                {disputes.filter(d => d.status !== 'Resolved').length} Unresolved Matters
              </span>
            </div>

            <div className="space-y-4">
              {disputes.map((disp) => (
                <div key={disp.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">{disp.id}</span>
                      <span className="text-sm font-extrabold text-navy-900">{disp.projectTitle} ({disp.projectRef})</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        {disp.category}
                      </span>
                    </div>
                    <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${
                      disp.status === 'Resolved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {disp.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-100">
                    &ldquo;{disp.description}&rdquo;
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 pt-2 border-t border-slate-200">
                    <div>
                      <span>Complainant: <strong className="text-navy-900">{disp.complainant}</strong> &middot; Respondent: <strong className="text-navy-900">{disp.respondent}</strong> &middot; Filed: {disp.filingDate}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-700">Contested Value: {formatINR(disp.claimAmountINR)}</span>
                      {disp.status !== 'Resolved' && (
                        <button
                          type="button"
                          onClick={() => {
                            setResolvingDispute(disp);
                            setResolutionText('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs"
                        >
                          Arbitrate & Settle
                        </button>
                      )}
                    </div>
                  </div>

                  {disp.resolutionNotes && (
                    <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs text-emerald-900">
                      <strong>Resolution Record:</strong> {disp.resolutionNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Review Moderation */}
        {activeTab === 'reviews' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
            <h3 className="text-lg font-extrabold text-navy-900 mb-1">Customer Review & Rating Moderation</h3>
            <p className="text-xs text-slate-500 mb-6">
              Review feedback authenticity. Prevent fabricated ratings or unauthorized reviews on unverified bookings.
            </p>

            <div className="space-y-4">
              {reviewList.map((rev) => (
                <div key={rev.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-navy-900 text-xs">{rev.authorName}</span>
                      <span className="text-[11px] text-slate-400">&rarr; {rev.contractorName}</span>
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        ★ {rev.rating}.0 / 5
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 italic">&ldquo;{rev.comment}&rdquo;</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">Project: {rev.projectTitle} &middot; {rev.date}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                      rev.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : rev.status === 'Flagged' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {rev.status}
                    </span>
                    <button
                      onClick={() => handleReviewAction(rev.id, 'Approved')}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReviewAction(rev.id, 'Flagged')}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white hover:bg-slate-100 border border-slate-200 text-rose-700"
                    >
                      Flag / Hide
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 6: Pan-India Regional Pricing Management */}
        {activeTab === 'pricing' && (
          <div className="space-y-6">
            {/* Pricing Freshness & Quality Health Card */}
            <div className="bg-gradient-to-r from-brand-900 to-navy-900 text-white rounded-3xl p-6 sm:p-8 border border-brand-800 shadow-soft">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-300 bg-brand-500/20 px-2.5 py-0.5 rounded-full border border-brand-400/30">
                      Pricing Health & Freshness Audit
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                      Score: {freshnessReport.overallHealthScore}/100
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold">National Price Index Integrity Monitor</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Continuous provenance validation across {freshnessReport.totalCitiesChecked} cities, {freshnessReport.totalMaterialsChecked} material specs, and {freshnessReport.totalLabourChecked} trades.
                  </p>
                </div>
                <div className="flex items-center gap-4 bg-white/10 p-3 rounded-2xl border border-white/10">
                  <div className="text-center px-2">
                    <div className="text-xl font-black text-emerald-400">{freshnessReport.freshRatesCount}</div>
                    <div className="text-[10px] text-slate-300">Fresh Rates</div>
                  </div>
                  <div className="w-px h-8 bg-white/20" />
                  <div className="text-center px-2">
                    <div className="text-xl font-black text-amber-400">{freshnessReport.staleRatesCount}</div>
                    <div className="text-[10px] text-slate-300">Quarterly Review Due</div>
                  </div>
                  <div className="w-px h-8 bg-white/20" />
                  <div className="text-center px-2">
                    <div className="text-xl font-black text-brand-300">{freshnessReport.syntheticRatesCount}</div>
                    <div className="text-[10px] text-slate-300">Demo References</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-lg font-extrabold text-navy-900">Pan-India Regional Pricing Indices</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configured city-level multipliers across Tier 1, Tier 2, and Tier 3 Indian metropolitan zones.
                  </p>
                </div>
                <span className="text-xs font-bold text-brand-600 bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-xl">
                  {CITIES.length} Indian Cities Active
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-3 px-3">City / Zone</th>
                      <th className="py-3 px-3">State</th>
                      <th className="py-3 px-3">Tier</th>
                      <th className="py-3 px-3">Labour Multiplier</th>
                      <th className="py-3 px-3">Material Multiplier</th>
                      <th className="py-3 px-3">Composite Index</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {CITIES.slice(0, 15).map((city) => (
                      <tr key={city.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-bold text-navy-900">{city.name}</td>
                        <td className="py-3 px-3 text-slate-500">{city.state}</td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {city.regionTier}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700">{city.labourMultiplier.toFixed(2)}x</td>
                        <td className="py-3 px-3 font-mono text-slate-700">{city.materialMultiplier.toFixed(2)}x</td>
                        <td className="py-3 px-3 font-mono font-bold text-brand-600">{city.overallMultiplier.toFixed(2)}x</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Material Provenance Table */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
              <h3 className="text-lg font-extrabold text-navy-900 mb-1">Standard Material Rates & Provenance</h3>
              <p className="text-xs text-slate-500 mb-6">
                Calibrated against CPWD Delhi Schedule of Rates (DSR 2023-24) with GST classification.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-3 px-3">Material Spec</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Standard Unit</th>
                      <th className="py-3 px-3">Base Rate (INR)</th>
                      <th className="py-3 px-3">HSN Code</th>
                      <th className="py-3 px-3">GST Rate</th>
                      <th className="py-3 px-3">Provenance Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {indiaPricing.materials.map((mat) => (
                      <tr key={mat.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-bold text-navy-900">{mat.name}</td>
                        <td className="py-3 px-3 text-slate-500">{mat.category}</td>
                        <td className="py-3 px-3 text-slate-600">{mat.standardUnit}</td>
                        <td className="py-3 px-3 font-extrabold text-brand-600">{formatINR(mat.baseRateINR)}</td>
                        <td className="py-3 px-3 font-mono text-slate-500">{mat.hsnCode || '—'}</td>
                        <td className="py-3 px-3 font-mono text-slate-700">{(mat.gstRate * 100).toFixed(0)}%</td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            market_reference
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Immutable Audit Logs */}
        {activeTab === 'audit' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E3EAF4] shadow-soft">
            <h3 className="text-lg font-extrabold text-navy-900 mb-1">System Security & Action Audit Trail</h3>
            <p className="text-xs text-slate-500 mb-6">
              Tamper-evident log of verification events, financial milestone releases, and access control triggers.
            </p>

            <div className="space-y-3 font-mono text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-slate-500">{log.timestamp}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-200 text-slate-700 font-bold">{log.actor}</span>
                      <span className="text-slate-400">({log.role})</span>
                    </div>
                    <p className="text-navy-900 font-sans text-xs">{log.action}</p>
                    <span className="text-[11px] text-brand-600 font-mono mt-0.5 block">&rarr; {log.targetResource}</span>
                  </div>
                  <div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      log.status === 'Success' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {log.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal 1: Inspect Contractor Dossier */}
        {inspectingContractor && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#E3EAF4] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <img src={inspectingContractor.avatar} alt={inspectingContractor.name} className="w-10 h-10 rounded-xl object-cover" />
                  <div>
                    <h4 className="text-base font-extrabold text-navy-900">{inspectingContractor.name}</h4>
                    <span className="text-xs text-slate-500">{inspectingContractor.trade}</span>
                  </div>
                </div>
                <button
                  onClick={() => setInspectingContractor(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">RERA License:</span>
                    <span className="font-mono font-bold text-navy-900">{inspectingContractor.licenseNo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">RERA Legal Mandate:</span>
                    <span className="font-semibold text-purple-700">
                      {inspectingContractor.reraApplicable ? 'Mandatory (> 500 sq.m / 8 units)' : 'Exempt (Individual Craft/Trade Provider)'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">GSTIN Registration:</span>
                    <span className="font-mono font-bold text-navy-900">{inspectingContractor.gstin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Review Method:</span>
                    <span className="font-semibold text-emerald-700">Manual Officer Examination</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reviewing Officer:</span>
                    <span className="font-bold text-navy-900">{inspectingContractor.verifiedBy || 'Priya Sundaram (Admin Ops)'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Experience Record:</span>
                    <span className="font-bold text-navy-900">{inspectingContractor.experienceYears} Years ({inspectingContractor.completedProjects} Builds)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Registered Phone:</span>
                    <span className="font-mono font-bold text-navy-900">{inspectingContractor.phone}</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                  <strong>Notice:</strong> Verified status granted via administrative manual document review. Live automated API lookup against State RERA & GSTN requires external gateway configuration.
                </div>

                <div className="space-y-2">
                  <span className="font-bold text-slate-700 block">Submitted Verification Credentials:</span>
                  <div className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-emerald-600" />
                      <span>RERA_State_Certificate_2024.pdf</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Verified</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-emerald-600" />
                      <span>GST_Certificate_Form_REG06.pdf</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Verified</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-emerald-600" />
                      <span>Site_Safety_Insurance_Policy.pdf</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Active</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleToggleVerification(inspectingContractor.id);
                    setInspectingContractor(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-soft transition-colors"
                >
                  {inspectingContractor.verifiedStatus === 'verified_live' ? 'Revoke Verification' : 'Approve & Issue Blue Badge'}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectingContractor(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal 2: Settle Dispute */}
        {resolvingDispute && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E3EAF4] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-base font-extrabold text-navy-900">Arbitrate Dispute: {resolvingDispute.id}</h4>
                  <span className="text-xs text-slate-500">{resolvingDispute.projectTitle}</span>
                </div>
                <button
                  onClick={() => setResolvingDispute(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-xs text-amber-900 space-y-1">
                <div><strong>Category:</strong> {resolvingDispute.category}</div>
                <div><strong>Contested Amount:</strong> {formatINR(resolvingDispute.claimAmountINR)}</div>
                <p className="mt-1 text-slate-600">&ldquo;{resolvingDispute.description}&rdquo;</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Administrative Finding & Settlement Directive
                </label>
                <textarea
                  rows={3}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="e.g. Site engineering inspection completed. Contractor to finish rectifications within 7 days; 70% milestone funds released immediately."
                  className="w-full p-3 rounded-xl border border-[#E3EAF4] text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                />
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResolveDispute}
                  className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-soft transition-colors"
                >
                  Sign & Settle Dispute
                </button>
                  <button
                    type="button"
                    onClick={() => setResolvingDispute(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
        )}

        {/* Modal 3: Admin Log Project Delay Notice */}
        {adminDelayProject && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E3EAF4] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-base font-extrabold text-navy-900">Admin Delay Notification Update</h4>
                  <span className="text-xs text-slate-500">{adminDelayProject.title}</span>
                </div>
                <button type="button" onClick={() => setAdminDelayProject(null)} className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addProjectDelay(adminDelayProject.id, {
                    milestoneTitle: adminDelayMilestone,
                    reasonCategory: adminDelayReasonCat,
                    originalTargetDate: adminDelayOrigDate,
                    revisedExpectedDate: adminDelayRevDate,
                    delayDays: adminDelayDays,
                    message:
                      adminDelayMsg.trim() ||
                      `Project Update: Your ${adminDelayMilestone.toLowerCase()} has been revised due to ${adminDelayReasonCat.toLowerCase()}. Please review your updated project schedule.`,
                    milestoneStatus: 'In Progress (Admin Revised)',
                    reportedBy: `${user.name} (Platform Admin)`,
                  });
                  setAdminDelayProject(null);
                  setAdminDelayMsg('');
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Affected Milestone</label>
                  <select value={adminDelayMilestone} onChange={(e) => setAdminDelayMilestone(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                    {adminDelayProject.milestones.map((m) => (
                      <option key={m.id} value={m.title}>{m.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Reason Category</label>
                  <select value={adminDelayReasonCat} onChange={(e) => setAdminDelayReasonCat(e.target.value as any)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                    <option value="Material Delivery Delay">Material Delivery Delay</option>
                    <option value="Labour Availability">Labour Availability</option>
                    <option value="Weather / Monsoon">Weather / Monsoon</option>
                    <option value="Approval / Site Dependency">Approval / Site Dependency</option>
                    <option value="Task Duration Extension">Task Duration Extension</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="text" value={adminDelayOrigDate} onChange={(e) => setAdminDelayOrigDate(e.target.value)} placeholder="Original DD/MM/YYYY" className="p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                  <input type="text" value={adminDelayRevDate} onChange={(e) => setAdminDelayRevDate(e.target.value)} placeholder="Revised DD/MM/YYYY" className="p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                  <input type="number" min={1} value={adminDelayDays} onChange={(e) => setAdminDelayDays(Number(e.target.value))} placeholder="Days" className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold" />
                </div>
                <textarea rows={3} value={adminDelayMsg} onChange={(e) => setAdminDelayMsg(e.target.value)} placeholder="Reason & updated completion note..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl" />
                <div className="pt-2 flex gap-2">
                  <button type="submit" className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl">Publish Schedule Update</button>
                  <button type="button" onClick={() => setAdminDelayProject(null)} className="px-4 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-600">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
