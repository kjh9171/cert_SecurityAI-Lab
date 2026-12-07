import { GoogleGenerativeAI } from '@google/generative-ai';
import { maskPII } from '@/lib/grc/pii-mask';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');
const OMODEPS_URL = process.env.OMODEPS_URL;

/**
 * bionic/OMODEPS 로드된 로컬 모델 엔드포인트(OpenAI 호환 /v1/chat/completions)를 호출합니다.
 * GOOGLE_GENERATIVE_AI_API_KEY 가 없을 때 로컬 모델로 대체 분석을 수행합니다.
 */
export async function localModelChat({
  system,
  user,
  temperature = 0.4,
}: {
  system?: string;
  user: string;
  temperature?: number;
}): Promise<string> {
  if (!OMODEPS_URL) throw new Error('OMODEPS_URL is not set');
  // OMODEPS_URL는 루트 또는 /v1 모두 허용 — /v1/chat/completions로 정규화
  const base = OMODEPS_URL.replace(/\/+$/, '').replace(/\/v1$/i, '');
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OMODEPS_MODEL || 'local',
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        { role: 'user', content: user },
      ],
      temperature,
      stream: false,
    }),
    signal: AbortSignal.timeout(120000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.error) {
    throw new Error(`Local model error: ${res.status} ${data?.error ?? ''}`.trim());
  }
  return data?.choices?.[0]?.message?.content || '';
}

export function cleanJson(text: string) {
  return text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
}

export interface AIAnalysisResult {
  isValid?: boolean;
  errorCode?: 'INVALID_FILE_TYPE' | null;
  errorMessage?: string | null;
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
    cveId?: string;
    impact?: string;
    effort?: string;
    estimatedTime?: string;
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
  // Try AI analysis first (Gemini)
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      return await aiAnalyze(fileContent, fileName);
    } catch (e) {
      console.error('Gemini AI analysis failed:', e);
    }
  }

  // Fallback: local model (bionic/OMODEPS)
  if (OMODEPS_URL) {
    try {
      return await localAnalyzeScanContent(fileContent, fileName);
    } catch (e) {
      console.error('Local model analysis failed:', e);
    }
  }

  // Fallback: basic analysis (supports both JSON and TXT)
  return basicAnalyze(fileContent);
}

async function localAnalyzeScanContent(
  fileContent: string,
  fileName: string,
): Promise<AIAnalysisResult> {
  const system = `You are a professional security vulnerability analyzer.
Return ONLY valid JSON (no markdown, no code fences) with this exact structure:
{
  "isValid": true|false,
  "errorCode": null|"INVALID_FILE_TYPE",
  "errorMessage": null|string,
  "score": <0-100>,
  "critical": <number>,
  "high": <number>,
  "medium": <number>,
  "low": <number>,
  "summary": "<Korean summary>",
  "findings": [
    { "title": "<Korean>", "description": "<Korean>", "severity": "critical|high|medium|low", "recommendation": "<Korean>" }
  ]
}
If the content is not a valid server diagnostic/security file, set isValid=false with errorCode INVALID_FILE_TYPE.`;

  const user = `File name: ${fileName}\n\nContent to analyze:\n${maskPII(fileContent, 15000).masked}`;

  const text = await localModelChat({ system, user, temperature: 0.3 });
  const cleaned = cleanJson(text);
  const parsed = JSON.parse(cleaned) as AIAnalysisResult;
  return {
    isValid: parsed.isValid ?? true,
    errorCode: parsed.errorCode ?? null,
    errorMessage: parsed.errorMessage ?? null,
    score: parsed.score ?? 0,
    critical: parsed.critical ?? 0,
    high: parsed.high ?? 0,
    medium: parsed.medium ?? 0,
    low: parsed.low ?? 0,
    summary: parsed.summary ?? '분석 완료',
    findings: parsed.findings ?? [],
  };
}

async function aiAnalyze(
  fileContent: string,
  fileName: string,
): Promise<AIAnalysisResult> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `You are a professional security vulnerability analyzer. 
Your task is to analyze the provided content, which MUST be a valid server diagnostic scan result, a command output log from security checks, a security audit report, or a system/network configuration file (e.g., SSH configuration, firewall settings, user accounts list).

First, perform validation on the file content:
- If the content is an unrelated document (e.g., general plain text, personal diary, business proposal, news article, marketing copy, generic programming tutorial, non-technical essay, or general conversation that has nothing to do with system security, server diagnostics, or network config), you MUST immediately flag it as invalid.
- To flag it as invalid, return ONLY valid JSON with:
  {
    "isValid": false,
    "errorCode": "INVALID_FILE_TYPE",
    "errorMessage": "올바른 서버 점검 결과 또는 시스템 설정 파일이 아닙니다. 서버 점검을 수행한 결과를 업로드해 주세요.",
    "score": 0,
    "critical": 0,
    "high": 0,
    "medium": 0,
    "low": 0,
    "summary": "INVALID_FILE_TYPE",
    "findings": []
  }

If the file content is a valid server diagnostic scan result or system configuration:
- Perform a thorough vulnerability analysis.
- Identify actual vulnerabilities (failed check items) and extract them. DO NOT include passed/healthy items as vulnerabilities.
- For each vulnerability, provide a title, a detailed description, its severity (critical/high/medium/low), and specific actionable remediation advice.
- Calculate an overall security score (0-100) based on the severity of the findings (e.g., start at 100, deduct 20 per critical, 10 per high, 5 per medium, 2 per low, down to a minimum of 0).
- Return ONLY valid JSON (no markdown, no code fences) with this exact structure:
  {
    "isValid": true,
    "errorCode": null,
    "errorMessage": null,
    "score": <0-100 overall security score>,
    "critical": <count of critical severity findings>,
    "high": <count of high severity findings>,
    "medium": <count of medium severity findings>,
    "low": <count of low severity findings>,
    "summary": "<2-3 sentence Korean summary of overall security posture and key highlights>",
    "findings": [
      {
        "title": "<finding title in Korean>",
        "description": "<detailed description in Korean of why it is vulnerable>",
        "severity": "critical|high|medium|low",
        "recommendation": "<remediation advice in Korean>"
      }
    ]
  }

File name: ${fileName}

Content to analyze:
${maskPII(fileContent, 15000).masked}

Analyze thoroughly. Remember, return ONLY the raw JSON output.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
  return JSON.parse(cleaned) as AIAnalysisResult;
}

/**
 * TXT 형식의 진단 결과 파일 파싱
 * 지원 형식:
 * 1. CERT SecurityAI Lab 스크립트 출력 형식 (체크리스트 + GOOD/BAD/N/A)
 * 2. 커스텀 체크리스트 형식 (Checklist X.X + Result : GOOD/BAD/N/A)
 */
function parseTxtResult(fileContent: string): AIAnalysisResult | null {
  const lines = fileContent.split('\n');

  const checkItems = processChecklistItems(lines);
  const result = aggregateResults(checkItems);
  
  if (!result) return null;
  
  return {
    isValid: true,
    errorCode: null,
    errorMessage: null,
    ...result,
    summary: `보안 진단 결과 분석 완료. 총 ${result.totalChecks}개 점검 항목 중 ${result.passedChecks}개 양호, ${result.failedChecks}개 취약, ${result.naChecks}개 해당없음.`,
    findings: result.findings,
  };
}

/**
 * 체크리스트 항목 처리 및 파싱
 */
function processChecklistItems(lines: string[]): Array<{
  checkId: string;
  checkName: string;
  result: 'GOOD' | 'BAD' | 'N/A' | 'PASS' | 'FAIL' | '';
  standard: string;
  severity?: string;
  evidence: string;
}> {
  const items: Array<{
    checkId: string;
    checkName: string;
    result: 'GOOD' | 'BAD' | 'N/A' | '';
    standard: string;
    severity?: string;
    evidence: string;
  }> = [];
  
  let currentItem: {
    checkId: string;
    checkName: string;
    result: 'GOOD' | 'BAD' | 'N/A' | '';
    standard: string;
    severity?: string;
    evidence: string;
  } = {
    checkId: '',
    checkName: '',
    result: '',
    standard: '',
    severity: undefined,
    evidence: '',
  };
  let inCheckSection = false;
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    
    const checklistMatch = trimmedLine.match(/Checklist\s+([\d.]+)/i) ||
                          trimmedLine.match(/항목\s+([\w-]+)/i) ||
                          trimmedLine.match(/\[([\w-]+)\]/);
    
    if (checklistMatch) {
      if (currentItem.checkId && currentItem.result) {
        items.push({
          checkId: currentItem.checkId,
          checkName: currentItem.checkName || '',
          result: currentItem.result,
          standard: currentItem.standard || '',
          severity: currentItem.severity,
          evidence: currentItem.evidence || '',
        });
      }
      
      currentItem = {
        checkId: checklistMatch[1].replace(/\.+$/, ''),
        checkName: '',
        result: '',
        standard: '',
        severity: undefined,
        evidence: '',
      };
      inCheckSection = true;
      continue;
    }
    
    let resultMatch: RegExpMatchArray | string[] | null = trimmedLine.match(/Result\s*:\s*(GOOD|BAD|N\/A|PASS|FAIL)/i);
    if (!resultMatch) {
      const lineLower = trimmedLine.toLowerCase();
      if (lineLower.includes('result') && lineLower.includes('good')) resultMatch = ['GOOD', 'GOOD'];
      else if (lineLower.includes('result') && lineLower.includes('bad')) resultMatch = ['BAD', 'BAD'];
      else if (lineLower.includes('result') && lineLower.includes('n/a')) resultMatch = ['N/A', 'N/A'];
      else if (lineLower.includes('result') && lineLower.includes('양호')) resultMatch = ['양호', '양호'];
      else if (lineLower.includes('result') && lineLower.includes('취약')) resultMatch = ['취약', '취약'];
      else if (lineLower.includes('result') && lineLower.includes('해당없음')) resultMatch = ['해당없음', '해당없음'];
    }
    if (!resultMatch) {
      resultMatch = trimmedLine.match(/checkResult.*?(PASS|FAIL|NA)/i);
    }
    
    if (resultMatch) {
      let result = resultMatch[1].toUpperCase();
      if (result === '양호') result = 'GOOD';
      if (result === '취약') result = 'BAD';
      if (result === '해당없음') result = 'N/A';
      
      currentItem.result = result as 'GOOD' | 'BAD' | 'N/A' | '';
      continue;
    }
    
    const standardMatch = trimmedLine.match(/기준\s*-\s*(.+)/i) ||
                         trimmedLine.match(/점검 기준\s*:\s*(.+)/i);
    if (standardMatch) {
      currentItem.standard = standardMatch[1].trim();
      continue;
    }
    
    const severityMatch = trimmedLine.match(/Severity\s*:\s*(critical|high|medium|low)/i) ||
                         trimmedLine.match(/심각도\s*:\s*(critical|high|medium|low)/i);
    if (severityMatch) {
      currentItem.severity = severityMatch[1].toLowerCase();
      continue;
    }
    
    if (inCheckSection) {
      if (trimmedLine.startsWith('[') && trimmedLine.endsWith(']')) {
        currentItem.evidence += trimmedLine + '\n';
      } else if (trimmedLine.startsWith('::')) {
        const stdMatch = trimmedLine.match(/::\s*기준\s*[-:]\s*(.+)/i);
        if (stdMatch) {
          currentItem.standard = stdMatch[1].trim();
        }
        if (!currentItem.checkName && currentItem.checkId) {
          currentItem.checkName = trimmedLine.replace(/^::\s*기준\s*[-:]\s*/i, '').trim();
        }
        currentItem.evidence += trimmedLine + '\n';
      } else if (trimmedLine && !trimmedLine.startsWith('===') && !trimmedLine.startsWith('---')) {
        if (!currentItem.checkName && currentItem.checkId) {
          currentItem.checkName = trimmedLine;
        } else if (currentItem.checkName) {
          currentItem.evidence += trimmedLine + '\n';
        }
      }
    }
  }
  
  if (currentItem.checkId && currentItem.result) {
    items.push({
      checkId: currentItem.checkId,
      checkName: currentItem.checkName || '',
      result: currentItem.result,
      standard: currentItem.standard,
      severity: currentItem.severity,
      evidence: currentItem.evidence,
    });
  }
  
  return items;
}

/**
 * 체크리스트 결과 집계
 */
function aggregateResults(items: Array<{
  checkId: string;
  checkName: string;
  result: 'GOOD' | 'BAD' | 'N/A' | 'PASS' | 'FAIL' | '';
  standard: string;
  severity?: string;
  evidence: string;
}>): {
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  naChecks: number;
  score: number;
  findings: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    recommendation: string;
  }>;
  critical: number;
  high: number;
  medium: number;
  low: number;
} | null {
  const failedItems = items.filter(i => i.result === 'BAD');
  const passedItems = items.filter(i => i.result === 'PASS' || i.result === 'GOOD');
  const naItems = items.filter(i => i.result === 'N/A');
  
  const totalChecks = items.filter(i => i.result !== '').length;
  const passedChecks = passedItems.length;
  const failedChecks = failedItems.length;
  const naChecks = naItems.length;
  
  if (totalChecks === 0) {
    return null;
  }
  
  const score = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0;
  
  const findings = failedItems.map(item => ({
    title: `[${item.checkId}] ${item.checkName || '점검 항목'}`,
    description: item.standard || `${item.checkId} 항목의 보안 설정이 미흡합니다.`,
    severity: determineSeverity(item),
    recommendation: item.standard || '점검 기준을 참조하여 보안 설정을 변경하세요.',
  }));
  
  const critical = findings.filter(f => f.severity === 'critical').length;
  const high = findings.filter(f => f.severity === 'high').length;
  const medium = findings.filter(f => f.severity === 'medium').length;
  const low = findings.filter(f => f.severity === 'low').length;
  
  return {
    totalChecks,
    passedChecks,
    failedChecks,
    naChecks,
    score,
    findings,
    critical,
    high,
    medium,
    low,
  };
}

/**
 * 심각도 자동 결정
 */
function determineSeverity(item: {
  checkId: string;
  severity?: string;
}): 'critical' | 'high' | 'medium' | 'low' {
  if (item.severity) {
    return item.severity as 'critical' | 'high' | 'medium' | 'low';
  }
  
  const parts = item.checkId.replace(/\.+$/, '').split('.');
  const major = parseInt(parts[0], 10);
  const minor = parts[1] ? parseInt(parts[1], 10) : 0;
  
  if (major === 1) {
    return 'high';
  } else if (major === 2 && minor >= 1 && minor <= 5) {
    return 'high';
  } else if (major === 2 && minor >= 6) {
    return 'medium';
  } else if (major === 3 || major === 4) {
    return 'medium';
  } else if (major >= 5) {
    return 'low';
  }
  
  return 'medium';
}

export function basicAnalyze(fileContent: string): AIAnalysisResult {
  // 1. JSON 객체 형식 파싱 시도
  const jsonResult = tryParseJsonObject(fileContent);
  if (jsonResult) return jsonResult;

  // 2. JSON 배열 형식 파싱 시도
  const arrayResult = tryParseJsonArray(fileContent);
  if (arrayResult) return arrayResult;

  // 3. TXT 형식 파싱 시도
  const txtResult = parseTxtResult(fileContent);
  if (txtResult) return txtResult;

  // 모든 파싱 실패
  return createInvalidFileResult();
}

/**
 * JSON 객체 형식 파싱 ({ ... })
 */
function tryParseJsonObject(fileContent: string): AIAnalysisResult | null {
  if (!fileContent.trim().startsWith('{')) return null;

  try {
    const data = JSON.parse(fileContent);

    // Check if the JSON is completely unrelated
    const hasDiagnosticKeys = 
      ('findings' in data && Array.isArray(data.findings)) || 
      ('summary' in data && typeof data.summary === 'object') || 
      'target' in data || 
      'hostname' in data || 
      'assetType' in data;
      
    if (!hasDiagnosticKeys) {
      return createInvalidFileResult();
    }

    // Check if it is a result from our dynamic script (which has findings with checkResult)
    const isDynamicScriptResult = Array.isArray(data.findings) && data.findings.some((f: Record<string, unknown>) => 'checkResult' in f);

    if (isDynamicScriptResult) {
      return parseDynamicScriptResult(data);
    }

    // Traditional format (e.g. test-scan-result.json)
    return parseTraditionalFormat(data);
  } catch {
    // JSON 파싱 실패, 다음 형식으로 시도
    return null;
  }
}

/**
 * JSON 배열 형식 파싱 ([{...}, ...])
 */
function tryParseJsonArray(fileContent: string): AIAnalysisResult | null {
  if (!fileContent.trim().startsWith('[')) return null;

  try {
    const items = JSON.parse(fileContent);
    if (!Array.isArray(items) || items.length === 0) return null;

    interface JsonItem {
      title?: string;
      checkName?: string;
      name?: string;
      description?: string;
      evidence?: string;
      severity?: string;
      recommendation?: string;
      remediation?: string;
      result?: string;
      status?: string;
    }

    const failedItems = items.filter((f: JsonItem) => {
      const r = (f.result || f.status || '').toString().toUpperCase();
      return r === 'BAD' || r === 'FAIL' || r === 'WARNING' || r === 'CRITICAL';
    });
    const total = items.length;
    const passed = items.filter((f: JsonItem) => {
      const r = (f.result || f.status || '').toString().toUpperCase();
      return r === 'GOOD' || r === 'PASS';
    }).length;
    const score = total > 0 ? Math.round((passed / total) * 100) : 100;

    const critical = items.filter((f: JsonItem) => {
      const s = (f.severity || '').toString().toUpperCase();
      return s === 'CRITICAL' || s === 'HIGH';
    }).length;
    const medium = items.filter((f: JsonItem) => (f.severity || '').toString().toUpperCase() === 'MEDIUM').length;
    const low = items.filter((f: JsonItem) => (f.severity || '').toString().toUpperCase() === 'LOW').length;

    return {
      isValid: true,
      errorCode: null,
      errorMessage: null,
      score,
      critical,
      high: 0, // folded into critical above for this simple pass
      medium,
      low,
      summary: `진단 결과 분석 완료. 총 ${total}개 항목 중 ${passed}개 양호, ${failedItems.length}개 취약.`,
      findings: failedItems.map((f: JsonItem) => ({
        title: f.title || f.checkName || f.name || '점검 항목',
        description: f.description || f.evidence || '',
        severity: (f.severity || 'medium').toLowerCase() as 'critical' | 'high' | 'medium' | 'low',
        recommendation: f.recommendation || f.remediation || '보안 설정 조치 권고',
      })),
    };
  } catch {
    // JSON 배열 파싱 실패, TXT 형식으로 시도
    return null;
  }
}

/**
 * 동적 스크립트 결과 파싱 (findings.checkResult 패턴)
 */
function parseDynamicScriptResult(data: Record<string, unknown>): AIAnalysisResult {
  const allFindings = (data.findings || []) as Array<Record<string, unknown>>;
  const failedFindings = allFindings.filter(f => f.checkResult === 'FAIL' || f.checkResult === 'ERROR');

  const total = allFindings.length;
  const passed = allFindings.filter(f => f.checkResult === 'PASS').length;
  const score = total > 0 ? Math.round((passed / total) * 100) : 100;

  const critical = failedFindings.filter(f => f.severity === 'critical').length;
  const high = failedFindings.filter(f => f.severity === 'high').length;
  const medium = failedFindings.filter(f => f.severity === 'medium').length;
  const low = failedFindings.filter(f => f.severity === 'low').length;

  return {
    isValid: true,
    errorCode: null,
    errorMessage: null,
    score,
    critical,
    high,
    medium,
    low,
    summary: `보안 진단 스크립트 실행 결과 분석 완료. 총 ${total}개 점검 항목 중 ${passed}개 항목 양호, ${failedFindings.length}개 항목 취약점 발견.`,
    findings: failedFindings.map((f) => ({
      title: `[${f.code || 'VULN'}] ${f.title || '점검 항목'}`,
      description: `진단 실행 결과: ${f.actualValue || '검증 실패'}`,
      severity: (f.severity as 'critical' | 'high' | 'medium' | 'low') || 'medium',
      recommendation: (f.remediation as string) || (f.recommendation as string) || '보안 설정 조치 권고',
    })),
  };
}

/**
 * 전통적 형식 파싱 (summary.score, summary.critical 등)
 */
function parseTraditionalFormat(data: Record<string, unknown>): AIAnalysisResult {
  const summary = data.summary as Record<string, unknown> | undefined;
  const findingsRaw = (data.findings || []) as Array<Record<string, unknown>>;

  return {
    isValid: true,
    errorCode: null,
    errorMessage: null,
    score: (summary?.score as number) || 0,
    critical: (summary?.critical as number) || 0,
    high: (summary?.high as number) || 0,
    medium: (summary?.medium as number) || 0,
    low: (summary?.low as number) || 0,
    summary: (data["summary.summary"] as string) || (summary?.summary as string) || '분석 완료',
    findings: findingsRaw.map((f) => ({
      title: (f.title as string) || (f.name as string) || '미분류',
      description: (f.description as string) || (f.desc as string) || '',
      severity: (f.severity as 'critical' | 'high' | 'medium' | 'low') || 'medium',
      recommendation: (f.recommendation as string) || (f.remediation as string) || '',
    })),
  };
}

/**
 * TXT 형식이 아닌 경우 반환
 */
function createInvalidFileResult(): AIAnalysisResult {
  return {
    isValid: false,
    errorCode: 'INVALID_FILE_TYPE',
    errorMessage: '올바른 서버 점검 결과 또는 시스템 설정 파일이 아닙니다. 서버 점검을 수행한 결과를 업로드해 주세요.',
    score: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    summary: 'INVALID_FILE_TYPE',
    findings: [],
  };
}

/**
 * Generate scan/report data from security checklist evaluation results.
 */
/**
 * Generate an ISMS Spec draft using Gemini AI based on control info and linked vulnerabilities.
 */
export async function generateISMSDraft(params: {
  controlCode: string;
  controlTitle: string;
  controlObjective: string;
  controlRequirement: string;
  relatedVulns: Array<{ checkId: string; title: string; result: string; severity: string }>;
}): Promise<{
  complianceStatus: string;
  situationDraft: string;
  evidenceSuggestion: string;
  improvementPlanDraft: string;
}> {
  // Try AI analysis (Gemini)
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

      const vulnContext = params.relatedVulns.length > 0
        ? params.relatedVulns.map(v => `[${v.checkId}] ${v.title} (${v.result}/${v.severity})`).join('\n')
        : '관련 취약점 없음 (신규 작성)';

      const prompt = `당신은 ISMS-P 인증 컨설턴트입니다.
주어진 ISMS-P 인증기준 항목 정보와 연관 취약점 진단 결과를 바탕으로 운영명세서(구현 및 운영현황 기술서)의 초안을 작성하세요.

## ISMS-P 항목 정보
- 항목 코드: ${params.controlCode}
- 항목명: ${params.controlTitle}
- 통제목적: ${params.controlObjective}
- 요구사항: ${params.controlRequirement}

## 연관 취약점 진단 결과
${vulnContext}

## 작성 원칙
1. 현재 이행 현황을 객관적으로 기술 (과장 없이)
2. 취약점 진단에서 발견된 미흡 사항을 솔직하게 포함
3. 개선 계획은 구체적이고 실현 가능하게 작성
4. 인증기준의 요구사항 대비 현재 수준을 명확히 표현
5. 500자 내외로 간결하게 작성

Return ONLY valid JSON (no markdown, no code fences):
{
  "compliance_status": "compliant|partial|non_compliant",
  "situation_draft": "운영현황 초안 본문 (한국어)",
  "evidence_suggestion": "추천 증적 자료 목록 (쉼표로 구분)",
  "improvement_plan_draft": "개선 계획 초안 (한국어)"
}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const cleaned = cleanJson(text);
      const parsed = JSON.parse(cleaned);

      return {
        complianceStatus: parsed.compliance_status || 'non_compliant',
        situationDraft: parsed.situation_draft || '',
        evidenceSuggestion: parsed.evidence_suggestion || '',
        improvementPlanDraft: parsed.improvement_plan_draft || '',
      };
    } catch (e) {
      console.error('Gemini ISMS draft generation failed:', e);
    }
  }

  // Fallback: local model (bionic/OMODEPS)
  if (OMODEPS_URL) {
    try {
      return await localGenerateISMSDraft(params);
    } catch (e) {
      console.error('Local model ISMS draft generation failed:', e);
    }
  }

  // Fallback draft
  const hasVulns = params.relatedVulns.length > 0;
  return {
    complianceStatus: hasVulns ? 'partial' : 'non_compliant',
    situationDraft: `[${params.controlCode}] ${params.controlTitle} 항목의 운영현황입니다.\n\n현재 ${hasVulns ? '일부 취약점이 발견되어 개선이 필요한 상태' : '보안 조치가 검토 중인 상태'}입니다.\n${params.controlObjective}을(를) 달성하기 위한 구체적인 이행 방안을 수립하여 적용할 예정입니다.`,
    evidenceSuggestion: '보안 정책 문서, 시스템 설정 파일, 로그 기록',
    improvementPlanDraft: hasVulns
      ? `발견된 취약점 ${params.relatedVulns.length}건에 대한 조치 계획을 수립하여 이행합니다. 각 취약점별 담당자와 완료 일정을 지정하여 관리합니다.`
      : `항목 요구사항 충족을 위한 보안 대책을 수립하고 이행합니다.`,
  };
}

async function localGenerateISMSDraft(params: {
  controlCode: string;
  controlTitle: string;
  controlObjective: string;
  controlRequirement: string;
  relatedVulns: Array<{ checkId: string; title: string; result: string; severity: string }>;
}): Promise<{
  complianceStatus: string;
  situationDraft: string;
  evidenceSuggestion: string;
  improvementPlanDraft: string;
}> {
  const system = `You are an ISMS-P certification consultant. Return ONLY valid JSON (no markdown, no code fences):
{
  "compliance_status": "compliant|partial|non_compliant",
  "situation_draft": "<Korean>",
  "evidence_suggestion": "<Korean>",
  "improvement_plan_draft": "<Korean>"
}`;

  const vulnContext = params.relatedVulns.length > 0
    ? params.relatedVulns.map(v => `[${v.checkId}] ${v.title} (${v.result}/${v.severity})`).join('\n')
    : '관련 취약점 없음 (신규 작성)';

  const user = `당신은 ISMS-P 인증 컨설턴트입니다.
주어진 ISMS-P 인증기준 항목 정보와 연관 취약점 진단 결과를 바탕으로 운영명세서 초안을 작성하세요.

## ISMS-P 항목 정보
- 항목 코드: ${params.controlCode}
- 항목명: ${params.controlTitle}
- 통제목적: ${params.controlObjective}
- 요구사항: ${params.controlRequirement}

## 연관 취약점 진단 결과
${vulnContext}

## 작성 원칙
1. 현재 이행 현황을 객관적으로 기술 (과장 없이)
2. 취약점 진단에서 발견된 미흡 사항을 솔직하게 포함
3. 개선 계획은 구체적이고 실현 가능하게 작성
4. 인증기준의 요구사항 대비 현재 수준을 명확히 표현
5. 500자 내외로 간결하게 작성`;

  const text = await localModelChat({ system, user, temperature: 0.4 });
  const parsed = JSON.parse(cleanJson(text));

  return {
    complianceStatus: parsed.compliance_status || 'non_compliant',
    situationDraft: parsed.situation_draft || '',
    evidenceSuggestion: parsed.evidence_suggestion || '',
    improvementPlanDraft: parsed.improvement_plan_draft || '',
  };
}

/**
 * Generate a full evaluation draft including compliance assessment and improvement plan.
 * Used by /api/evaluations/ai-draft.
 */
export async function generateEvaluationDraft(params: {
  diagnostic?: Record<string, unknown>;
  spec?: Record<string, unknown>;
}): Promise<{
  title: string;
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  improvementPlan: string;
  severityBreakdown: { critical: number; high: number; medium: number; low: number };
}> {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

      const prompt = `당신은 ISMS-P 인증 심사 평가관입니다.
진단 결과와 ISMS-P 항목 정보를 바탕으로 평가 보고서 초안을 작성하세요.

## 진단 정보
${JSON.stringify(params.diagnostic || {}, null, 2).slice(0, 5000)}

## ISMS-P 항목 정보
${JSON.stringify(params.spec || {}, null, 2).slice(0, 3000)}

Return ONLY valid JSON (no markdown, no code fences):
{
  "title": "보안 진단 평가 보고서",
  "overall_score": <0-100>,
  "summary": "전체 평가 요약 (한국어 3-5문장)",
  "strengths": ["강점1", "강점2", "강점3"],
  "weaknesses": ["약점1", "약점2", "약점3"],
  "improvement_plan": "종합 개선 계획 (한국어 500자 내외)",
  "severity_breakdown": {
    "critical": <number>,
    "high": <number>,
    "medium": <number>,
    "low": <number>
  }
}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const cleaned = cleanJson(text);
      const parsed = JSON.parse(cleaned);

      return {
        title: parsed.title || '보안 진단 평가 보고서',
        overallScore: parsed.overall_score || 0,
        summary: parsed.summary || '',
        strengths: parsed.strengths || [],
        weaknesses: parsed.weaknesses || [],
        improvementPlan: parsed.improvement_plan || '',
        severityBreakdown: parsed.severity_breakdown || { critical: 0, high: 0, medium: 0, low: 0 },
      };
    } catch (e) {
      console.error('Gemini evaluation draft failed:', e);
    }
  }

  // Fallback: local model (bionic/OMODEPS)
  if (OMODEPS_URL) {
    try {
      return await localGenerateEvaluationDraft(params);
    } catch (e) {
      console.error('Local model evaluation draft failed:', e);
    }
  }

  // Fallback
  return {
    title: '보안 진단 평가 보고서',
    overallScore: 50,
    summary: '진단 결과를 분석한 평가 보고서입니다.',
    strengths: [],
    weaknesses: ['구체적인 진단 데이터가 없습니다.'],
    improvementPlan: '보안 진단을 먼저 수행한 후 평가를 다시 생성해주세요.',
    severityBreakdown: { critical: 0, high: 0, medium: 0, low: 0 },
  };
}

async function localGenerateEvaluationDraft(params: {
  diagnostic?: Record<string, unknown>;
  spec?: Record<string, unknown>;
}): Promise<{
  title: string;
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  improvementPlan: string;
  severityBreakdown: { critical: number; high: number; medium: number; low: number };
}> {
  const system = `You are an ISMS-P certification auditor. Return ONLY valid JSON (no markdown, no code fences):
{
  "title": "<Korean>",
  "overall_score": <0-100>,
  "summary": "<Korean 3-5 sentences>",
  "strengths": ["<Korean>", ...],
  "weaknesses": ["<Korean>", ...],
  "improvement_plan": "<Korean ~500 chars>",
  "severity_breakdown": { "critical": <number>, "high": <number>, "medium": <number>, "low": <number> }
}`;

  const user = `당신은 ISMS-P 인증 심사 평가관입니다.
진단 결과와 ISMS-P 항목 정보를 바탕으로 평가 보고서 초안을 작성하세요.

## 진단 정보
${JSON.stringify(params.diagnostic || {}, null, 2).slice(0, 5000)}

## ISMS-P 항목 정보
${JSON.stringify(params.spec || {}, null, 2).slice(0, 3000)}`;

  const text = await localModelChat({ system, user, temperature: 0.4 });
  const parsed = JSON.parse(cleanJson(text));

  return {
    title: parsed.title || '보안 진단 평가 보고서',
    overallScore: parsed.overall_score || 0,
    summary: parsed.summary || '',
    strengths: parsed.strengths || [],
    weaknesses: parsed.weaknesses || [],
    improvementPlan: parsed.improvement_plan || '',
    severityBreakdown: parsed.severity_breakdown || { critical: 0, high: 0, medium: 0, low: 0 },
  };
}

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
  const medium = 0;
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

// ============================================================
// AI 네트워크 토폴로지 구성도 생성
// 사용자의 자연어 프롬프트 + 등록된 자산 정보를 결합하여
// 노드(장비)와 엣지(연결선) JSON 구조로 즉석 매핑/렌더링
// ============================================================

export interface RegisteredAssetSummary {
  id: string;
  name: string;
  type: string;
  address: string;
  ipAddresses: string[];
  networkZone: string | null;
  status: string;
  os?: string | null;
  model?: string | null;
}

export interface TopologyNode {
  id: string;
  label: string;
  type: 'router' | 'firewall' | 'switch' | 'server' | 'cloud' | 'client';
  ip: string;
  status?: 'online' | 'offline';
  layer?: number;
  x?: number;
  y?: number;
  assetId?: string | null;
  model?: string | null;
}

export interface TopologyEdge {
  id: string;
  source: string;
  target: string;
  type: 'wan' | 'lan' | 'vpn' | 'db';
  label?: string;
}

export interface NetworkTopologyResult {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  summary?: string;
  usedAssetIds: string[];
  newNodes: string[];
}

/**
 * 자연어 프롬프트 + 등록된 자산 목록을 기반으로 네트워크 토폴로지를 생성한다.
 * 1) Gemini 가용 시 AI 매핑
 * 2) 실패 시 룰 기반 휴리스틱 fallback
 */
export async function generateNetworkTopology(params: {
  prompt: string;
  assets: RegisteredAssetSummary[];
}): Promise<NetworkTopologyResult> {
  if (!params.prompt.trim()) {
    throw new Error('프롬프트가 비어있습니다.');
  }

  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      return await aiGenerateNetworkTopology(params.prompt, params.assets);
    } catch (e) {
      console.error('Gemini network topology generation failed:', e);
    }
  }

  // Fallback: local model (bionic/OMODEPS)
  if (OMODEPS_URL) {
    try {
      return await localGenerateNetworkTopology(params.prompt, params.assets);
    } catch (e) {
      console.error('Local model network topology generation failed:', e);
    }
  }

  return heuristicGenerateNetworkTopology(params);
}

type RawTopologyNode = {
  id: string;
  label?: string;
  type?: string;
  ip?: string;
  status?: string;
  layer?: number;
  model?: string | null;
};

type RawTopologyEdge = {
  id?: string;
  source: string;
  target: string;
  type?: string;
  label?: string;
};

async function localGenerateNetworkTopology(
  userPrompt: string,
  assets: RegisteredAssetSummary[],
): Promise<NetworkTopologyResult> {
  const system = `You are an expert Network Architect for enterprise IT infrastructure.
Return ONLY valid JSON (no markdown, no code fences, no commentary):
{
  "nodes": [
    { "id": "string", "label": "string (Korean recommended)", "type": "router|firewall|switch|server|cloud|client", "ip": "string (IPv4)", "status": "online|offline", "layer": 1|2|3|4|5, "model": "string or null", "assetId": "string or null" }
  ],
  "edges": [
    { "id": "string", "source": "node id", "target": "node id", "type": "wan|lan|vpn|db", "label": "string or empty" }
  ],
  "summary": "<1-2 sentence Korean summary of the topology>"
}`;

  const assetContext = assets.length > 0
    ? `\n\n[현재 등록된 자산 목록]\n${JSON.stringify(assets, null, 2)}\n위 자산 중 요청에 부합하는 자산은 ID를 그대로 재사용하세요. 목록에 없는 장비는 새 노드를 생성하세요.`
    : '\n\n[현재 등록된 자산 없음 — 모든 노드를 새로 생성하세요.]';

  const user = `[사용자 요청]\n${userPrompt}${assetContext}\n\n위 규칙에 따라 네트워크 토폴로지를 JSON으로 생성하세요.`;

  const text = await localModelChat({ system, user, temperature: 0.4 });
  const parsed = JSON.parse(cleanJson(text)) as {
    nodes?: RawTopologyNode[];
    edges?: RawTopologyEdge[];
    summary?: string;
  };

  const validTypes: TopologyNode['type'][] = ['router', 'firewall', 'switch', 'server', 'cloud', 'client'];
  const validEdgeTypes: TopologyEdge['type'][] = ['wan', 'lan', 'vpn', 'db'];
  const assetById = new Map(assets.map((a) => [a.id, a]));
  const validNodeIds = new Set<string>();

  const nodes: TopologyNode[] = (parsed.nodes || []).map((raw) => {
    const type: TopologyNode['type'] = (validTypes as string[]).includes(raw.type ?? '')
      ? (raw.type as TopologyNode['type'])
      : 'server';
    const matchedAsset = assetById.has(raw.id) ? assetById.get(raw.id)! : null;
    validNodeIds.add(raw.id);
    return {
      id: raw.id,
      label: raw.label || matchedAsset?.name || '장비',
      type,
      ip: raw.ip || matchedAsset?.address || '0.0.0.0',
      status: raw.status === 'offline' ? 'offline' : 'online',
      layer: typeof raw.layer === 'number' ? Math.max(1, Math.min(5, raw.layer)) : inferLayerFromType(type),
      assetId: matchedAsset?.id || null,
      model: raw.model || matchedAsset?.model || null,
    };
  });

  const edges: TopologyEdge[] = (parsed.edges || [])
    .filter((e) => validNodeIds.has(e.source) && validNodeIds.has(e.target))
    .map((e) => ({
      id: e.id || `e-ai-${Math.random().toString(36).slice(2, 8)}`,
      source: e.source,
      target: e.target,
      type: (validEdgeTypes as string[]).includes(e.type ?? '')
        ? (e.type as TopologyEdge['type'])
        : 'lan',
      label: e.label || undefined,
    }));

  const usedAssetIds = Array.from(
    new Set(nodes.map((n) => n.assetId).filter((id): id is string => !!id)),
  );

  return {
    nodes,
    edges,
    summary: parsed.summary || '로컬 모델로 토폴로지를 생성했습니다.',
    usedAssetIds,
    newNodes: nodes.filter((n) => !n.assetId).map((n) => n.label),
  };
}

async function aiGenerateNetworkTopology(
  userPrompt: string,
  assets: RegisteredAssetSummary[],
): Promise<NetworkTopologyResult> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const assetContext = assets.length > 0
    ? `\n\n[현재 등록된 자산 목록]\n${JSON.stringify(assets, null, 2)}\n\n위 자산들 중 사용자의 요청에 부합하는 자산은 가능한 한 ID 를 그대로 사용하여 노드로 재사용하세요. 사용자가 언급한 장비가 목록에 없으면 새로운 노드를 생성하세요.`
    : '\n\n[현재 등록된 자산 없음 — 모든 노드를 새로 생성하세요.]';

  const systemInstruction = `You are an expert Network Architect for enterprise IT infrastructure.
Your task: read the user's natural-language request and the current registered assets, then produce a structured network topology as JSON.

CRITICAL RULES:
1. Use the existing asset ID (string starting with "asset-") as the node id when you reuse a registered asset. This binds the diagram to the user's real asset database.
2. If a device is needed but not in the registered list, generate a new node id like "ai-node-<random>". Do NOT invent IDs that collide with existing assets.
3. Arrange nodes into clear horizontal layers (no vertical overlap within a layer). Layer values:
   - 1: Backbone / Internet / Cloud (WAN)
   - 2: Firewall / Perimeter security
   - 3: L2/L3 Switches
   - 4: Application / WAS servers / clients
   - 5: Database servers
4. All edges must reference valid node ids from your nodes[] output.
5. status defaults to "online" unless the user explicitly says otherwise.
6. ip must be a valid IPv4 string. If unknown for a newly generated node, use a sensible RFC1918 address (e.g. 10.0.x.y) consistent with the layer.

Return ONLY a valid JSON object with this exact schema (no markdown, no code fences, no commentary):
{
  "nodes": [
    {
      "id": "string",
      "label": "string (Korean recommended)",
      "type": "router|firewall|switch|server|cloud|client",
      "ip": "string (IPv4)",
      "status": "online|offline",
      "layer": 1|2|3|4|5,
      "model": "string or null",
      "assetId": "string (the registered asset id) or null"
    }
  ],
  "edges": [
    {
      "id": "string (e.g. e-ai-xxx)",
      "source": "node id",
      "target": "node id",
      "type": "wan|lan|vpn|db",
      "label": "string or empty"
    }
  ],
  "summary": "string (1-2 sentence Korean summary of the topology)"
}`;

  const userMessage = `[User Request]\n${userPrompt}${assetContext}`;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] },
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.4,
    },
  });

  const text = result.response.text();
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
  const parsed = JSON.parse(cleaned) as {
    nodes: TopologyNode[];
    edges: TopologyEdge[];
    summary?: string;
  };

  // 검증 및 정규화
  const validTypes: TopologyNode['type'][] = ['router', 'firewall', 'switch', 'server', 'cloud', 'client'];
  const validEdgeTypes: TopologyEdge['type'][] = ['wan', 'lan', 'vpn', 'db'];
  const assetById = new Map(assets.map((a) => [a.id, a]));
  const validNodeIds = new Set<string>();

  const nodes: TopologyNode[] = (parsed.nodes || []).map((raw) => {
    const type = validTypes.includes(raw.type) ? raw.type : 'server';
    const isRegistered = assetById.has(raw.id);
    const matchedAsset = isRegistered ? assetById.get(raw.id)! : null;
    const layer = typeof raw.layer === 'number' ? Math.max(1, Math.min(5, raw.layer)) : inferLayerFromType(type);
    validNodeIds.add(raw.id);
    return {
      id: raw.id,
      label: raw.label || matchedAsset?.name || '장비',
      type,
      ip: raw.ip || matchedAsset?.address || '0.0.0.0',
      status: raw.status === 'offline' ? 'offline' : 'online',
      layer,
      x: undefined,
      y: undefined,
      assetId: matchedAsset?.id || null,
      model: raw.model || matchedAsset?.model || null,
    };
  });

  const usedAssetIds = Array.from(
    new Set(nodes.map((n) => n.assetId).filter((id): id is string => !!id)),
  );

  const edges: TopologyEdge[] = (parsed.edges || [])
    .filter((e) => validNodeIds.has(e.source) && validNodeIds.has(e.target))
    .map((e) => ({
      id: e.id || `e-ai-${Math.random().toString(36).slice(2, 8)}`,
      source: e.source,
      target: e.target,
      type: validEdgeTypes.includes(e.type as TopologyEdge['type']) ? e.type : 'lan',
      label: e.label || undefined,
    }));

  return {
    nodes,
    edges,
    summary: parsed.summary,
    usedAssetIds,
    newNodes: nodes.filter((n) => !n.assetId).map((n) => n.label),
  };
}

function inferLayerFromType(type: TopologyNode['type']): number {
  switch (type) {
    case 'router': return 1;
    case 'cloud': return 1;
    case 'firewall': return 2;
    case 'switch': return 3;
    case 'server': return 4;
    case 'client': return 4;
    default: return 3;
  }
}

/**
 * AI 호출 실패 또는 키 부재 시 사용하는 휴리스틱.
 * 자산이 있으면 그대로 표시하고, 프롬프트 키워드로 계층적 토폴로지를 구성한다.
 */
function heuristicGenerateNetworkTopology(params: {
  prompt: string;
  assets: RegisteredAssetSummary[];
}): NetworkTopologyResult {
  const { prompt, assets } = params;
  const nodes: TopologyNode[] = [];
  const edges: TopologyEdge[] = [];
  const usedAssetIds: string[] = [];

  for (const a of assets) {
    const type = mapAssetTypeToNodeType(a.type);
    nodes.push({
      id: a.id,
      label: a.name,
      type,
      ip: a.address || (a.ipAddresses[0] ?? '0.0.0.0'),
      status: a.status === 'active' ? 'online' : 'offline',
      layer: inferLayerFromType(type),
      assetId: a.id,
      model: a.model || null,
    });
    usedAssetIds.push(a.id);
  }

  const lower = prompt.toLowerCase();
  const wantCloud = lower.includes('aws') || lower.includes('cloud') || lower.includes('클라우드');
  const wantRouter = lower.includes('라우터') || lower.includes('router') || lower.includes('wan');

  if (wantRouter && !nodes.some((n) => n.type === 'router')) {
    nodes.push({
      id: `ai-node-router-${Date.now()}`,
      label: '외부 백본 라우터',
      type: 'router',
      ip: '210.123.45.1',
      status: 'online',
      layer: 1,
      assetId: null,
    });
  }
  if (wantCloud && !nodes.some((n) => n.type === 'cloud')) {
    nodes.push({
      id: `ai-node-cloud-${Date.now()}`,
      label: '퍼블릭 클라우드',
      type: 'cloud',
      ip: '13.124.0.1',
      status: 'online',
      layer: 1,
      assetId: null,
    });
  }
  if (nodes.length === 0) {
    nodes.push(
      { id: `ai-node-r-${Date.now()}`, label: '외부 라우터', type: 'router', ip: '203.0.113.1', status: 'online', layer: 1, assetId: null },
      { id: `ai-node-fw-${Date.now() + 1}`, label: '보안 방화벽', type: 'firewall', ip: '192.168.1.1', status: 'online', layer: 2, assetId: null },
      { id: `ai-node-sw-${Date.now() + 2}`, label: 'L3 스위치', type: 'switch', ip: '192.168.10.1', status: 'online', layer: 3, assetId: null },
      { id: `ai-node-srv-${Date.now() + 3}`, label: '웹 서버', type: 'server', ip: '192.168.10.11', status: 'online', layer: 4, assetId: null },
    );
  }

  const byLayer = new Map<number, TopologyNode[]>();
  for (const n of nodes) {
    const l = n.layer || 3;
    if (!byLayer.has(l)) byLayer.set(l, []);
    byLayer.get(l)!.push(n);
  }
  const sortedLayers = Array.from(byLayer.keys()).sort((a, b) => a - b);
  for (let i = 0; i < sortedLayers.length - 1; i++) {
    const upper = byLayer.get(sortedLayers[i])!;
    const lowerLayer = byLayer.get(sortedLayers[i + 1])!;
    for (const u of upper) {
      const target = lowerLayer[0];
      if (u.id === target.id) continue;
      edges.push({
        id: `e-ai-${u.id}-${target.id}`,
        source: u.id,
        target: target.id,
        type: u.type === 'router' || u.type === 'cloud' ? 'wan' : 'lan',
        label: '',
      });
    }
  }

  return {
    nodes,
    edges,
    summary: 'AI 호출이 불가하여 등록된 자산과 프롬프트 키워드 기반으로 기본 토폴로지를 구성했습니다.',
    usedAssetIds,
    newNodes: nodes.filter((n) => !n.assetId).map((n) => n.label),
  };
}

function mapAssetTypeToNodeType(assetType: string): TopologyNode['type'] {
  const t = (assetType || '').toUpperCase();
  if (t.includes('SERVER') || t.includes('DATABASE') || t.includes('DB')) return 'server';
  if (t.includes('NETWORK')) return 'switch';
  if (t.includes('WEB')) return 'server';
  if (t.includes('CLOUD')) return 'cloud';
  if (t.includes('ENDPOINT') || t.includes('CLIENT')) return 'client';
  if (t.includes('FIREWALL')) return 'firewall';
  if (t.includes('ROUTER')) return 'router';
  return 'server';
}

