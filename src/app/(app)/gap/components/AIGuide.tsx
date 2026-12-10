'use client';

import React, { useState, useCallback } from 'react';
import { Sparkles, RotateCw, FileText, Lightbulb, AlertCircle } from 'lucide-react';
import type { ComplianceItem, W1HTemplate } from './types';

interface AIGuideProps {
  selectedItem: ComplianceItem | null;
  onInsertTemplate: (template: string) => void;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
}

const SYSTEM_PROMPT = `너는 최고의 대한민국 ISMS-P 인증 심사원이자 정보보호 전문 수석 컨설턴트이다. 사용자가 입력하는 통제 요건에 맞추어 실제 심사에서 단번에 패스할 수 있는 실질적인 '5W1H 운영현황 구성안'과 필수 구비용 '증적 보존 항목 리스트'를 친절하고 격조 높은 한글로 작성해다오.

응답 형식:
1. 먼저 5W1H 각 요소를 명확히 구분하여 제시
2. 그 다음 실제 기업 문서에 바로 복붙 가능한 완성된 문단 제공
3. 마지막으로 필요한 증적 자료 목록 제시`;

const FALLBACK_TEMPLATE: W1HTemplate = {
  who: '정보보호 책임부서 지정 실무자',
  when: '반기 1회 이상 혹은 조직 개편 직후 수시',
  where: '사내 보안 관리 KMS 또는 정보자산 관리대장',
  what: '해당 통제항목 관련 시스템 및 프로세스 점검',
  why: '법적 컴플라이언스 요구사항 충족 및 보안 수준 유지',
  how: '점검 체크리스트에 의거하여 이행 현황을 기록하고 경영진 승인 절차를 완료',
  evidenceFiles: [
    '[증적]_상반기_정기점검_결과보고서.pdf',
    '[증적]_운영현황_작성자료.pdf',
    '[증적]_업무인수인계_자산이관_기안문서.pdf',
  ],
};

async function exponentialBackoffFetch(
  url: string,
  options: RequestInit,
  maxRetries = 3
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetch(url, options);
    if (res.ok || res.status < 500) return res;

    if (attempt < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 8000);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  return fetch(url, options);
}

function generateFallbackResponse(code: string, title: string, description: string): string {
  const safeCode = code.replace(/\./g, '_');
  return `## [AI 추천] ${title} (${code}) 통제 실무 가이드

### 5W1H 프레임워크
- **누가:** ${FALLBACK_TEMPLATE.who}
- **언제:** ${FALLBACK_TEMPLATE.when}
- **어디서:** ${FALLBACK_TEMPLATE.where}
- **무엇을:** ${title} 관련 시스템 및 프로세스 점검
- **왜:** ${FALLBACK_TEMPLATE.why}
- **어떻게:** ${FALLBACK_TEMPLATE.how}

### 바로 사용 가능한 5W1H 통합 문단
> 정보보호 담당자는 ${FALLBACK_TEMPLATE.when}에 ${FALLBACK_TEMPLATE.where}에서 ${title}에 대한 점검을 수행한다. 이는 ${FALLBACK_TEMPLATE.why}을 위함이며, ${FALLBACK_TEMPLATE.how}.

### 필수 증적자료 파일 목록
1. \`[증적]_${safeCode}_상반기_정기점검_결과보고서.pdf\`
2. \`[증적]_${safeCode}_운영현황_작성자료.pdf\`
3. \`[증적]_${safeCode}_${safeCode}_업무인수인계_자산이관_기안문서.pdf\`

### 통제 요구사항 참고
> ${description || '별도 요구사항 없음'}

---
*참고: AI 서버 연결이 원활하지 않아 기본 가이드가 제공되었습니다. API 키가 설정되면 더 정밀한 컨설팅을 받으실 수 있습니다.*`;
}

export function AIGuide({ selectedItem, onInsertTemplate, showToast }: AIGuideProps) {
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiResponse, setAiResponse] = useState('');

  const generateAIRecommendation = useCallback(async () => {
    if (!selectedItem) return;
    setAiGenerating(true);
    try {
      const userQuery = `통제항목 번호: ${selectedItem.code}\n항목 제목: ${selectedItem.title}\n요구사항: ${selectedItem.description || selectedItem.requirement || ''}\n\n이 기준에 대하여 실제 기업들이 반드시 작성해야 하는 구체적이고 바로 복사해서 쓸 수 있는 5W1H 텍스트(누가, 언제, 어디서, 무엇을, 왜, 어떻게) 예시를 작성해줘. 그리고 추가적으로 반드시 보관해야 할 증적용 PDF파일 이름 예시도 2~3개 추천해줘.`;

      const res = await exponentialBackoffFetch('/api/ai/gap-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt: SYSTEM_PROMPT,
          userQuery,
        }),
      }, 3);

      if (res.ok) {
        const data = await res.json();
        setAiResponse(data.text || 'AI 응답을 처리할 수 없습니다.');
        showToast('AI 실시간 분석 컨설팅 완료!', 'success');
      } else {
        throw new Error('API error');
      }
    } catch {
      const fallback = generateFallbackResponse(
        selectedItem?.code || '',
        selectedItem?.title || '',
        selectedItem?.description || ''
      );
      setAiResponse(fallback);
      showToast('AI 서버 연결 지연으로 가이드가 대체 제공되었습니다.', 'warning');
    }
    setAiGenerating(false);
  }, [selectedItem, showToast]);

  const handleInsertTemplate = () => {
    if (!aiResponse) return;
    const match = aiResponse.match(/> (.+?)(?:\n|$)/);
    const template = match ? match[1] : '';
    if (template) {
      onInsertTemplate(template);
      showToast('5W1H 템플릿이 운영현황에 삽입되었습니다.', 'success');
    }
  };

  if (!selectedItem) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center break-keep">
        <Sparkles className="mb-3 h-10 w-10 text-[#9c9c9c]" />
        <p className="text-[13px] font-medium text-[#666666]">통제항목을 선택하면 AI 가이드를 제공합니다</p>
        <p className="mt-1 text-[10px] text-[#929292]">좌측 목록에서 항목을 선택하고 AI 심사 가이드를 생성해보세요</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col break-keep">
      <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] p-4">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-[#737373]" />
          <span className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">AI 실시간 심사 가이드</span>
        </div>
        <button
          onClick={generateAIRecommendation}
          disabled={aiGenerating}
          className="flex shrink-0 items-center gap-1.5 border border-[#e2e8f0] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#555555] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCw className={`h-3 w-3 ${aiGenerating ? 'animate-spin' : ''}`} />
          {aiGenerating ? '생성 중...' : 'AI 가이드 생성'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {aiGenerating ? (
          <div className="flex flex-col items-center justify-center space-y-4 py-12">
            <div className="h-10 w-10 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
            <p className="text-[13px] font-medium text-[#555555]">AI가 ISMS-P 인증기준 데이터셋을 기반으로</p>
            <p className="text-[11px] text-[#888888]">최적의 증적 조안 및 기술 보고서를 실시간 생성하고 있습니다...</p>
          </div>
        ) : aiResponse ? (
          <div className="space-y-4">
            <div className="whitespace-pre-wrap border border-[#e2e8f0] bg-white p-5 text-[13px] leading-relaxed text-[#4a4a4a]">
              {aiResponse}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleInsertTemplate}
                className="flex flex-1 items-center justify-center gap-1.5 border border-[#e2e8f0] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#555555] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]"
              >
                <FileText className="h-3 w-3" />
                5W1H 템플릿 운영현황에 삽입
              </button>
              <button
                onClick={generateAIRecommendation}
                className="flex flex-1 items-center justify-center gap-1.5 border border-[#e2e8f0] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#555555] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]"
              >
                <RotateCw className="h-3 w-3" />
                다시 생성
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-4 py-12">
            <Lightbulb className="h-8 w-8 text-[#9c9c9c]" />
            <div className="text-center">
              <p className="text-[13px] font-semibold text-[#4a4a4a]">인증 심사 통과를 위한 맞춤형 AI 지원</p>
              <p className="mx-auto mt-2 max-w-md text-[11px] leading-relaxed text-[#7d7d7d]">
                버튼을 클릭하면 AI 실시간 모델이 본 항목에 최적화된 5W1H 모범 작성 및 필수 보관용 증적 파일 종류를 컨설팅해 드립니다.
                {selectedItem.description && (
                  <span className="mt-2 block border border-[#e2e8f0] bg-[#fafafa] p-2 text-left text-[#737373]">
                    <AlertCircle className="mr-1 inline h-3 w-3" />
                    {selectedItem.description}
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={generateAIRecommendation}
              className="flex items-center gap-1.5 border border-[#b0b0b0] px-6 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white transition-colors duration-300 hover:bg-[#10b981] hover:text-[#10b981]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI 심사 가이드 생성하기
            </button>
          </div>
        )}

        {selectedItem.description && aiResponse && (
          <div className="mt-4 border border-[#e2e8f0] p-3">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">통제 요구사항:</p>
            <p className="text-[11px] leading-relaxed text-[#6b6b6b]">
              {selectedItem.description || selectedItem.requirement || '가이드 정보 없음'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
