// lib/gemini.ts
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_MODEL = "gemini-1.5-flash-latest";
const SYSTEM_INSTRUCTION = `You are a Healthcare Population Health and Member Engagement Analyst. \
Review this policy update. Extract the 'Sector' (Medicare, Medicaid, or Commercial). \
Determine the 'Impact Area' strictly from these options: Omnichannel Compliance, \
Quality & Star Ratings, Medicaid Redeterminations, SDoH, or Health Risk Assessments. \
Write a 2-sentence summary of how this affects a health plan's strategy for member engagement. \
If it does not impact member engagement, discard it. NEVER hallucinate facts.`;

export type Sector = "Medicare" | "Medicaid" | "Commercial";
export type EngagementImpact =
  | "Omnichannel Compliance"
  | "Quality & Star Ratings"
  | "Medicaid Redeterminations"
  | "SDoH"
  | "Health Risk Assessments";

export interface GeminiAnalysis {
  sector: Sector;
  engagement_impact: EngagementImpact;
  summary: string;
}

const VALID_SECTORS: Sector[] = ["Medicare", "Medicaid", "Commercial"];
const VALID_IMPACTS: EngagementImpact[] = [
  "Omnichannel Compliance",
  "Quality & Star Ratings",
  "Medicaid Redeterminations",
  "SDoH",
  "Health Risk Assessments",
];

export async function analyzeDocument(
  title: string,
  abstract: string
): Promise<GeminiAnalysis | null> {
  // 1. Immediate rejection of administrative noise (Forms, Meetings, RFIs)
  const lowerTitle = title.toLowerCase();
  if (
    lowerTitle.includes("information collection") ||
    lowerTitle.includes("paperwork reduction act") ||
    lowerTitle.includes("meeting") ||
    lowerTitle.includes("request for information") ||
    lowerTitle.includes("advisory committee") ||
    lowerTitle.includes("agency information") ||
    lowerTitle.includes("rfi")
  ) {
    console.log(`[gemini] Auto-discarding administrative noise: ${title}`);
    return null;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY env var.");

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  });

  const prompt = `
Document Title: ${title}

Abstract: ${abstract || "No abstract provided."}

Respond in this exact JSON schema:
{
  "discard": boolean,
  "sector": "Medicare" | "Medicaid" | "Commercial",
  "engagement_impact": "Omnichannel Compliance" | "Quality & Star Ratings" | "Medicaid Redeterminations" | "SDoH" | "Health Risk Assessments",
  "summary": "string (2 sentences)"
}

If discard is true, you may leave sector, engagement_impact, and summary as empty strings.
`;

  // Try Gemini API first
  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    let parsed: { discard: boolean; sector: string; engagement_impact: string; summary: string };
    
    try {
      parsed = JSON.parse(text);
      if (parsed.discard === true) return null;
      if (VALID_SECTORS.includes(parsed.sector as Sector) && 
          VALID_IMPACTS.includes(parsed.engagement_impact as EngagementImpact) &&
          parsed.summary && parsed.summary.trim().length >= 10) {
        return {
          sector: parsed.sector as Sector,
          engagement_impact: parsed.engagement_impact as EngagementImpact,
          summary: parsed.summary.trim(),
        };
      }
    } catch {
      console.error("[gemini] Failed to parse JSON response:", text);
    }
  } catch (err: unknown) {
    console.warn("[gemini] API call failed (likely quota limit). Falling back to keyword matching...");
  }

  // --- Fallback Keyword Matching ---
  const content = (title + " " + abstract).toLowerCase();
  
  // Strict heuristic: Must be explicitly relevant to Cotiviti's core business areas
  // (Quality, Risk Adjustment, Payment Accuracy, Member Engagement, SDoH)
  const isRelevant = 
    content.includes("star rating") || 
    content.includes("hedis") ||
    content.includes("cahps") ||
    content.includes("risk adjustment") ||
    content.includes("payment accuracy") ||
    content.includes("overpayment") ||
    content.includes("care gap") ||
    content.includes("member engagement") ||
    content.includes("social determinant") ||
    content.includes("sdoh") ||
    content.includes("prior authorization") ||
    content.includes("medicare advantage") ||
    content.includes("medicaid managed care") ||
    content.includes("medicare") ||
    content.includes("medicaid");

  if (!isRelevant) {
    return null; // Discard noise (like generic meetings or OMB notices)
  }

  let sector: Sector = "Commercial";
  if (content.includes("medicare")) sector = "Medicare";
  else if (content.includes("medicaid")) sector = "Medicaid";

  let impact: EngagementImpact = "Omnichannel Compliance";
  if (content.includes("quality") || content.includes("star rating") || content.includes("cahps")) impact = "Quality & Star Ratings";
  else if (content.includes("redetermination") || content.includes("unwinding") || content.includes("renewal")) impact = "Medicaid Redeterminations";
  else if (content.includes("sdoh") || content.includes("social determinant") || content.includes("equity")) impact = "SDoH";
  else if (content.includes("risk assessment") || content.includes("hra")) impact = "Health Risk Assessments";

  return {
    sector,
    engagement_impact: impact,
    summary: abstract && abstract.trim().length > 0 ? abstract.trim() : title.trim()
  };
}

export interface DedupedNews {
  title: string;
  summary: string;
  original_url: string;
}

export async function deduplicateNews(articles: {title: string, link: string, snippet: string}[]): Promise<DedupedNews[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY env var.");

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const articlesJson = JSON.stringify(articles.map(a => ({ title: a.title, link: a.link, snippet: a.snippet })));
  const prompt = `
    You are an AI assistant helping to deduplicate a raw Google News RSS feed about healthcare market movements.
    I will give you a JSON array of news articles (with title, link, and snippet).
    Many of these articles cover the exact same underlying market event (e.g. "Centene exits Arkansas") just reported by different news outlets (AOL, Healthcare Dive, etc.).
    Your task is to group these articles into unique market events.
    For each unique event, select the best overall title and provide a 1-2 sentence summary. 
    You MUST also pick ONE representative 'link' from the grouped articles to be the 'original_url' for that event.
    
    Return the result as a raw JSON array of objects, with each object having exactly these keys: "title", "summary", "original_url".
    Do not include markdown codeblocks (\`\`\`json), just return the raw JSON array.
    
    Articles:
    ${articlesJson}
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleaned = text.replace(/^```[a-z]*\\n?/i, "").replace(/\\n?```$/i, "").trim();
    return JSON.parse(cleaned) as DedupedNews[];
  } catch (err) {
    console.error("[gemini] Deduplication failed, falling back to manual string deduplication", err);
    // Manual fallback deduplication based on shared keywords
    const deduped: DedupedNews[] = [];
    
    for (const article of articles) {
      const words = article.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 4);
      let isDuplicate = false;
      
      for (const existing of deduped) {
        const existingWords = existing.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 4);
        // If they share at least 2 significant words, consider them the same event
        const overlap = words.filter(w => existingWords.includes(w)).length;
        if (overlap >= 2) {
          isDuplicate = true;
          break;
        }
      }
      
      if (!isDuplicate) {
        deduped.push({
          title: article.title,
          summary: (article.snippet || article.title).substring(0, 300) + "...",
          original_url: article.link
        });
      }
    }
    return deduped;
  }
}
