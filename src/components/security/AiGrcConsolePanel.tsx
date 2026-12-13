'use client';

import { useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Bot, Loader2, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import { createId, SEVERITY_ORDER } from '@/lib/security-utils';
import type { CopilotAnswer, CopilotContextPayload, Severity } from '@/types/security';
import { Alert, Panel, PrimaryButton, SectionHeader } from './ui';

const PRESETS = [
  '현재 가장 시급한 인프라 취약점 조치 우선순위 산출',
  'ISMS-P 미이행 항목 기반 보완조치 계획서 초안 작성',
  '경영진 보고용 보안 수준 요약 브리핑',
];

const MAX_QUERY = 1000;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  answer?: CopilotAnswer;
  error?: string;
}

function isCopilotAnswer(value: unknown): value is CopilotAnswer {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.summary === 'string' &&
    Array.isArray(record.priorities) &&
    Array.isArray(record.recommendations) &&
    typeof record.source === 'string'
  );
}

function buildFallback(
  query: string,
  context: CopilotContextPayload,
  assets: Array<{ id: string; hostname: string; securityScore: number }>,
  vulnerabilities: Array<{ assetId: string; code: string; title: string; severity: Severity }>,
): CopilotAnswer {
  const sortedVulns = [...vulnerabilities].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  );
  const priorities = sortedVulns.slice(0, 5).map((vuln, index) => {
    const asset = assets.find((item) => item.id === vuln.assetId);
    return {
      rank: index + 1,
      assetHostname: asset?.hostname ?? context.vulnerabilities.find((v) => v.code === vuln.code)?.assetHostname ?? '-',
      code: vuln.code,
      title: vuln.title,
      severity: vuln.severity,
      reason:
        vuln.severity === 'CRITICAL'
          ? '치명도 최상 · 즉시 조치 필요'
          : vuln.severity === 'HIGH'
            ? '높은 침해 가능성 · 당일 조치 권장'
            : '정기 점검 대상',
    };
  });

  const recommendations = context.checklistGaps
    .slice()
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5)
    .map((gap) => ({
      controlNo: gap.controlNo,
      title: gap.title,
      status: gap.status,
      action:
        gap.status === 'N'
          ? '즉시 보완 대책 수립 및 증적 확보'
          : '부분 이행 항목 보완 · 증적 최신화',
    }));

  return {
    summary: `질의: ${query}\n현재 ${context.assets.length}개 자산, 미조치 취약점 ${context.vulnerabilities.filter((v) => v.status === 'VULNERABLE').length}건, ISMS-P 이행률 ${context.readiness}%입니다.`,
    priorities,
    recommendations,
    narrative:
      priorities.length === 0 && recommendations.length === 0
        ? '현재 스토어에 분석할 취약점이나 미이행 통제항목이 없습니다. 서버진단 결과를 업로드하거나 체크리스트를 점검하세요.'
        : null,
    source: 'rule-based',
    generatedAt: new Date().toISOString(),
  };
}

export function AiGrcConsolePanel() {
  const { state, metrics } = useSecurityStore();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  const context = useMemo<CopilotContextPayload>(() => {
    const assetMap = new Map(state.assets.map((asset) => [asset.id, asset]));
    return {
      assets: state.assets.map((asset) => ({
        hostname: asset.hostname,
        osType: asset.osType,
        environment: asset.environment,
        securityScore: asset.securityScore,
      })),
      vulnerabilities: state.vulnerabilities.map((item) => ({
        code: item.code,
        title: item.title,
        severity: item.severity,
        assetHostname: assetMap.get(item.assetId)?.hostname ?? '-',
        status: item.status,
      })),
      checklistGaps: metrics.checklistGaps.map((item) => ({
        controlNo: item.controlNo,
        title: item.title,
        status: item.status,
        riskScore: item.riskScore,
      })),
      readiness: metrics.ismsReadiness,
    };
  }, [metrics.checklistGaps, metrics.ismsReadiness, state.assets, state.vulnerabilities]);

  const submit = async (preset?: string) => {
    const text = (preset ?? query).trim();
    if (!text || loading) return;
    if (text.length > MAX_QUERY) {
      toast.error(`질의는 최대 ${MAX_QUERY}자까지 입력할 수 있습니다.`);
      return;
    }

    const userMessage: ChatMessage = { id: createId('msg'), role: 'user', text };
    setMessages((prev) => [...prev, userMessage]);
    setQuery('');
    setLoading(true);

    try {
      const response = await fetch('/api/grc-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, context }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok || !isCopilotAnswer(body)) {
        throw new Error(`AI 콘솔 응답 오류 (HTTP ${response.status})`);
      }
      setMessages((prev) => [...prev, { id: createId('msg'), role: 'assistant', answer: body }]);
    } catch (error) {
      const fallback = buildFallback(
        text,
        context,
        state.assets.map((asset) => ({ id: asset.id, hostname: asset.hostname, securityScore: asset.securityScore })),
        state.vulnerabilities.map((item) => ({
          assetId: item.assetId,
          code: item.code,
          title: item.title,
          severity: item.severity,
        })),
      );
      setMessages((prev) => [
        ...prev,
        {
          id: createId('msg'),
          role: 'assistant',
          answer: fallback,
          error: error instanceof Error ? `${error.message} · 로컬 규칙 기반 분석으로 대체했습니다.` : undefined,
        },
      ]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      });
    }
  };

  return (
    <Panel>
      <SectionHeader
        eyebrow="AI GRC COPILOT"
        title="AI GRC 콘솔"
        description="현재 워크스페이스의 취약점·ISMS-P 미이행 항목을 컨텍스트로 질의합니다. 시스템 프롬프트와 사용자 입력은 서버에서 분리됩니다."
        actions={
          <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[12px] font-medium text-emerald-700">
            <ShieldCheck className="h-3 w-3" />
            프롬프트 인젝션 방어
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-[1fr_260px]">
        <div className="flex min-h-[420px] flex-col rounded-lg border border-[#e2e8f0]">
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center px-4 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Bot className="h-5 w-5" />
                </span>
                <p className="mt-3 text-[13px] font-semibold text-[#0f172a]">보안 코파일럿에게 질문하세요</p>
                <p className="mt-1 max-w-sm break-keep text-[12px] leading-5 text-[#64748b]">
                  등록된 자산·취약점·체크리스트 상태를 근거로 우선순위와 보완 대책을 제안합니다.
                </p>
              </div>
            )}

            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="flex justify-end gap-2">
                  <div className="max-w-[85%] rounded-lg rounded-tr-sm bg-emerald-600 px-3 py-2 text-[12px] leading-5 text-white">
                    {message.text}
                  </div>
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f1f5f9] text-[#64748b]">
                    <UserRound className="h-3.5 w-3.5" />
                  </span>
                </div>
              ) : (
                <div key={message.id} className="flex gap-2">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 max-w-[92%] flex-1 rounded-lg rounded-tl-sm border border-[#e2e8f0] bg-[#f8fafc] p-3">
                    {message.error && <Alert tone="warning">{message.error}</Alert>}
                    {message.answer && (
                      <div className="mt-1 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="break-keep whitespace-pre-line text-[12px] font-medium leading-5 text-[#0f172a]">
                            {message.answer.summary}
                          </p>
                          <span className="shrink-0 rounded border border-[#e2e8f0] bg-white px-1.5 py-0.5 font-mono text-[12px] uppercase text-[#64748b]">
                            {message.answer.source}
                          </span>
                        </div>
                        {message.answer.priorities.length > 0 && (
                          <div>
                            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#64748b]">조치 우선순위</p>
                            <ol className="space-y-1.5">
                              {message.answer.priorities.map((item) => (
                                <li key={`${item.rank}-${item.code}`} className="flex items-start gap-2 rounded border border-[#e2e8f0] bg-white px-2.5 py-2">
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-mono text-[12px] font-bold text-white">
                                    {item.rank}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[12px] font-medium text-[#0f172a]">
                                      [{item.code}] {item.title}
                                    </span>
                                    <span className="block text-[12px] text-[#64748b]">
                                      {item.assetHostname} · {item.severity} · {item.reason}
                                    </span>
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                        {message.answer.recommendations.length > 0 && (
                          <div>
                            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#64748b]">ISMS-P 보완 권고</p>
                            <ul className="space-y-1">
                              {message.answer.recommendations.map((rec) => (
                                <li key={rec.controlNo} className="rounded border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[12px] text-[#475569]">
                                  <span className="font-mono font-semibold text-[#0f172a]">{rec.controlNo}</span> {rec.title} · {rec.action}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {message.answer.narrative && (
                          <p className="break-keep whitespace-pre-line text-[12px] leading-5 text-[#475569]">{message.answer.narrative}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}

            {loading && (
              <div className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-[12px] text-[#64748b]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                컨텍스트 분석 중...
              </div>
            )}
          </div>

          <div className="border-t border-[#eef2f6] p-2.5">
            <textarea
              value={query}
              maxLength={MAX_QUERY}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void submit();
                }
              }}
              rows={2}
              placeholder="예: 현재 가장 시급한 취약점 우선순위를 알려줘"
              className="w-full resize-none rounded-md border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#0f172a] outline-none placeholder:text-[#b6c2d2] focus:border-emerald-500"
            />
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[12px] text-[#94a3b8]">
                {query.length}/{MAX_QUERY}자 · 입력은 데이터로만 취급됩니다
              </span>
              <PrimaryButton onClick={() => void submit()} disabled={loading || !query.trim()}>
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                질의
              </PrimaryButton>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-lg border border-[#e2e8f0] p-3">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0f172a]">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              프리셋 질의
            </p>
            <div className="mt-2 space-y-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void submit(preset)}
                  disabled={loading}
                  className="w-full rounded-md border border-[#e2e8f0] bg-white px-2.5 py-2 text-left text-[12px] leading-4 text-[#475569] transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3 text-[12px] leading-4 text-[#64748b]">
            <p className="font-semibold text-[#0f172a]">현재 컨텍스트</p>
            <p className="mt-1">자산 {context.assets.length}대 · 취약점 {context.vulnerabilities.length}건</p>
            <p>ISMS-P 미이행·부분이행 {context.checklistGaps.length}건</p>
            <p>ISMS-P 이행률 {context.readiness}%</p>
          </div>
        </div>
      </div>
    </Panel>
  );
}
