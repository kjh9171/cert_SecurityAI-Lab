import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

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

  // Fallback: basic analysis (supports both JSON and TXT)
  return basicAnalyze(fileContent);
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
${fileContent.slice(0, 15000)}

Analyze thoroughly. Remember, return ONLY the raw JSON output.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
  return JSON.parse(cleaned) as AIAnalysisResult;
}

/**
 * TXT 형식의 진단 결과 파일 파싱
 * 지원 형식:
 * 1. CERT SecuAudit 스크립트 출력 형식 (체크리스트 + GOOD/BAD/N/A)
 * 2. 커스텀 체크리스트 형식 (Checklist X.X + Result : GOOD/BAD/N/A)
 */
function parseTxtResult(fileContent: string): AIAnalysisResult | null {
  const lines = fileContent.split('\n');
  const findings: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    recommendation: string;
  }> = [];

  let totalChecks = 0;
  let passedChecks = 0;
  let failedChecks = 0;
  let naChecks = 0;
  let currentCheckId = '';
  let currentCheckName = '';
  let currentResult = '';
  let currentStandard = '';
  let currentSeverity = '';
  let currentEvidence = '';
  let inCheckSection = false;
  let systemInfo = '';
  let services: string[] = [];

  const sysInfoMatch = fileContent.match(/OS:\s*(.+)/i) || 
                       fileContent.match(/배포판:\s*(.+)/i) ||
                       fileContent.match(/DISTRO_NAME=(.+)/i);
  if (sysInfoMatch) {
    systemInfo = sysInfoMatch[1].trim();
  }

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.includes('ssh:') && !services.includes('openssh')) services.push('openssh');
    if (lower.includes('apache:') && !services.includes('apache')) services.push('apache');
    if (lower.includes('nginx:') && !services.includes('nginx')) services.push('nginx');
    if (lower.includes('mysql:') && !services.includes('mysql')) services.push('mysql');
    if (lower.includes('postgresql:') && !services.includes('postgresql')) services.push('postgresql');
    if (lower.includes('docker:') && !services.includes('docker')) services.push('docker');
    if (lower.includes('php:') && !services.includes('php')) services.push('php');
    if (lower.includes('java:') && !services.includes('java')) services.push('java');
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // 체크리스트 시작 감지 (여러 형식 지원)
    const checklistMatch = line.match(/Checklist\s+([\d.]+)/i) ||
                          line.match(/항목\s+([\w-]+)/i) ||
                          line.match(/\[([\w-]+)\]/);
    
    if (checklistMatch) {
      // 이전 체크 항목 처리
      if (currentCheckId && currentResult) {
        processCheckResult(currentCheckId, currentCheckName, currentResult, currentStandard, currentEvidence, findings, currentSeverity || undefined);
        if (currentResult === 'GOOD' || currentResult === 'PASS' || currentResult.includes('양호')) passedChecks++;
        else if (currentResult === 'BAD' || currentResult === 'FAIL' || currentResult.includes('취약')) failedChecks++;
        else if (currentResult === 'N/A') naChecks++;
        totalChecks++;
      }

      // Strip trailing dots from checklist ID: "1.1." -> "1.1", "1.10." -> "1.10"
      currentCheckId = checklistMatch[1].replace(/\.+$/, '');
      currentCheckName = '';
      currentResult = '';
      currentStandard = '';
      currentSeverity = '';
      currentEvidence = '';
      inCheckSection = true;
      continue;
    }

    // 결과 감지 (여러 형식 지원)
    let resultMatch = line.match(/Result\s*:\s*(GOOD|BAD|N\/A|PASS|FAIL)/i);
    if (!resultMatch) {
      const lineLower = line.toLowerCase();
      if (lineLower.includes('result') && lineLower.includes('good')) resultMatch = ['GOOD', 'GOOD'] as any;
      else if (lineLower.includes('result') && lineLower.includes('bad')) resultMatch = ['BAD', 'BAD'] as any;
      else if (lineLower.includes('result') && lineLower.includes('n/a')) resultMatch = ['N/A', 'N/A'] as any;
      else if (lineLower.includes('result') && lineLower.includes('양호')) resultMatch = ['양호', '양호'] as any;
      else if (lineLower.includes('result') && lineLower.includes('취약')) resultMatch = ['취약', '취약'] as any;
      else if (lineLower.includes('result') && lineLower.includes('해당없음')) resultMatch = ['해당없음', '해당없음'] as any;
    }
    if (!resultMatch) {
      resultMatch = line.match(/checkResult.*?(PASS|FAIL|NA)/i);
    }
    
    if (resultMatch) {
      currentResult = resultMatch[1].toUpperCase();
      if (currentResult === '양호') currentResult = 'GOOD';
      if (currentResult === '취약') currentResult = 'BAD';
      if (currentResult === '해당없음') currentResult = 'N/A';
      continue;
    }

    // 기준 감지
    const standardMatch = line.match(/기준\s*-\s*(.+)/i) ||
                         line.match(/점검 기준\s*:\s*(.+)/i);
    if (standardMatch) {
      currentStandard = standardMatch[1].trim();
      continue;
    }

    // 심각도 감지 (Severity: critical/high/medium/low)
    const severityMatch = line.match(/Severity\s*:\s*(critical|high|medium|low)/i) ||
                          line.match(/심각도\s*:\s*(critical|high|medium|low)/i);
    if (severityMatch) {
      currentSeverity = severityMatch[1].toLowerCase();
      continue;
    }

    // 시스템 정보/증적 수집 (파일 경로 또는 명령어 출력)
    if (inCheckSection) {
      if (line.startsWith('[') && line.endsWith(']')) {
        currentEvidence += line + '\n';
      } else if (line.startsWith('::')) {
        // CentOS Checklist format: :: 기준 - <description>
        // Use this as the standard/description for the check item
        const stdMatch = line.match(/::\s*기준\s*[-:]\s*(.+)/i);
        if (stdMatch) {
          currentStandard = stdMatch[1].trim();
        }
        if (!currentCheckName && currentCheckId) {
          currentCheckName = line.replace(/^::\s*기준\s*[-:]\s*/i, '').trim();
        }
        currentEvidence += line + '\n';
      } else if (line && !line.startsWith('===') && !line.startsWith('---')) {
        if (!currentCheckName && currentCheckId) {
          currentCheckName = line;
        } else if (currentCheckName) {
          currentEvidence += line + '\n';
        }
      }
    }
  }

  // 마지막 체크 항목 처리
  if (currentCheckId && currentResult) {
    processCheckResult(currentCheckId, currentCheckName, currentResult, currentStandard, currentEvidence, findings, currentSeverity || undefined);
    if (currentResult === 'GOOD' || currentResult === 'PASS' || currentResult.includes('양호')) passedChecks++;
    else if (currentResult === 'BAD' || currentResult === 'FAIL' || currentResult.includes('취약')) failedChecks++;
    else if (currentResult === 'N/A') naChecks++;
    totalChecks++;
  }

  if (totalChecks === 0) {
    return null; // 파싱 실패
  }

  const score = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0;

  // 심각도 매핑 (BAD인 항목의 중요도에 따라)
  const critical = findings.filter(f => f.severity === 'critical').length;
  const high = findings.filter(f => f.severity === 'high').length;
  const medium = findings.filter(f => f.severity === 'medium').length;
  const low = findings.filter(f => f.severity === 'low').length;

  return {
    isValid: true,
    errorCode: null,
    errorMessage: null,
    score,
    critical,
    high,
    medium,
    low,
    summary: `보안 진단 결과 분석 완료. 총 ${totalChecks}개 점검 항목 중 ${passedChecks}개 양호, ${failedChecks}개 취약, ${naChecks}개 해당없음.`,
    findings,
  };
}

/**
 * 개별 체크 결과를 findings 배열에 추가
 */
function processCheckResult(
  checkId: string,
  checkName: string,
  result: string,
  standard: string,
  evidence: string,
  findings: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    recommendation: string;
    evidence?: string;
  }>,
  explicitSeverity?: string,
): void {
  if (result === 'BAD' || result === 'FAIL') {
    let severity: 'critical' | 'high' | 'medium' | 'low' = 'medium';

    // Explicit severity from TXT Severity: field takes priority
    if (explicitSeverity) {
      const sevLower = explicitSeverity.toLowerCase();
      if (['critical', 'high', 'medium', 'low'].includes(sevLower)) {
        severity = sevLower as 'critical' | 'high' | 'medium' | 'low';
        const evidenceText = evidence.trim() || `${checkName} 항목이 취약 상태입니다.`;
        findings.push({
          title: `[${checkId}] ${checkName || '점검 항목'}`,
          description: standard || `${checkId} 항목의 보안 설정이 미흡합니다.`,
          severity,
          recommendation: standard || '점검 기준을 참조하여 보안 설정을 변경하세요.',
          evidence: evidenceText,
        });
        return;
      }
    }
    // Parse major.minor version properly (avoid parseFloat truncation: "1.10" -> 1.1)
    const parts = checkId.replace(/\.+$/, '').split('.');
    const major = parseInt(parts[0], 10);
    const minor = parts[1] ? parseInt(parts[1], 10) : 0;
    
    if (major === 1) {
      // 계정관리 섹션 (1.1 ~ 1.10)
      severity = 'high';
    } else if (major === 2 && minor >= 1 && minor <= 5) {
      // 서비스 관리 - su, telnet, ftp, 세션타임아웃
      severity = 'high';
    } else if (major === 2 && minor >= 6) {
      // 서비스 관리 - r-commands, NFS
      severity = 'medium';
    } else if (major === 3 || major === 4) {
      // 파일/디렉토리 관리, 서비스 관리
      severity = 'medium';
    } else if (major >= 5) {
      // 로그 관리
      severity = 'low';
    }

    const evidenceText = evidence.trim() || `${checkName} 항목이 취약 상태입니다.`;

    findings.push({
      title: `[${checkId}] ${checkName || '점검 항목'}`,
      description: standard || `${checkId} 항목의 보안 설정이 미흡합니다.`,
      severity,
      recommendation: standard || '점검 기준을 참조하여 보안 설정을 변경하세요.',
      evidence: evidenceText,
    });
  }
}

export function basicAnalyze(fileContent: string): AIAnalysisResult {
  // 먼저 TXT 형식인지 확인
  if (fileContent.trim().startsWith('{')) {
    // JSON 형식 시도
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

      // Check if it is a result from our dynamic script (which has findings with checkResult)
      const isDynamicScriptResult = Array.isArray(data.findings) && data.findings.some((f: any) => 'checkResult' in f);

      if (isDynamicScriptResult) {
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

      // Traditional format (e.g. test-scan-result.json)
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
        summary: (data.summary?.summary as string) || '분석 완료',
        findings: findingsRaw.map((f) => ({
          title: (f.title as string) || (f.name as string) || '미분류',
          description: (f.description as string) || (f.desc as string) || '',
          severity: (f.severity as 'critical' | 'high' | 'medium' | 'low') || 'medium',
          recommendation: (f.recommendation as string) || (f.remediation as string) || '',
        })),
      };
    } catch {
      // JSON 파싱 실패, TXT 형식으로 시도
    }
  }

  // JSON 배열 형식 시도 (예: [{id,title,severity,result}, ...])
  // diagnostics analyze route passes stored vulnerabilities as a JSON array
  if (fileContent.trim().startsWith('[')) {
    try {
      const items = JSON.parse(fileContent);
      if (Array.isArray(items) && items.length > 0) {
        const failedItems = items.filter((f: any) => {
          const r = (f.result || f.status || '').toString().toUpperCase();
          return r === 'BAD' || r === 'FAIL' || r === 'WARNING' || r === 'CRITICAL';
        });
        const total = items.length;
        const passed = items.filter((f: any) => {
          const r = (f.result || f.status || '').toString().toUpperCase();
          return r === 'GOOD' || r === 'PASS';
        }).length;
        const score = total > 0 ? Math.round((passed / total) * 100) : 100;

        const critical = items.filter((f: any) => {
          const s = (f.severity || '').toString().toUpperCase();
          return s === 'CRITICAL' || s === 'HIGH';
        }).length;
        const high = 0; // folded into critical above for this simple pass
        const medium = items.filter((f: any) => (f.severity || '').toString().toUpperCase() === 'MEDIUM').length;
        const low = items.filter((f: any) => (f.severity || '').toString().toUpperCase() === 'LOW').length;

        return {
          isValid: true,
          errorCode: null,
          errorMessage: null,
          score,
          critical,
          high,
          medium,
          low,
          summary: `진단 결과 분석 완료. 총 ${total}개 항목 중 ${passed}개 양호, ${failedItems.length}개 취약.`,
          findings: failedItems.map((f: any) => ({
            title: f.title || f.checkName || f.name || '점검 항목',
            description: f.description || f.evidence || '',
            severity: (f.severity || 'medium').toLowerCase() as 'critical' | 'high' | 'medium' | 'low',
            recommendation: f.recommendation || f.remediation || '보안 설정 조치 권고',
          })),
        };
      }
    } catch {
      // JSON 배열 파싱 실패, TXT 형식으로 시도
    }
  }

  // TXT 형식 시도
  const txtResult = parseTxtResult(fileContent);
  if (txtResult) {
    return txtResult;
  }

  // 모든 파싱 실패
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
      const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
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
      const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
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
