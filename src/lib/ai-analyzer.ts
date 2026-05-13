// ============================================================
// AI 분석 서비스 - OpenRouter API 연동
// 기능: 코드/설정 파일 보안 분석, 취약점 감지, 권고사항 생성
// ============================================================

interface AnalysisResult {
  summary: string
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  score: number
  findings: Array<{
    category: string
    severity: string
    description: string
    recommendation: string
  }>
  recommendations: string[]
}

const SYSTEM_PROMPT = `당신은 시큐리티 감사 전문가입니다. 다음 규칙을 따라 분석하세요:

1. **분석 범위**: 코드 취약점, 보안 설정 문제, 권한 관리 문제, 데이터 보호 문제
2. **출력 형식**: 반드시 JSON 형식으로 응답
3. **언어**: 모든 설명은 한국어로 작성

JSON 구조:
{
  "summary": "전체 분석 요약",
  "riskLevel": "LOW|MEDIUM|HIGH|CRITICAL",
  "score": 0-100 (높을수록 안전),
  "findings": [
    {
      "category": "취약점 카테고리",
      "severity": "CRITICAL|HIGH|MEDIUM|LOW",
      "description": "발견된 문제 설명",
      "recommendation": "해결 방안"
    }
  ],
  "recommendations": ["우선순위별 개선 권고사항"]
}

분석 시 고려할 사항:
- SQL 인젝션, XSS, CSRF 취약점
- 민감한 데이터 노출 가능성
- 인증/권한 관리 문제
- 보안 헤더 설정 여부
- 의존성 라이브러리 보안 취약점 (CWE/CVE)
- 인코딩 및 검증 누락
- 민감 정보 (API 키, 비밀번호) 하드코딩 여부`;

export async function analyzeContent(
  content: string,
  filename?: string
): Promise<AnalysisResult> {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'Audit2MicroSaaS',
      },
      body: JSON.stringify({
        model: 'nvidia/nemotron-nano-12b-v2-vl:free',
        max_tokens: 4096,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: filename
              ? `다음 파일 (${filename})을 보안 관점에서 분석해주세요:\n\n\`\`\`${content.slice(0, 12000)}...[생략]\`\`\``
              : `다음 내용을 보안 관점에서 분석해주세요:\n\n\`\`\`${content.slice(0, 12000)}...\n\`\`\``,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';

    // JSON 파싱 시도 (마크다운 코드 블록 제거)
    let jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*\`/);
    if (!jsonMatch) {
      // 마크다운 없이 직접 JSON일 경우
      jsonMatch = [null, text];
    }

    const jsonString = (jsonMatch?.[1] || text).trim();
    
    try {
      return JSON.parse(jsonString) as AnalysisResult;
    } catch {
      // 파싱 실패 시 기본값 반환
      console.error('AI 분석 결과 파싱 실패:', jsonString);
      return getDefaultAnalysisResult(text, content.length);
    }
  } catch (error) {
    console.error('AI 분석 중 오류:', error);
    throw new Error('분석 서비스 요청에 실패했습니다. 나중에 다시 시도해주세요.');
  }
}

function getDefaultAnalysisResult(placeholder: string, contentLength: number): AnalysisResult {
  return {
    summary: placeholder || '분석 완료',
    riskLevel: 'MEDIUM',
    score: Math.max(30, 85 - (contentLength / 1000)),
    findings: [
      {
        category: '일반 분석',
        severity: 'MEDIUM',
        description: '자동 분석 결과를 참고하세요.',
        recommendation: '중요한 보안 결정을 위해 전문가 검수를 권장합니다.',
      },
    ],
    recommendations: ['AI 응답이 부실할 경우 직접 검토가 필요합니다.'],
  };
}

export default analyzeContent;
