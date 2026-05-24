import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

export interface AIAnalysisResult {
  score: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  summary: string;
  findings: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    recommendation: string;
  }>;
}

/**
 * Analyze scan result content using Gemini AI.
 * Falls back to basic parsing when AI is unavailable.
 */
export async function analyzeScanContent(
  fileContent: string,
  fileName: string,
): Promise<AIAnalysisResult> {
  // Try AI analysis first
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      return await aiAnalyze(fileContent, fileName);
    } catch (e) {
      console.error('Gemini AI analysis failed, falling back to basic:', e);
    }
  }

  // Fallback: basic analysis from JSON
  return basicAnalyze(fileContent);
}

async function aiAnalyze(
  fileContent: string,
  fileName: string,
): Promise<AIAnalysisResult> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `You are a security vulnerability analyzer. Analyze the following server diagnostic scan result and provide a structured vulnerability assessment.

File name: ${fileName}

Content:
${fileContent.slice(0, 15000)}

Return ONLY valid JSON (no markdown, no code fences) with this exact structure:
{
  "score": <0-100 overall security score>,
  "critical": <count of critical severity findings>,
  "high": <count of high severity findings>,
  "medium": <count of medium severity findings>,
  "low": <count of low severity findings>,
  "summary": "<2-3 sentence Korean summary of overall security posture>",
  "findings": [
    {
      "title": "<finding title in Korean>",
      "description": "<detailed description in Korean>",
      "severity": "critical|high|medium|low",
      "recommendation": "<remediation advice in Korean>"
    }
  ]
}

Analyze thoroughly. If no vulnerabilities found, return score: 100, all counts 0, and findings as empty array.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
  return JSON.parse(cleaned) as AIAnalysisResult;
}

function basicAnalyze(fileContent: string): AIAnalysisResult {
  try {
    const data = JSON.parse(fileContent);
    const summary = data.summary as Record<string, unknown> | undefined;
    const findingsRaw = (data.findings || []) as Array<Record<string, unknown>>;

    return {
      score: (summary?.score as number) || 0,
      critical: (summary?.critical as number) || 0,
      high: (summary?.high as number) || 0,
      medium: (summary?.medium as number) || 0,
      low: (summary?.low as number) || 0,
      summary: (data.summary?.summary as string) || '분석 완료',
      findings: findingsRaw.map((f) => ({
        title: (f.title as string) || (f.name as string) || '미분류',
        description: (f.description as string) || (f.desc as string) || '',
        severity: (f.severity as 'critical' | 'high' | 'medium' | 'low') || 'medium',
        recommendation: (f.recommendation as string) || (f.remediation as string) || '',
      })),
    };
  } catch {
    return {
      score: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      summary: '분석할 수 없는 파일 형식입니다.',
      findings: [],
    };
  }
}

/**
 * Generate scan/report data from security checklist evaluation results.
 */
export function analyzeChecklistResults(
  items: Array<{
    order: number;
    checkItem: string;
    importance: '상' | '중' | '하';
    checkStandard: string;
    result: 'PASS' | 'FAIL' | 'NA' | null;
  }>,
): {
  score: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  findings: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    recommendation: string;
  }>;
} {
  const failedItems = items.filter((i) => i.result === 'FAIL');

  let critical = 0;
  let high = 0;
  let medium = 0;
  let low = 0;

  const findings = failedItems.map((item) => {
    let severity: 'critical' | 'high' | 'medium' | 'low';
    if (item.importance === '상') {
      severity = 'critical';
      critical++;
    } else if (item.importance === '중') {
      severity = 'high';
      high++;
    } else {
      severity = 'medium';
      low++;
    }

    return {
      title: `[U-${String(item.order).padStart(2, '0')}] ${item.checkItem}`,
      description: item.checkStandard,
      severity,
      recommendation: `${item.checkItem} 항목에 대한 보안 조치가 필요합니다. 점검 기준을 참조하여 설정을 변경하세요.`,
    };
  });

  // Count passed items
  const total = items.filter((i) => i.result !== null).length;
  const passed = items.filter((i) => i.result === 'PASS').length;
  const score = total > 0 ? Math.round((passed / total) * 100) : 0;

  return { score, critical, high, medium, low, findings };
}
