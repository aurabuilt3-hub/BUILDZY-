import { GoogleGenAI } from '@google/genai';

export interface ScopeExtractionInput {
  userPrompt: string;
  projectCity?: string;
  estimatedAreaSqFt?: number;
  qualityTier?: 'Basic' | 'Standard' | 'Premium';
}

export interface ScopeClarificationQuestion {
  id: string;
  question: string;
  context: string;
  options: string[];
  defaultChoice: string;
}

export interface StructuredScopeResult {
  detectedCategory: 'New Construction' | 'Home Renovation' | 'Room Improvement' | 'Civil Maintenance';
  projectTitle: string;
  recommendedAreaSqFt: number;
  recommendedTier: 'Basic' | 'Standard' | 'Premium';
  inclusions: string[];
  exclusions: string[];
  unresolvedDecisions: string[];
  targetedQuestions: ScopeClarificationQuestion[];
  isAiGenerated: boolean;
  modelIdentifier: string;
}

export interface AiServiceHealth {
  status: 'operational' | 'fallback_mode';
  provider: 'gemini' | 'deterministic_rules';
  model: string;
  hasApiKey: boolean;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export interface ChatProjectContext {
  title?: string;
  category?: string;
  cityName?: string;
  locality?: string;
  builtUpAreaSqFt?: number;
  floorConfigLabel?: string;
  floorCount?: number;
  tier?: string;
  estimatedBudgetINR?: number;
  estimatedDurationDays?: number;
}

export interface ChatRequestInput {
  message: string;
  history?: ChatHistoryTurn[];
  projectContext?: ChatProjectContext;
}

export interface ChatResponseResult {
  reply: string;
  isAiGenerated: boolean;
  provider: 'gemini' | 'deterministic_fallback';
  modelIdentifier: string;
  hasApiKey: boolean;
  fallbackReason?: 'missing_api_key' | 'timeout' | 'rate_limit' | 'api_error';
  suggestedActions?: { label: string; route: string }[];
}

export function generateDeterministicChatReply(input: ChatRequestInput): Omit<ChatResponseResult, 'hasApiKey' | 'fallbackReason'> {
  const msg = (input.message || '').toLowerCase();
  const ctx = input.projectContext;
  const ctxHeader = ctx?.builtUpAreaSqFt
    ? `Based on your configured Buildzy project (**${ctx.title || ctx.category || 'Home Project'}** — ${ctx.builtUpAreaSqFt.toLocaleString('en-IN')} sq. ft.${ctx.floorConfigLabel ? `, ${ctx.floorConfigLabel}` : ''}${ctx.cityName ? ` in ${ctx.cityName}${ctx.locality ? ` (${ctx.locality})` : ''}` : ''}):\n\n`
    : '';

  if (msg.includes('cost') || msg.includes('budget') || msg.includes('price') || msg.includes('rate') || msg.includes('estimate') || msg.includes('₹')) {
    const area = ctx?.builtUpAreaSqFt || 2000;
    const approxStdTotal = ctx?.estimatedBudgetINR || Math.round(area * 2150 * 1.265);
    return {
      reply:
        `${ctxHeader}Buildzy calculates indicative Indian construction estimates strictly from deterministic regional benchmarks (never invented rates):\n` +
        `• **Basic Tier:** Base rate ₹1,550/sq. ft. (M20 RCC, standard vitrified tiles ₹50/sq. ft., Tractor emulsion).\n` +
        `• **Standard Tier:** Base rate ₹2,150/sq. ft. (Fe-500D steel, M25 RCC, Kajaria tiles, Jaquar fittings, Royale emulsion).\n` +
        `• **Premium Tier:** Base rate ₹3,150/sq. ft. (Fe-550D steel, Kohler fixtures, 800x1600 GVT/marble, Royale Aspira).\n` +
        `• **Pro / Luxury Tier:** Base rate ₹4,500/sq. ft. (German UPVC, automation prep, imported finishes).\n\n` +
        `For ${area.toLocaleString('en-IN')} sq. ft.${ctx?.cityName ? ` in ${ctx.cityName}` : ''}, the indicative Standard benchmark including ~3.5% architectural fee, 5% contingency, and 18% GST estimate is around **₹${approxStdTotal.toLocaleString('en-IN')}**. Note: Actual costs depend on site inspection and contractor quotations in **/compare**.`,
      isAiGenerated: false,
      provider: 'deterministic_fallback',
      modelIdentifier: 'buildzy_domain_assistant_v1',
      suggestedActions: [
        { label: 'Plan & Calculate Budget', route: '/plan-project' },
        { label: 'Compare Tier Specs', route: '/compare' },
      ],
    };
  }

  if (msg.includes('material') || msg.includes('cement') || msg.includes('steel') || msg.includes('brick') || msg.includes('sand') || msg.includes('tmt') || msg.includes('aac')) {
    const area = ctx?.builtUpAreaSqFt || 2000;
    const cementBags = Math.round(area * 0.4 * 1.07);
    const steelKg = Math.round(area * 3.85 * 1.07);
    return {
      reply:
        `${ctxHeader}Standard Indian residential material thumb-rules (calibrated for ~${area.toLocaleString('en-IN')} sq. ft. with 7% site wastage):\n` +
        `• **Cement (OPC 53 / PPC, 50 kg bags):** ~0.40 bags/sq. ft. (~${cementBags.toLocaleString('en-IN')} bags total). Indicative rate: ₹360–₹385/bag.\n` +
        `• **TMT Rebar Steel (Fe-500D/550D):** ~3.85 kg/sq. ft. for G+1 (~${steelKg.toLocaleString('en-IN')} kg). Coastal builds like Visakhapatnam benefit from CRS corrosion-resistant steel.\n` +
        `• **M-Sand / River Sand:** ~1.80 cu. ft./sq. ft. & **20mm/10mm Aggregate:** ~1.35 cu. ft./sq. ft.\n` +
        `• **Masonry:** Red clay bricks (~9.5 bricks/sq. ft. for 9" wall) or 600x200mm AAC lightweight blocks.\n` +
        `⚠️ Structural steel bar-bending schedules (BBS) must always be certified by a licensed structural engineer.`,
      isAiGenerated: false,
      provider: 'deterministic_fallback',
      modelIdentifier: 'buildzy_domain_assistant_v1',
      suggestedActions: [{ label: 'Open Trade Calculators', route: '/plan-project?step=3' }],
    };
  }

  if (msg.includes('time') || msg.includes('duration') || msg.includes('delay') || msg.includes('milestone') || msg.includes('cure') || msg.includes('curing')) {
    return {
      reply:
        `${ctxHeader}Buildzy's Critical-Path Method (CPM) engine models realistic residential construction sequences:\n` +
        `• A new home construction uses **13 milestones**: Site Preparation -> Excavation -> Foundation -> Plinth Work -> RCC Columns & Beams -> Slab Work -> Brickwork/Blockwork -> Plastering -> Electrical & Plumbing -> Flooring & Tiling -> Painting & Finishing -> Final Inspection -> Handover.\n` +
        `• Mandatory **water curing buffers** (14 days for RCC roof slabs, 10 days for plaster) are built into the schedule.\n` +
        `• Renovations & kitchen remodels use shorter category-specific milestones (5–8 stages).\n` +
        `• **Delay Updates:** When material supply or weather shifts a target date, your contractor logs a Delay Notification in your Project Workspace showing Original Target Date, Revised Expected Date, and Reason. All dates are indicative references, not guaranteed deadlines.`,
      isAiGenerated: false,
      provider: 'deterministic_fallback',
      modelIdentifier: 'buildzy_domain_assistant_v1',
      suggestedActions: [{ label: 'View My Project Workspace', route: '/dashboard' }],
    };
  }

  if (msg.includes('contractor') || msg.includes('vizag') || msg.includes('visakhapatnam') || msg.includes('compare') || msg.includes('profile')) {
    return {
      reply:
        `${ctxHeader}On Buildzy, you can filter **Contractors & Specialists** by city (including **Visakhapatnam** localities like MVP Colony, Madhurawada, Rushikonda, and Seethammadhara) and work category.\n` +
        `• Open **View Full Profile** on any card in **/professionals** to check areas served, work portfolio, GST/RERA notes, and sample quotes (all showcase profiles are clearly marked as demonstration data).\n` +
        `• Use **/compare** to compare total quotes, labour vs material charges, explicit exclusions, warranties, and Basic vs Standard vs Premium vs Pro/Luxury specifications side by side.`,
      isAiGenerated: false,
      provider: 'deterministic_fallback',
      modelIdentifier: 'buildzy_domain_assistant_v1',
      suggestedActions: [
        { label: 'Discover Visakhapatnam Pros', route: '/professionals?city=Visakhapatnam' },
        { label: 'Compare Quotes & Tiers', route: '/compare' },
      ],
    };
  }

  return {
    reply:
      `${ctxHeader}I'm the **Buildzy Project Assistant**! I can help you plan your Indian home construction or renovation workflow without inventing unverified prices or bookings.\n\n` +
      `Ask me about:\n` +
      `• Cost estimates in ₹ (` +
      (ctx?.cityName || 'Visakhapatnam, Hyderabad, Bengaluru, Mumbai') +
      ` regional benchmarks)\n` +
      `• Basic vs Standard vs Premium vs Pro/Luxury specification differences\n` +
      `• Cement, Fe-550D steel, AAC blocks & M-sand calculations\n` +
      `• Floor configurations (G, G+1, G+2, Basement) & CPM duration estimates\n` +
      `• Finding Visakhapatnam contractors or tracking project milestones & delays.`,
    isAiGenerated: false,
    provider: 'deterministic_fallback',
    modelIdentifier: 'buildzy_domain_assistant_v1',
    suggestedActions: [
      { label: 'Plan Project', route: '/plan-project' },
      { label: 'Find Contractors', route: '/professionals' },
    ],
  };
}

// Fallback rule-based interpreter
export function getDeterministicScope(input: ScopeExtractionInput): StructuredScopeResult {
  const prompt = (input.userPrompt || '').toLowerCase();

  let detectedCategory: StructuredScopeResult['detectedCategory'] = 'New Construction';
  let defaultArea = input.estimatedAreaSqFt || 2000;
  let defaultTier = input.qualityTier || 'Standard';

  if (prompt.includes('kitchen') || prompt.includes('bathroom') || prompt.includes('terrace') || prompt.includes('balcony')) {
    detectedCategory = 'Room Improvement';
    defaultArea = input.estimatedAreaSqFt || 600;
  } else if (prompt.includes('renovat') || prompt.includes('remodel') || prompt.includes('overhaul')) {
    detectedCategory = 'Home Renovation';
    defaultArea = input.estimatedAreaSqFt || 1400;
  } else if (prompt.includes('repair') || prompt.includes('leak') || prompt.includes('maintenance') || prompt.includes('crack')) {
    detectedCategory = 'Civil Maintenance';
    defaultArea = input.estimatedAreaSqFt || 300;
  }

  if (prompt.includes('luxury') || prompt.includes('premium') || prompt.includes('high end')) {
    defaultTier = 'Premium';
  } else if (prompt.includes('budget') || prompt.includes('economy') || prompt.includes('low cost')) {
    defaultTier = 'Basic';
  }

  const areaMatch = prompt.match(/(\d{3,5})\s*(?:sq|sqft|sq\s*ft|square\s*feet)/);
  if (areaMatch && areaMatch[1]) {
    const parsed = parseInt(areaMatch[1], 10);
    if (parsed >= 100 && parsed <= 25000) {
      defaultArea = parsed;
    }
  }

  return {
    detectedCategory,
    projectTitle: `${defaultTier} ${detectedCategory} (${defaultArea} sq. ft)`,
    recommendedAreaSqFt: defaultArea,
    recommendedTier: defaultTier,
    inclusions: [
      'Site layout demarcation and structural RCC superstructure',
      'Class-A brick masonry / AAC blocks with sand-faced plastering',
      'Concealed electrical conduits and CPVC/UPVC sanitary plumbing rough-in',
      '14-day mandatory concrete curing water protocol',
    ],
    exclusions: [
      'Municipal sanction scrutiny fees and electricity board grid tie-in fees',
      'Movable loose furniture and decorative soft furnishings',
      'Borewell drilling beyond plot boundary plinth',
    ],
    unresolvedDecisions: [
      'Selection between Red Clay Kiln Bricks vs. AAC lightweight blocks',
      'Epoxy vs. cementitious grout waterproofing for sanitary zones',
    ],
    targetedQuestions: [
      {
        id: 'q-soil',
        question: 'Has a soil-bearing capacity or structural foundation test been conducted on the site?',
        context: 'Affects foundation depth, RCC pile requirements, and initial civil contingency.',
        options: ['Yes, geotechnical report available', 'No, standard shallow footing assumed', 'Site is rocky / hard strata'],
        defaultChoice: 'No, standard shallow footing assumed',
      },
      {
        id: 'q-materials-handling',
        question: 'Is heavy cement/steel transit truck access permitted directly up to the plot boundary?',
        context: 'Manual double-handling by beldars increases labour expenditure if roads are narrow.',
        options: ['Direct road access (Transit mixer allowed)', 'Narrow road (Manual trolley carry required)', 'Restricted municipal entry hours'],
        defaultChoice: 'Direct road access (Transit mixer allowed)',
      },
    ],
    isAiGenerated: false,
    modelIdentifier: 'deterministic_rule_engine_v1',
  };
}

export class GeminiScopeInterpreter {
  private apiKey: string | undefined;
  private modelName: string;
  private timeoutMs: number;
  private generateFn?: (params: any) => Promise<{ text?: string }>;

  constructor(
    apiKey?: string,
    modelName: string = 'gemini-2.5-flash',
    options?: { timeoutMs?: number; generateFn?: (params: any) => Promise<{ text?: string }> }
  ) {
    this.apiKey = apiKey || process.env.GEMINI_API_KEY;
    this.modelName = process.env.GEMINI_MODEL || modelName;
    this.timeoutMs = options?.timeoutMs ?? 12000;
    this.generateFn = options?.generateFn;
  }

  private async runWithTimeout<T>(promise: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('REQUEST_TIMEOUT')), this.timeoutMs);
    });
    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  getHealth(): AiServiceHealth {
    const hasKey = Boolean(this.apiKey && this.apiKey.trim().length > 5);
    return {
      status: hasKey ? 'operational' : 'fallback_mode',
      provider: hasKey ? 'gemini' : 'deterministic_rules',
      model: this.modelName,
      hasApiKey: hasKey,
    };
  }

  /**
   * Safe natural language scope interpreter using Gemini GenAI SDK.
   * If API key is missing or model fails, gracefully falls back to deterministic rule engine.
   */
  async interpretScope(input: ScopeExtractionInput): Promise<StructuredScopeResult> {
    if (!this.apiKey || this.apiKey.trim().length < 5) {
      return getDeterministicScope(input);
    }

    try {
      const ai = new GoogleGenAI({ apiKey: this.apiKey });
      const systemInstruction = `You are Buildzy's expert Indian Construction & Renovation Estimator.
Extract and classify the user's project requirements into strict, verified JSON without hallucinating rates or engineering guarantees.
DO NOT calculate monetary totals or final INR prices; only extract scope, dimensions, quality tier, inclusions, exclusions, and targeted clarification questions.
JSON response format:
{
  "detectedCategory": "New Construction" | "Home Renovation" | "Room Improvement" | "Civil Maintenance",
  "projectTitle": string,
  "recommendedAreaSqFt": number,
  "recommendedTier": "Basic" | "Standard" | "Premium",
  "inclusions": string[],
  "exclusions": string[],
  "unresolvedDecisions": string[],
  "targetedQuestions": [
    {
      "id": string,
      "question": string,
      "context": string,
      "options": string[],
      "defaultChoice": string
    }
  ]
}`;

      const userContent = `User Requirement: "${input.userPrompt}"
City Hint: ${input.projectCity || 'Not specified'}
Area Hint: ${input.estimatedAreaSqFt ? input.estimatedAreaSqFt + ' sq ft' : 'Not specified'}
Tier Hint: ${input.qualityTier || 'Not specified'}`;

      const response = await ai.models.generateContent({
        model: this.modelName,
        contents: [userContent],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const responseText = response.text?.trim();
      if (!responseText) {
        return getDeterministicScope(input);
      }

      const parsed = JSON.parse(responseText);

      // Validate parsed fields
      const validCategories = ['New Construction', 'Home Renovation', 'Room Improvement', 'Civil Maintenance'];
      const validTiers = ['Basic', 'Standard', 'Premium'];

      const detectedCategory = validCategories.includes(parsed.detectedCategory)
        ? parsed.detectedCategory
        : 'New Construction';

      const recommendedTier = validTiers.includes(parsed.recommendedTier)
        ? parsed.recommendedTier
        : 'Standard';

      const recommendedAreaSqFt = typeof parsed.recommendedAreaSqFt === 'number' && parsed.recommendedAreaSqFt > 50
        ? parsed.recommendedAreaSqFt
        : (input.estimatedAreaSqFt || 1800);

      return {
        detectedCategory,
        projectTitle: parsed.projectTitle || `${recommendedTier} ${detectedCategory} (${recommendedAreaSqFt} sq. ft)`,
        recommendedAreaSqFt,
        recommendedTier,
        inclusions: Array.isArray(parsed.inclusions) ? parsed.inclusions : [],
        exclusions: Array.isArray(parsed.exclusions) ? parsed.exclusions : [],
        unresolvedDecisions: Array.isArray(parsed.unresolvedDecisions) ? parsed.unresolvedDecisions : [],
        targetedQuestions: Array.isArray(parsed.targetedQuestions) ? parsed.targetedQuestions : [],
        isAiGenerated: true,
        modelIdentifier: this.modelName,
      };
    } catch (err) {
      console.warn('Gemini API call returned error or timeout, falling back to deterministic rules:', (err as Error).message);
      return getDeterministicScope(input);
    }
  }

  /**
   * Multi-turn Buildzy domain assistant powered by Gemini with strict grounding,
   * project context support, timeout guard, rate-limit handling, and honest fallback status.
   */
  async chatWithAssistant(input: ChatRequestInput): Promise<ChatResponseResult> {
    const cleanMessage = (input.message || '').trim();
    if (!cleanMessage) {
      throw new Error('EMPTY_MESSAGE');
    }

    const hasKey = Boolean(this.apiKey && this.apiKey.trim().length > 5);
    if (!hasKey && !this.generateFn) {
      const fallback = generateDeterministicChatReply(input);
      return {
        ...fallback,
        hasApiKey: false,
        fallbackReason: 'missing_api_key',
      };
    }

    const ctx = input.projectContext;
    const contextSummary = ctx
      ? `\nActive Homeowner Project Configuration (Read-Only Reference — Use if relevant):\n- Project Title: ${ctx.title || 'Not named'}\n- Category: ${ctx.category || 'Not selected'}\n- Location: ${ctx.cityName || 'India'}${ctx.locality ? `, Locality: ${ctx.locality}` : ''}\n- Floors: ${ctx.floorConfigLabel || (ctx.floorCount ? `${ctx.floorCount} floor(s)` : 'Not specified')}\n- Built-Up Area: ${ctx.builtUpAreaSqFt ? `${ctx.builtUpAreaSqFt.toLocaleString('en-IN')} sq. ft.` : 'Not specified'}\n- Selected Quality Tier: ${ctx.tier || 'Standard'}\n- Indicative Benchmark Budget: ${ctx.estimatedBudgetINR ? `₹${ctx.estimatedBudgetINR.toLocaleString('en-IN')}` : 'Not calculated'}`
      : '\nNo specific project is currently configured in context.';

    const systemInstruction = `You are Buildzy AI Assistant, an India-first residential construction, renovation, materials, and project management advisor.
Buildzy Knowledge:
- Buildzy helps Indian homeowners plan projects (/plan-project), review project summaries (/project-summary), discover contractors (/professionals), compare quotes and specification tiers (/compare), book individual home services (/services), and manage active builds/milestones (/dashboard).
- Areas & Units: Always use Indian Rupees (₹ with Indian grouping like ₹12,50,000), square feet (sq. ft.), 50kg cement bags, kg/tonnes for TMT Fe-500D/550D steel, CFT for sand/aggregate, bricks/AAC blocks, and Indian date format DD/MM/YYYY.
- Supported Floors: Ground Floor, G+1, G+2, G+3, G+4, Basement + Ground, Basement + G+1, or Custom floor areas.
- Specifications: Basic (₹1,550/sq.ft base), Standard (₹2,150/sq.ft base), Premium (₹3,150/sq.ft base), Pro/Luxury (₹4,500/sq.ft base).

Strict Rules:
1. NEVER invent live contractor prices, supplier inventory, or guarantee exact market rates. Clarify that benchmark numbers are indicative and final prices require site inspection & contractor quotations.
2. NEVER claim a booking, milestone approval, or payment succeeded.
3. Keep answers clear, concise, practical, and directly relevant to Indian homeowners.${contextSummary}`;

    const history = Array.isArray(input.history) ? input.history.slice(-8) : [];
    const contents = [
      ...history.map((h) => ({
        role: h.role === 'model' ? 'model' : 'user',
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: cleanMessage }] },
    ];

    try {
      let response: { text?: string };
      if (this.generateFn) {
        response = await this.runWithTimeout(
          this.generateFn({
            model: this.modelName,
            contents,
            config: { systemInstruction, temperature: 0.3 },
          })
        );
      } else {
        const ai = new GoogleGenAI({ apiKey: this.apiKey! });
        response = await this.runWithTimeout(
          ai.models.generateContent({
            model: this.modelName,
            contents,
            config: { systemInstruction, temperature: 0.3 },
          })
        );
      }

      const replyText = response?.text?.trim();
      if (!replyText) {
        const fallback = generateDeterministicChatReply(input);
        return {
          ...fallback,
          hasApiKey: hasKey,
          fallbackReason: 'api_error',
        };
      }

      return {
        reply: replyText,
        isAiGenerated: true,
        provider: 'gemini',
        modelIdentifier: this.modelName,
        hasApiKey: hasKey,
      };
    } catch (err) {
      const msg = (err as Error)?.message || '';
      const fallbackReason = msg === 'REQUEST_TIMEOUT'
        ? 'timeout'
        : msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate')
        ? 'rate_limit'
        : 'api_error';
      console.warn(`Buildzy Gemini chat fallback (${fallbackReason}):`, msg);
      const fallback = generateDeterministicChatReply(input);
      return {
        ...fallback,
        hasApiKey: hasKey,
        fallbackReason,
      };
    }
  }
}
