'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from '@/lib/router-link';
import { useSession } from '@/lib/auth-client';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  AlertTriangle,
  Archive,
  FileText,
  FolderCheck,
  Trash2,
  Download,
  Radar,
} from 'lucide-react';

import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { AiGrcConsolePanel } from '@/components/security/AiGrcConsolePanel';
import { PageHeader } from '@/components/ui/PageHeader';
import { lineDiff, diffStats } from '@/lib/diff';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

// ── Types ──────────────────────────────────────────────────────
interface RiskItem {
  id: string;
  title: string;
  category: string | null;
  confidentiality: number;
  integrity: number;
  availability: number;
  assetValue: number;
  threatLikelihood: number;
  vulnerabilitySeverity: number;
  dor: number;
  doa: number;
  status: 'OPEN' | 'MITIGATED' | 'ACCEPTED' | 'TRANSFERRED' | string;
  treatment: string | null;
  note: string | null;
  createdAt: string;
}

interface RiskSummary {
  total: number;
  exceedingDoA: number;
  critical: number;
  open: number;
}

interface EvidenceItem {
  id: string;
  title: string;
  docType: 'EVIDENCE' | 'POLICY' | string;
  filePath: string | null;
  extractedText: string | null;
  mappedControlCodes: string[];
  version: string;
  createdAt: string;
}

interface PolicyResult {
  title: string;
  markdown: string;
  source: 'gemini' | 'local-model' | 'fallback';
  groundedControls: Array<{ controlCode: string; title: string }>;
  savedManualId: string | null;
}

type Tab = 'risk' | 'evidence' | 'package' | 'policy' | 'scan';

const TABS: Array<{ key: Tab; label: string; icon: React.ReactNode }> = [
  { key: 'risk', label: '위험평가 (DoR)', icon: <AlertTriangle className="w-4 h-4" /> },
  { key: 'evidence', label: '증적 관리', icon: <FolderCheck className="w-4 h-4" /> },
  { key: 'package', label: '심사 패키지', icon: <Archive className="w-4 h-4" /> },
  { key: 'scan', label: '외부 스캔', icon: <Radar className="w-4 h-4" /> },
  { key: 'policy', label: '정책 생성', icon: <FileText className="w-4 h-4" /> },
];

const STATUS_LABELS: Record<string, string> = {
  OPEN: '조치 필요',
  MITIGATED: '완화됨',
  ACCEPTED: '수용됨',
  TRANSFERRED: '전가됨',
};

function riskBadgeVariant(dor: number, doa: number): 'critical' | 'high' | 'medium' | 'low' {
  const ratio = doa > 0 ? dor / doa : 99;
  if (ratio <= 0.5) return 'low';
  if (ratio <= 1) return 'medium';
  if (ratio <= 2) return 'high';
  return 'critical';
}

function joinCsv(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function GrcConsolePage() {
  const { data: session } = useSession();
  const plan = ((session?.user?.plan || 'FREE') as string).toUpperCase();
  const isEnterprise = plan === 'ENTERPRISE';

  const [tab, setTab] = useState<Tab>('risk');

  return (
    <div className="mx-auto max-w-7xl space-y-6 break-keep">
      <PageHeader
        eyebrow="GRC 콘솔 · AI-GRC"
        title="AI GRC 콘솔"
        description="위험평가(DoR), 증적 관리, 심사 증적 패키지(SHA-256), AI 정책 초안을 한 곳에서 관리합니다."
        items={[{ label: 'GRC 콘솔' }]}
        actions={
          <Badge variant={isEnterprise ? 'low' : plan === 'PRO' ? 'medium' : 'neutral'} size="md">
            {plan} 플랜
          </Badge>
        }
      />

      <AiGrcConsolePanel />

      <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-[#e2e8f0]">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex items-center gap-2 border-b px-0.5 py-2.5 text-[13px] transition-colors ${
              tab === t.key
                ? 'border-[#e2e8f0] text-[#1a1a1a]'
                : 'border-transparent text-[#737373] hover:text-[#10b981]/70'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'risk' && <RiskTab />}
      {tab === 'evidence' && <EvidenceTab />}
      {tab === 'package' && <PackageTab isEnterprise={isEnterprise} />}
      {tab === 'scan' && <ScanTab isEnterprise={isEnterprise} />}
      {tab === 'policy' && <PolicyTab />}
    </div>
  );
}

// ── Tab 1: 위험평가 ────────────────────────────────────────────
function RiskTab() {
  const [items, setItems] = useState<RiskItem[]>([]);
  const [summary, setSummary] = useState<RiskSummary>({ total: 0, exceedingDoA: 0, critical: 0, open: 0 });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [cia, setCia] = useState({ c: '2', i: '2', a: '2' });
  const [likelihood, setLikelihood] = useState('3');
  const [severity, setSeverity] = useState('3');
  const [doa, setDoa] = useState('36');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/grc/risk');
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setSummary(data.summary || { total: 0, exceedingDoA: 0, critical: 0, open: 0 });
      } else if (res.status === 403) {
        toast.error('프로 플랜 이상에서만 사용할 수 있습니다.');
      } else {
        toast.error('위험평가 목록을 불러오지 못했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createItem = async () => {
    if (!title.trim()) {
      toast.error('위험 시나리오 제목을 입력해주세요.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/grc/risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim() || undefined,
          confidentiality: Number(cia.c),
          integrity: Number(cia.i),
          availability: Number(cia.a),
          threatLikelihood: Number(likelihood),
          vulnerabilitySeverity: Number(severity),
          doa: Number(doa) || 36,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`등록 완료 — DoR ${data.item.dor} (DoA ${data.item.doa} 대비 ${data.evaluation.exceedsDoA ? '초과' : '수용'})`);
        setTitle('');
        setCategory('');
        setNote('');
        load();
      } else {
        toast.error(data.message || '등록에 실패했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setCreating(false);
    }
  };

  const setStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/grc/risk/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast.success('상태가 변경되었습니다.');
        load();
      } else {
        const data = await res.json();
        toast.error(data.message || '상태 변경에 실패했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    }
  };

  const deleteItem = async (id: string) => {
    if (!window.confirm('이 위험평가 항목을 삭제할까요?')) return;
    try {
      const res = await fetch(`/api/grc/risk/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('삭제되었습니다.');
        load();
      } else {
        const data = await res.json();
        toast.error(data.message || '삭제에 실패했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* 등록 폼 */}
      <Card className="lg:col-span-2 h-fit">
        <h2 className="text-base font-semibold text-[#1a1a1a] mb-4 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#666666]" /> 위험 항목 등록
        </h2>
        <div className="space-y-3">
          <Input label="위험 시나리오 *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 사내 웹서버 SQL Injection으로 고객 DB 유출" />
          <Input label="분류" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="예: 애플리케이션 / 네트워크 / 클라우드" />
          <div className="grid grid-cols-3 gap-2">
            <Select value={cia.c} onValueChange={(v) => setCia((s) => ({ ...s, c: v }))} options={[1, 2, 3].map(n => ({ value: String(n), label: `기밀성 ${n}` }))} />
            <Select value={cia.i} onValueChange={(v) => setCia((s) => ({ ...s, i: v }))} options={[1, 2, 3].map(n => ({ value: String(n), label: `무결성 ${n}` }))} />
            <Select value={cia.a} onValueChange={(v) => setCia((s) => ({ ...s, a: v }))} options={[1, 2, 3].map(n => ({ value: String(n), label: `가용성 ${n}` }))} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Select value={likelihood} onValueChange={setLikelihood} options={[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: `가능성 ${n}` }))} />
            <Select value={severity} onValueChange={setSeverity} options={[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: `심각도 ${n}` }))} />
            <Input inputSize="sm" type="number" aria-label="DoA" value={doa} onChange={(e) => setDoa(e.target.value)} placeholder="DoA (기본 36)" />
          </div>
          <div>
            <label className="text-sm font-medium text-[#6b6b6b] mb-1.5 block">메모</label>
            <textarea
              className="w-full border border-[#e2e8f0] bg-transparent px-4 py-2 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="근거, 담당 통제항목(예: 2.10.1), 조치 예정일 등"
            />
          </div>
          <Button onClick={createItem} isLoading={creating} className="w-full">위험평가 항목 추가</Button>
          <p className="text-[11px] text-[#888888]">DoR = (기밀성+무결성+가용성) × 가능성 × 심각도 · DoR &gt; DoA이면 보호대책 선정 대상입니다.</p>
        </div>
      </Card>

      {/* 목록 */}
      <div className="lg:col-span-3 space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">전체 {summary.total}</Badge>
          <Badge variant={summary.exceedingDoA > 0 ? 'high' : 'low'}>DoA 초과 {summary.exceedingDoA}</Badge>
          <Badge variant={summary.critical > 0 ? 'critical' : 'low'}>치명 {summary.critical}</Badge>
          <Badge variant="medium">조치 필요 {summary.open}</Badge>
        </div>

        {loading ? (
          <div className="text-[#888888] text-sm">불러오는 중…</div>
        ) : items.length === 0 ? (
          <Card className="text-center py-10 text-[#888888] text-sm">등록된 위험평가 항목이 없습니다.</Card>
        ) : (
          items.map((item) => (
            <Card key={item.id} size="sm" className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={riskBadgeVariant(item.dor, item.doa)} size="sm">DoR {item.dor}</Badge>
                  <span className="text-sm font-medium text-[#1a1a1a]">{item.title}</span>
                </div>
                <div className="text-[11px] text-[#888888] mt-1">
                  CIA {item.confidentiality}/{item.integrity}/{item.availability}(={item.assetValue}) · 가능성 {item.threatLikelihood} · 심각도 {item.vulnerabilitySeverity} · DoA {item.doa}
                  {item.category ? ` · ${item.category}` : ''}
                </div>
              </div>
              <Select
                value={item.status}
                onValueChange={(v) => setStatus(item.id, v)}
                options={Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                className="w-28"
              />
              <button
                onClick={() => deleteItem(item.id)}
                aria-label="삭제"
                className="p-2 rounded-lg text-[#888888] hover:text-red-600 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

// ── Tab 2: 증적 관리 ───────────────────────────────────────────
function EvidenceTab() {
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<'EVIDENCE' | 'POLICY'>('EVIDENCE');
  const [filePath, setFilePath] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [codes, setCodes] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [visionLoading, setVisionLoading] = useState(false);
  const [aiComment, setAiComment] = useState<string | null>(null);

  const analyzeWithVision = useCallback(async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.error('분석할 이미지(PNG/JPEG)를 먼저 선택해주세요.');
      return;
    }
    setVisionLoading(true);
    setAiComment(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/grc/evidence/vision', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || '비전 분석에 실패했습니다.');
        return;
      }
      setExtractedText(data.extractedText || '');
      setCodes((data.suggestedControlCodes || []).join(', '));
      setAiComment(data.aiReviewComment || null);
      // 같은 파일을 비공개 업로드 저장소에도 보관 (심사 ZIP에 첨부되도록)
      try {
        const uploadFd = new FormData();
        uploadFd.append('file', file);
        uploadFd.append('type', 'isms');
        uploadFd.append('recordId', 'grc-evidence');
        const up = await fetch('/api/upload/evidence', { method: 'POST', body: uploadFd });
        const upData = await up.json();
        if (up.ok && upData?.metadata?.url) {
          setFilePath(upData.metadata.url);
        }
      } catch {
        // 업로드 실패는 분석 결과 활용을 막지 않음
      }
      toast.success(data.source === 'none' ? '로컬 비전 모델 미연결 — 수동 입력이 필요합니다.' : 'AI가 증적을 분석했습니다.');
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setVisionLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/grc/evidence');
      if (res.ok) {
        const data = await res.json();
        setItems(data.evidences || []);
      }
    } catch {
      toast.error('증적 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!title.trim()) {
      toast.error('증적 제목을 입력해주세요.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/grc/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          docType,
          filePath: filePath.trim() || undefined,
          extractedText: extractedText.trim() || undefined,
          mappedControlCodes: joinCsv(codes).length > 0 ? joinCsv(codes) : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(
          data.autoTagged
            ? `등록 완료 — AI가 통제항목 ${data.evidence.mappedControlCodes.join(', ')}(으)로 자동 태깅했습니다.`
            : '증적이 등록되었습니다.'
        );
        setTitle('');
        setFilePath('');
        setExtractedText('');
        setCodes('');
        load();
      } else {
        toast.error(data.message || '등록에 실패했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <Card className="lg:col-span-2 h-fit">
        <h2 className="text-base font-semibold text-[#1a1a1a] mb-4 flex items-center gap-2">
          <FolderCheck className="w-4 h-4 text-[#666666]" /> 증적 등록
        </h2>
        <div className="space-y-3">
          <Input label="증적 제목 *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 2026 상반기 접근권한 전사 점검 결과" />
          <Select value={docType} onValueChange={(v) => setDocType(v as 'EVIDENCE' | 'POLICY')} options={[{ value: 'EVIDENCE', label: '증적 (EVIDENCE)' }, { value: 'POLICY', label: '정책 문서 (POLICY)' }]} />
          <div className="space-y-2 border border-[#e2e8f0] bg-[#fafafa] p-3">
            <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666]">AI 비전 분석 (PNG/JPEG)</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg"
              className="block w-full cursor-pointer text-xs text-[#6b6b6b] file:mr-3 file:cursor-pointer file:border-0 file:bg-[#ececec] file:px-3 file:py-1.5 file:text-xs file:text-[#4a4a4a] hover:file:bg-[#e5e5e5]"
            />
            <Button size="sm" variant="outline" onClick={analyzeWithVision} isLoading={visionLoading} className="w-full">
              이미지로 AI 분석 (텍스트 추출 + 통제항목 제안)
            </Button>
            {aiComment && (
              <pre className="max-h-32 overflow-auto whitespace-pre-wrap border border-[#e2e8f0] bg-transparent p-2 text-[11px] leading-5 text-[#555555]">{aiComment}</pre>
            )}
          </div>
          <Input label="파일 경로 (선택)" value={filePath} onChange={(e) => setFilePath(e.target.value)} placeholder="/api/uploads/evidence/<userId>/<recordId>/<file>" />
          <div>
            <label className="text-sm font-medium text-[#6b6b6b] mb-1.5 block">추출 텍스트 (선택)</label>
            <textarea
              className="w-full border border-[#e2e8f0] bg-transparent px-4 py-2 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
              rows={4}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="OCR/파싱된 본문을 붙여넣으면 자동 태깅 정확도가 올라갑니다."
            />
          </div>
          <Input label="통제항목 코드 (쉼표 구분, 미입력 시 AI 자동 태깅)" value={codes} onChange={(e) => setCodes(e.target.value)} placeholder="예: 2.5.1, 2.9.2" />
          <Button onClick={submit} isLoading={submitting} className="w-full">증적 등록</Button>
          <p className="text-[11px] text-[#888888]">코드를 비우면 제목·본문을 근거로 ISMS-P 통제항목을 자동 태깅합니다 (환각 방지: 마스터에 존재하는 코드만 매핑).</p>
        </div>
      </Card>

      <div className="lg:col-span-3 space-y-3">
        <div className="text-sm text-[#6b6b6b]">등록된 증적 {items.length}건</div>
        {loading ? (
          <div className="text-[#888888] text-sm">불러오는 중…</div>
        ) : items.length === 0 ? (
          <Card className="text-center py-10 text-[#888888] text-sm">등록된 증적이 없습니다.</Card>
        ) : (
          items.map((ev) => (
            <Card key={ev.id} size="sm" className="flex flex-wrap items-start gap-3">
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="neutral" size="sm">{ev.docType}</Badge>
                  <span className="text-sm font-medium text-[#1a1a1a]">{ev.title}</span>
                </div>
                <div className="flex gap-1.5 flex-wrap mt-2">
                  {ev.mappedControlCodes.length === 0 ? (
                    <span className="text-[11px] text-[#888888]">매핑된 통제항목 없음</span>
                  ) : (
                    ev.mappedControlCodes.map((code) => (
                      <Badge key={code} variant="medium" size="sm">{code}</Badge>
                    ))
                  )}
                </div>
                <div className="text-[11px] text-[#9c9c9c] mt-1.5">v{ev.version} · {new Date(ev.createdAt).toLocaleString('ko-KR')}{ev.filePath ? ' · 파일 연결됨' : ''}</div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

// ── Tab 3: 심사 패키지 다운로드 (Enterprise) ───────────────────
function PackageTab({ isEnterprise }: { isEnterprise: boolean }) {
  const yearNow = new Date().getFullYear();
  const [year, setYear] = useState(String(yearNow));
  const [downloading, setDownloading] = useState(false);
  const [receipt, setReceipt] = useState<{ sha256: string; controls: string | null; attachments: string | null; missing: string | null } | null>(null);

  const download = async () => {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      toast.error('연도를 올바르게 입력해주세요.');
      return;
    }
    setDownloading(true);
    setReceipt(null);
    try {
      const res = await fetch(`/api/grc/evidence/export?year=${y}`);
      if (res.status === 403) {
        toast.error('심사 패키지 다운로드는 Enterprise/Audit Pack에서만 이용 가능합니다.');
        return;
      }
      if (!res.ok) {
        toast.error('패키지 생성에 실패했습니다.');
        return;
      }
      const sha = res.headers.get('X-Package-Sha256') ?? '';
      const controls = res.headers.get('X-Package-Control-Count');
      const attachments = res.headers.get('X-Package-Attachment-Count');
      const missing = res.headers.get('X-Package-Missing-Count');

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-package-${y}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setReceipt({ sha256: sha, controls, attachments, missing });
      toast.success(`audit-package-${y}.zip 다운로드 완료`);
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setDownloading(false);
    }
  };

  if (!isEnterprise) {
    return (
      <Card className="text-center py-14">
        <Archive className="w-10 h-10 text-[#9c9c9c] mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-[#1a1a1a]">심사 증적 패키지는 Enterprise 전용입니다</h2>
        <p className="text-sm text-[#888888] mt-2">통제항목별 폴더 + Excel 목차 + 증적 실파일 + SHA-256 무결성 영수증을 원클릭으로 생성합니다.</p>
        <Link href="/pricing" className="inline-block mt-5">
          <Button variant="outline">Enterprise / Audit Pack 보기</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <Card className="lg:col-span-2 h-fit">
        <h2 className="text-base font-semibold text-[#1a1a1a] mb-4 flex items-center gap-2">
          <Archive className="w-4 h-4 text-[#666666]" /> 심사 증적 패키지 생성
        </h2>
        <div className="space-y-3">
          <Input label="대상 연도" type="number" value={year} onChange={(e) => setYear(e.target.value)} inputSize="md" />
          <Button onClick={download} isLoading={downloading} className="w-full" icon={<Download className="w-4 h-4" />}>
            ZIP 패키지 다운로드
          </Button>
          <ul className="text-[12px] text-[#888888] space-y-1 list-disc list-inside">
            <li>ISMS-P 전 통제항목 폴더 + 이행 상태/점수</li>
            <li>목차 CSV (UTF-8 BOM, Excel 호환)</li>
            <li>증적 실파일 자동 첨부 (Evidence 탭에서 등록한 파일)</li>
            <li>SHA-256 무결성 영수증 헤더 제공</li>
          </ul>
        </div>
      </Card>

      <div className="lg:col-span-3 space-y-3">
        {receipt && (
          <Card className="border-[#d1d5db]">
            <h3 className="mb-2 text-sm font-semibold text-[#1a1a1a]">패키지 무결성 영수증</h3>
            <dl className="text-xs text-[#6b6b6b] space-y-1 break-all">
              <div className="flex gap-2"><dt className="text-[#888888] w-24 shrink-0">SHA-256</dt><dd className="text-[#4a4a4a] font-mono">{receipt.sha256 || '-'}</dd></div>
              <div className="flex gap-2"><dt className="text-[#888888] w-24 shrink-0">통제항목 수</dt><dd>{receipt.controls ?? '-'}</dd></div>
              <div className="flex gap-2"><dt className="text-[#888888] w-24 shrink-0">첨부 수</dt><dd>{receipt.attachments ?? '-'}</dd></div>
              <div className="flex gap-2"><dt className="text-[#888888] w-24 shrink-0">누락 파일 수</dt><dd className={receipt.missing && receipt.missing !== '0' ? 'text-orange-600' : ''}>{receipt.missing ?? '-'}</dd></div>
            </dl>
          </Card>
        )}
        <Card>
          <h3 className="text-sm font-semibold text-[#1a1a1a] mb-2">제출 절차</h3>
          <ol className="text-[12px] text-[#888888] list-decimal list-inside space-y-1">
            <li>Gap 분석에서 항목별 이행 상태를 갱신하세요 (/gap).</li>
            <li>증적 파일을 이 콘솔의 [증적 관리] 탭에 등록하세요.</li>
            <li>연도를 지정하고 ZIP을 다운로드하세요.</li>
            <li>SHA-256을 심사 제출 문서에 첨부하면 위·변조 검증에 사용됩니다.</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}

// ── Tab 4: 정책 생성 ───────────────────────────────────────────
const POLICY_OPTIONS = [
  { value: 'isms-policy', label: '정보보호정책서' },
  { value: 'privacy-policy', label: '개인정보처리방침' },
  { value: 'internal-mgmt-plan', label: '개인정보 내부관리계획' },
];

function PolicyTab() {
  const [policyType, setPolicyType] = useState('isms-policy');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [employeeCount, setEmployeeCount] = useState('');
  const [cloudStack, setCloudStack] = useState('');
  const [tools, setTools] = useState('');
  const [dataCategories, setDataCategories] = useState('');
  const [environment, setEnvironment] = useState('hybrid');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<PolicyResult | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [docxLoading, setDocxLoading] = useState(false);
  const [diff, setDiff] = useState<{ lines: Array<{ type: 'same' | 'added' | 'removed'; text: string }>; added: number; removed: number; baseTitle: string } | null>(null);

  const downloadDocx = async () => {
    if (!result) return;
    setDocxLoading(true);
    try {
      const res = await fetch('/api/grc/policy/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markdown: result.markdown, title: result.title }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || 'DOCX 생성에 실패했습니다.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${result.title || 'policy'}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('DOCX 다운로드 완료');
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setDocxLoading(false);
    }
  };

  const compareWithPrevious = useCallback(async () => {
    if (!result) return;
    setDiffLoading(true);
    setDiff(null);
    try {
      const res = await fetch('/api/manual');
      if (!res.ok) {
        toast.error('이전 버전을 불러오지 못했습니다.');
        return;
      }
      const data = await res.json();
      const candidates = (data.manuals || []).filter((m: { area?: string | null; content?: string }) => m.area === policyType && m.content);
      if (candidates.length === 0) {
        toast.error('비교할 이전 저장본이 없습니다. (수동 저장 후 다시 시도하세요)');
        return;
      }
      const base = candidates[0]; // updatedAt desc (API 정렬)
      const lines = lineDiff(base.content as string, result.markdown);
      const stats = diffStats(lines);
      setDiff({ lines, added: stats.added, removed: stats.removed, baseTitle: base.title });
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setDiffLoading(false);
    }
  }, [result, policyType]);

  const buildPayload = () => ({
    policyType,
    profile: {
      companyName: companyName.trim(),
      industry: industry.trim() || undefined,
      employeeCount: employeeCount.trim() ? Number(employeeCount) : undefined,
      cloudStack: joinCsv(cloudStack),
      tools: joinCsv(tools),
      dataCategories: joinCsv(dataCategories),
      environment,
    },
  });

  const generate = async (save: boolean) => {
    if (!companyName.trim()) {
      toast.error('회사명을 입력해주세요.');
      return;
    }
    if (save) setSaving(true);
    else setGenerating(true);
    try {
      const res = await fetch('/api/grc/policy/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...buildPayload(), save }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
        if (save && data.savedManualId) {
          toast.success('/manual 에서 검토·승인할 수 있도록 저장되었습니다.');
        } else if (!save) {
          toast.success(data.source === 'fallback' ? 'AI 모델 미연결 — 템플릿 초안이 생성되었습니다.' : 'AI 초안이 생성되었습니다.');
        }
      } else {
        toast.error(data.message || '생성에 실패했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setGenerating(false);
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <Card className="lg:col-span-2 h-fit">
        <h2 className="text-base font-semibold text-[#1a1a1a] mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#666666]" /> AI 정책 초안 생성
        </h2>
        <div className="space-y-3">
          <Select value={policyType} onValueChange={setPolicyType} options={POLICY_OPTIONS} />
          <Input label="회사명 *" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="예: ㈜에이씨엠이" />
          <div className="grid grid-cols-2 gap-2">
            <Input label="업종" value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="예: 전자상거래" />
            <Input label="임직원 수" type="number" value={employeeCount} onChange={(e) => setEmployeeCount(e.target.value)} placeholder="예: 350" />
          </div>
          <Input label="클라우드/인프라 (쉼표)" value={cloudStack} onChange={(e) => setCloudStack(e.target.value)} placeholder="예: AWS, PostgreSQL" />
          <Input label="사용 솔루션 (쉼표)" value={tools} onChange={(e) => setTools(e.target.value)} placeholder="예: Slack, Jira, 자체 정산시스템" />
          <Input label="취급 정보 (쉼표)" value={dataCategories} onChange={(e) => setDataCategories(e.target.value)} placeholder="예: 회원정보, 결제정보" />
          <Select value={environment} onValueChange={setEnvironment} options={[{ value: 'on-premise', label: '온프레미스' }, { value: 'cloud', label: '클라우드' }, { value: 'hybrid', label: '하이브리드 (기본)' }]} />
          <Button onClick={() => generate(false)} isLoading={generating} className="w-full">초안 생성</Button>
          <p className="text-[11px] text-[#888888]">생성물은 초안입니다. /manual의 검토·승인 절차를 거쳐 확정하세요. ISMS-P 근거 통제항목은 자동으로 검색·부록에 포함됩니다.</p>
        </div>
      </Card>

      <div className="lg:col-span-3 space-y-3">
        {!result ? (
          <Card className="text-center py-12 text-[#888888] text-sm">좌측에서 프로파일을 입력하고 초안을 생성하세요.</Card>
        ) : (
          <>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={result.source === 'fallback' ? 'medium' : 'low'} size="sm">source: {result.source}</Badge>
                {result.groundedControls.map((c) => (
                  <Badge key={c.controlCode} variant="neutral" size="sm">{c.controlCode}</Badge>
                ))}
              </div>
              <Button size="sm" variant="outline" onClick={() => generate(true)} isLoading={saving}>
                {result.savedManualId ? '저장됨 · 다시 저장' : '/manual에 저장'}
              </Button>
              <Button size="sm" variant="ghost" onClick={downloadDocx} isLoading={docxLoading}>
                DOCX 다운로드
              </Button>
            </div>
            {result.savedManualId && (
              <Link href="/manual" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666] transition-colors hover:text-[#10b981]">/manual 에서 검토·승인하기 →</Link>
            )}
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={compareWithPrevious} isLoading={diffLoading}>
                이전 저장본과 비교 (Diff)
              </Button>
              {diff && (
                <span className="text-xs text-[#888888]">기준: {diff.baseTitle} · <span className="text-emerald-600">+{diff.added}</span> / <span className="text-red-600">-{diff.removed}</span></span>
              )}
            </div>
            {diff && (
              <Card size="sm" className="max-h-80 overflow-auto">
                <pre className="text-[12px] leading-5 font-mono">
                  {diff.lines.map((line, i) => (
                    <div key={i} className={line.type === 'added' ? 'text-emerald-600 bg-emerald-500/5' : line.type === 'removed' ? 'text-red-600 bg-red-500/5' : 'text-[#888888]'}>
                      {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '} {line.text}
                    </div>
                  ))}
                </pre>
              </Card>
            )}
            <Card size="sm" className="max-h-[70vh] overflow-auto">
              <pre className="whitespace-pre-wrap text-[13px] leading-6 text-[#4a4a4a] font-sans">{result.markdown}</pre>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}


// ── Tab 5: 외부 스캔 (Enterprise) ──────────────────────────────
type ScanStatus = 'queued' | 'running' | 'done' | 'failed' | string;

function ScanTab({ isEnterprise }: { isEnterprise: boolean }) {
  const [target, setTarget] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<{ status: ScanStatus; findings?: string; error?: string } | null>(null);

  useEffect(() => {
    if (!jobId) return undefined;
    if (jobStatus?.status === 'done' || jobStatus?.status === 'failed') return undefined;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/grc/scan/external?jobId=${jobId}`);
        if (res.ok) {
          const data = await res.json();
          setJobStatus({ status: data.status || 'queued', findings: data.findings, error: data.error });
        }
      } catch {
        /* 폴링 실패는 무시 */
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [jobId, jobStatus?.status]);

  const submit = async () => {
    if (!target.trim()) {
      toast.error('대상 URL을 입력해주세요.');
      return;
    }
    setSubmitting(true);
    setJobStatus(null);
    try {
      const res = await fetch('/api/grc/scan/external', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim() }),
      });
      const data = await res.json();
      if (res.status === 201) {
        setJobId(data.jobId);
        setJobStatus({ status: 'queued' });
        toast.success(`스캔 작업이 등록되었습니다: ${data.jobId}`);
      } else if (res.status === 503) {
        toast.error('스캐너가 비활성화되어 있습니다. 서버에서 docker compose --profile scanner up -d 를 실행해 주세요.');
      } else {
        toast.error(data.message || '등록에 실패했습니다.');
      }
    } catch {
      toast.error('네트워크 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isEnterprise) {
    return (
      <Card className="text-center py-14">
        <Radar className="w-10 h-10 text-[#9c9c9c] mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-[#1a1a1a]">비파괴 외부 스캔은 Enterprise 전용입니다</h2>
        <p className="text-sm text-[#888888] mt-2">Nuclei(읽기 전용 템플릿) + Nmap(TCP connect)을 격리된 워커에서 실행합니다.</p>
        <Link href="/pricing" className="inline-block mt-5">
          <Button variant="outline">Enterprise 요금제 보기</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <Card className="lg:col-span-2 h-fit">
        <h2 className="text-base font-semibold text-[#1a1a1a] mb-4 flex items-center gap-2">
          <Radar className="w-4 h-4 text-[#666666]" /> 외부 스캔 등록
        </h2>
        <div className="space-y-3">
          <Input label="대상 URL *" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="https://example.com" />
          <Button onClick={submit} isLoading={submitting} className="w-full" icon={<Radar className="w-4 h-4" />}>
            비파괴 스캔 시작
          </Button>
          <ul className="text-[11px] text-[#888888] space-y-1 list-disc list-inside">
            <li>직접 운영하는 시스템만 스캔하세요 (무단 스캔 금지).</li>
            <li>Nuclei: 읽기 전용 템플릿, <code>-no-interactsh</code></li>
            <li>Nmap: <code>-sT</code> TCP connect, 상위 50포트</li>
            <li>격리된 scanner 컨테이너에서만 실행됩니다.</li>
          </ul>
        </div>
      </Card>

      <div className="lg:col-span-3 space-y-3">
        {jobStatus && (
          <Card className={jobStatus.status === 'done' ? 'border-emerald-500/40' : jobStatus.status === 'failed' ? 'border-red-500/40' : 'border-[#d1d5db]'}>
            <h3 className="text-sm font-semibold text-[#1a1a1a] mb-2">작업 상태</h3>
            <div className="flex items-center gap-3 flex-wrap">
              <Badge variant={jobStatus.status === 'done' ? 'low' : jobStatus.status === 'failed' ? 'critical' : 'medium'} size="sm">
                {jobStatus.status}
              </Badge>
              {jobStatus.findings !== undefined && (
                <span className="text-xs text-[#6b6b6b]">발견된 템플릿 매칭: {jobStatus.findings}건</span>
              )}
              {jobStatus.error && <span className="text-xs text-red-600">{jobStatus.error}</span>}
            </div>
            <p className="text-[11px] text-[#888888] mt-2 font-mono">{jobId}</p>
            {jobStatus.status === 'done' && (
              <p className="text-[11px] text-[#888888] mt-1">결과는 서버의 /scan-results 볼륨에 저장되며, 상세 분석은 진단 업로드 플로우를 이용하세요.</p>
            )}
          </Card>
        )}
        {!jobStatus && <Card className="text-sm text-[#888888] text-center py-10">좌측에서 대상 URL을 입력하고 스캔을 등록하세요.</Card>}
      </div>
    </div>
  );
}

