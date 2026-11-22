// AI client (Tier 5, JAWARA Pintar) — /api/v1/ai/* (docs/API_CONTRACT.md E12).
// All calls are organization-scoped (X-Organization-Id via api helpers) and
// count against daily quotas enforced server-side by AiQuotaService.
import { api } from "./api";

export interface AiFeatureStatus {
  enabled: boolean;
  remaining_today: number;
  daily_limit: number;
}

export interface AiCapabilities {
  enabled: boolean;
  provider: string;
  features: {
    assistant: AiFeatureStatus;
    rfq_draft: AiFeatureStatus;
    product_description: AiFeatureStatus;
    quotation_comparison: AiFeatureStatus;
  };
}

export interface AiRfqDraftItem {
  name: string;
  quantity: number;
  unit: string;
}

export interface AiRfqDraft {
  title: string;
  description: string | null;
  category_suggestion: string | null;
  items: AiRfqDraftItem[];
}

export interface AiReference {
  type: "product" | "business";
  title: string;
  slug: string;
}

export interface AiChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface QuotationInsight {
  supplier: string;
  highlights: string;
  concerns: string;
}

export interface QuotationAnalysis {
  summary: string;
  insights: QuotationInsight[];
  recommendation: string;
}

export async function fetchAiCapabilities(orgId: string): Promise<AiCapabilities> {
  return (await api.get<{ data: AiCapabilities }>("/ai/capabilities", orgId)).data;
}

export async function draftRfqWithAi(orgId: string, description: string): Promise<AiRfqDraft> {
  return (await api.post<{ data: { draft: AiRfqDraft } }>("/ai/rfq-draft", { description }, orgId))
    .data.draft;
}

export async function describeProductWithAi(
  orgId: string,
  input: { name: string; category?: string; keywords?: string[] }
): Promise<string> {
  return (await api.post<{ data: { description: string } }>("/ai/products/description", input, orgId))
    .data.description;
}

export async function chatWithAssistant(
  orgId: string,
  message: string,
  history: AiChatTurn[]
): Promise<{ reply: string; references: AiReference[] }> {
  return (await api.post<{ data: { reply: string; references: AiReference[] } }>(
    "/ai/assistant/chat",
    { message, history },
    orgId
  )).data;
}

export async function analyzeQuotationsWithAi(
  orgId: string,
  rfqId: string
): Promise<{ analysis: QuotationAnalysis; quotations_compared: number }> {
  return (await api.post<{ data: { analysis: QuotationAnalysis; quotations_compared: number } }>(
    `/ai/rfqs/${rfqId}/quotation-insights`,
    {},
    orgId
  )).data;
}
