'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';

import { CONTROL_ITEMS_101, ControlItem } from '@/app/(app)/manual/controls-data';

interface ISMSSpecData {
  id: string;
  controlId: string;
  status: string;
  complianceStatus: string;
  situationDesc: string | null;
  evidenceDesc: string | null;
  ownerDept: string | null;
  ownerName: string | null;
  relatedDocs: string | null;
  reviewCycle: string | null;
  lastReviewDate: string | null;
  nextReviewDate: string | null;
  improvementPlan: string | null;
  improvementDueDate: string | null;
  evidenceFiles: string | null;
  gapStatus: string | null;
  gapScore: number | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

const VERSIONS: Record<string, string> = {
  draft: '임시저장', submitted: '검토대기', reviewing: '검토중',
  approved: '승인', rejected: '반려',
};
const COMPLIANCE_LABELS: Record<string, string> = {
  compliant: '적합', partial: '부분적합',
  non_compliant: '부적합', not_applicable: '해당없음',
};
const GAP_LABELS: Record<string, { label: string; level: string }> = {
  Y: { label: '이행', level: 'low' },
  P: { label: '부분이행', level: 'medium' },
  N: { label: '미이행', level: 'critical' },
  NA: { label: '해당없음', level: 'neutral' },
};

export default function ISMSSpecForm() {
  const params = useParams<{ controlId: string }>();
  const controlId = params?.controlId || '';
  const router = useRouter();
  const [spec, setSpec] = useState<ISMSSpecData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingManual, setCreatingManual] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [versions, setVersions] = useState<ISMSSpecData[]>([]);
  const [evidenceUploading, setEvidenceUploading] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<string[]>([]);

  const control = CONTROL_ITEMS_101.find(c => c.code === controlId);

  const [form, setForm] = useState({
    complianceStatus: 'not_applicable',
    situationDesc: '',
    evidenceDesc: '',
    ownerDept: '',
    ownerName: '',
    relatedDocs: '',
    reviewCycle: '',
    lastReviewDate: '',
    nextReviewDate: '',
    improvementPlan: '',
    improvementDueDate: '',
    evidenceFiles: '',
  });

  // Parse evidence files from spec data
  useEffect(() => {
    if (spec?.evidenceFiles) {
      try {
        const parsed = JSON.parse(spec.evidenceFiles);
        setEvidenceFiles(Array.isArray(parsed) ? parsed : []);
      } catch {
        setEvidenceFiles(spec.evidenceFiles ? [spec.evidenceFiles] : []);
      }
    } else {
      setEvidenceFiles([]);
    }
  }, [spec?.evidenceFiles]);

  useEffect(() => {
    if (spec) {
      setForm({
        complianceStatus: spec.complianceStatus || 'not_applicable',
        situationDesc: spec.situationDesc || '',
        evidenceDesc: spec.evidenceDesc || '',
        ownerDept: spec.ownerDept || '',
        ownerName: spec.ownerName || '',
        relatedDocs: spec.relatedDocs || '',
        reviewCycle: spec.reviewCycle || '',
        lastReviewDate: spec.lastReviewDate ? spec.lastReviewDate.split('T')[0] : '',
        nextReviewDate: spec.nextReviewDate ? spec.nextReviewDate.split('T')[0] : '',
        improvementPlan: spec.improvementPlan || '',
        improvementDueDate: spec.improvementDueDate ? spec.improvementDueDate.split('T')[0] : '',
        evidenceFiles: spec.evidenceFiles || '',
      });
    }
  }, [spec]);

  const fetchSpec = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ismsspec?controlId=${controlId}`);
      if (res.ok) {
        const data = await res.json();
        setSpec(data.spec);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchSpec(); }, [controlId]);

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage('');
    try {
      const res = await fetch('/api/ismsspec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          controlId,
          status: spec?.status || 'draft',
          complianceStatus: form.complianceStatus,
          situationDesc: form.situationDesc || null,
          evidenceDesc: form.evidenceDesc || null,
          ownerDept: form.ownerDept || null,
          ownerName: form.ownerName || null,
          relatedDocs: form.relatedDocs || null,
          reviewCycle: form.reviewCycle || null,
          lastReviewDate: form.lastReviewDate || null,
          nextReviewDate: form.nextReviewDate || null,
          improvementPlan: form.improvementPlan || null,
          improvementDueDate: form.improvementDueDate || null,
          evidenceFiles: evidenceFiles.length > 0 ? JSON.stringify(evidenceFiles) : null,
        }),
      });
      if (res.ok) {
        setSaveMessage('저장 완료');
        await fetchSpec();
      } else {
        const data = await res.json();
        setSaveMessage(data.message || '저장 실패');
      }
    } catch { setSaveMessage('오류 발생'); }
    setSaving(false);
  };

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !spec?.id) return;

    setEvidenceUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'isms');
      formData.append('recordId', spec.id);

      const res = await fetch('/api/upload/evidence', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || '업로드 실패');
        return;
      }
      const data = await res.json();
      const newFiles = [...evidenceFiles, data.metadata.url];
      setEvidenceFiles(newFiles);
      // Save to backend
      await fetch('/api/ismsspec', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: spec.id, evidenceFiles: JSON.stringify(newFiles) }),
      });
      setSaveMessage('파일 업로드 완료');
    } catch {
      setSaveMessage('파일 업로드 실패');
    }
    setEvidenceUploading(false);
    // Reset input
    e.target.value = '';
  };

  const handleEvidenceDelete = async (fileUrl: string) => {
    if (!spec?.id) return;
    try {
      const res = await fetch(`/api/upload/evidence?url=${encodeURIComponent(fileUrl)}`, { method: 'DELETE' });
      if (!res.ok) {
        alert('파일 삭제 실패');
        return;
      }
      const newFiles = evidenceFiles.filter(f => f !== fileUrl);
      setEvidenceFiles(newFiles);
      await fetch('/api/ismsspec', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: spec.id, evidenceFiles: JSON.stringify(newFiles) }),
      });
      setSaveMessage('파일 삭제 완료');
    } catch {
      setSaveMessage('파일 삭제 실패');
    }
  };

  const getFileIcon = (url: string) => {
    if (url.endsWith('.pdf')) return '📄';
    if (url.endsWith('.docx')) return '📝';
    if (url.endsWith('.xlsx')) return '📊';
    if (url.endsWith('.png') || url.endsWith('.jpg') || url.endsWith('.jpeg')) return '🖼️';
    return '📎';
  };

  const handleCreateManual = async () => {
    if (!control) return;
    setCreatingManual(true);
    try {
      const sections = [
        { sectionTitle: '통제항목 개요', content: `코드: ${control.code}\n영역: ${control.domain} > ${control.area}\n제목: ${control.title}\n통제목적: ${control.objective}` },
        { sectionTitle: '요구사항', content: control.requirement },
        { sectionTitle: '운영현황', content: form.situationDesc || '(작성 필요)' },
        { sectionTitle: '이행 증거', content: form.evidenceDesc || '(작성 필요)' },
        { sectionTitle: '담당자', content: `${form.ownerDept || '(미지정)'} ${form.ownerName || ''}` },
        { sectionTitle: '개선 계획', content: form.improvementPlan || '(작성 필요)' },
      ];
      const res = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `[${control.code}] ${control.title} 운영명세서`,
          content: JSON.stringify(sections),
          version: '1.0',
          status: 'draft',
          domain: control.domain,
          area: control.area,
        }),
      });
      if (res.ok) {
        router.push('/manual');
      }
    } catch { /* ignore */ }
    setCreatingManual(false);
  };

  const loadVersions = async () => {
    setShowVersionHistory(true);
    try {
      const res = await fetch(`/api/ismsspec?controlId=${controlId}`);
      if (res.ok) {
        const data = await res.json();
        // We only get latest, so fetch all via other means
        // For now, show a simple version indicator
        setVersions(spec ? [spec] : []);
      }
    } catch { /* ignore */ }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]"><p className="text-text-secondary">로딩 중...</p></div>;
  }

  if (!control) {
    return (
      <div className="text-center py-12">
        <p className="text-text-secondary mb-4">통제항목을 찾을 수 없습니다: {controlId}</p>
        <Button variant="primary" onClick={() => router.push('/manual')}>운영명세서로 이동</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="medium">{control.code}</Badge>
            <span className="text-xs text-text-secondary">{control.domain} &gt; {control.area}</span>
          </div>
          <h1 className="text-2xl font-bold text-[--text-primary]">{control.title}</h1>
          <p className="text-sm text-[--text-secondary] mt-1">{control.objective}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="text-xs" onClick={loadVersions}>
            버전: {spec?.version || 1}
          </Button>
          <Button variant="outline" onClick={() => router.push('/manual')}>← 목록</Button>
        </div>
      </div>

      {/* Key Checks */}
      <div className="flex flex-wrap gap-2">
        {control.keyChecks.map((check, i) => (
          <span key={i} className="px-2.5 py-1 bg-brand-accent/10 border border-brand-accent/20 rounded text-xs text-brand-accent">
            ✓ {check}
          </span>
        ))}
      </div>

      {/* Gap Status Alert */}
      {spec?.gapStatus && (
        <div className={`p-4 rounded-lg border ${
          spec.gapStatus === 'Y' ? 'bg-green-900/20 border-green-800/30 text-green-300' :
          spec.gapStatus === 'N' ? 'bg-red-900/20 border-red-800/30 text-red-300' :
          'bg-yellow-900/20 border-yellow-800/30 text-yellow-300'
        }`}>
          Gap 분석 상태: {GAP_LABELS[spec.gapStatus]?.label || spec.gapStatus}
          {spec.gapScore !== null && ` (점수: ${spec.gapScore}점)`}
        </div>
      )}

      {/* Main Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-4">
          <Card>
            <h3 className="font-bold text-text-primary mb-4">준수 상태</h3>
            <select
              value={form.complianceStatus}
              onChange={e => setForm(prev => ({ ...prev, complianceStatus: e.target.value }))}
              className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary"
            >
              {Object.entries(COMPLIANCE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </Card>

          <Card>
            <h3 className="font-bold text-text-primary mb-4">운영현황</h3>
            <textarea
              value={form.situationDesc}
              onChange={e => setForm(prev => ({ ...prev, situationDesc: e.target.value }))}
              rows={5}
              className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary resize-none"
              placeholder="현재 운영 상태 및 적용 현황을 기술하세요."
            />
          </Card>

          <Card>
            <h3 className="font-bold text-text-primary mb-4">이행 증거 및 방법</h3>
            <textarea
              value={form.evidenceDesc}
              onChange={e => setForm(prev => ({ ...prev, evidenceDesc: e.target.value }))}
              rows={4}
              className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary resize-none"
              placeholder="증적 자료와 이행 방법을 기술하세요."
            />
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <Card>
            <h3 className="font-bold text-text-primary mb-4">담당 정보</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-1">담당 부서</label>
                <input value={form.ownerDept} onChange={e => setForm(prev => ({ ...prev, ownerDept: e.target.value }))}
                  className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-1">담당자</label>
                <input value={form.ownerName} onChange={e => setForm(prev => ({ ...prev, ownerName: e.target.value }))}
                  className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-1">관련 문서</label>
                <input value={form.relatedDocs} onChange={e => setForm(prev => ({ ...prev, relatedDocs: e.target.value }))}
                  className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" placeholder="문서명, URL 등" />
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-text-primary mb-4">검토 주기</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-1">검토 주기</label>
                <input value={form.reviewCycle} onChange={e => setForm(prev => ({ ...prev, reviewCycle: e.target.value }))}
                  className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" placeholder="분기/반기/연간" />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-1">최근 검토일</label>
                <input type="date" value={form.lastReviewDate} onChange={e => setForm(prev => ({ ...prev, lastReviewDate: e.target.value }))}
                  className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-1">다음 검토일</label>
                <input type="date" value={form.nextReviewDate} onChange={e => setForm(prev => ({ ...prev, nextReviewDate: e.target.value }))}
                  className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" />
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-text-primary mb-4">개선 계획</h3>
            <textarea
              value={form.improvementPlan}
              onChange={e => setForm(prev => ({ ...prev, improvementPlan: e.target.value }))}
              rows={3}
              className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary resize-none"
              placeholder="개선 계획을 기술하세요."
            />
            <div className="mt-3">
              <label className="block text-xs font-bold text-text-secondary mb-1">완료 예정일</label>
              <input type="date" value={form.improvementDueDate} onChange={e => setForm(prev => ({ ...prev, improvementDueDate: e.target.value }))}
                className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-3 py-2 text-sm text-text-primary" />
            </div>
          </Card>
        </div>
      </div>

      {/* Evidence Files */}
      <Card>
        <h3 className="font-bold text-text-primary mb-4">증적 파일 첨부</h3>
        <p className="text-xs text-text-secondary mb-3">
          지원 형식: PDF, DOCX, XLSX, PNG, JPG (최대 10MB/파일)
        </p>

        {/* Upload area */}
        <label className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg cursor-pointer
          ${evidenceUploading ? 'border-brand-accent/50 bg-brand-accent/5' : 'border-[--border-default] bg-[--bg-elevated] hover:border-brand-accent/50 hover:bg-brand-accent/5'}
          transition-colors`}>
          <div className="flex flex-col items-center justify-center pt-4 pb-4">
            {evidenceUploading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-brand-accent border-t-transparent rounded-full animate-spin" />
                <span className="text-sm text-text-secondary">업로드 중...</span>
              </div>
            ) : (
              <>
                <svg className="w-8 h-8 mb-2 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span className="text-sm text-text-secondary">파일을 드래그하거나 클릭하여 업로드</span>
              </>
            )}
          </div>
          <input type="file" className="hidden" accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg" onChange={handleEvidenceUpload} disabled={evidenceUploading || !spec?.id} />
        </label>

        {/* File list */}
        {evidenceFiles.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-bold text-text-secondary">첨부된 파일 ({evidenceFiles.length}개)</p>
            {evidenceFiles.map((fileUrl, idx) => {
              const fileName = decodeURIComponent(fileUrl.split('/').pop() || fileUrl);
              return (
                <div key={idx} className="flex items-center justify-between px-3 py-2 bg-[--bg-elevated] rounded-lg border border-[--border-default]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base flex-shrink-0">{getFileIcon(fileName)}</span>
                    <span className="text-sm text-text-primary truncate">{fileName.replace(/^\d+-/, '')}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <a href={fileUrl} target="_blank" rel="noopener noreferrer"
                      className="px-2 py-1 text-xs text-brand-accent hover:bg-brand-accent/10 rounded transition-colors">
                      미리보기
                    </a>
                    <button onClick={() => handleEvidenceDelete(fileUrl)}
                      className="px-2 py-1 text-xs text-red-400 hover:bg-red-900/20 rounded transition-colors">
                      삭제
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? '저장 중...' : '명세서 저장'}
          </Button>
          <Button variant="primary" onClick={handleCreateManual} disabled={creatingManual} className="bg-brand-accent/20 text-brand-accent border border-brand-accent/40 hover:bg-brand-accent/30">
            {creatingManual ? '생성 중...' : '운영명세서 생성'}
          </Button>
          {saveMessage && (
            <span className={`text-xs ${saveMessage === '저장 완료' ? 'text-green-400' : 'text-red-400'}`}>{saveMessage}</span>
          )}
        </div>
        <span className="text-xs text-text-secondary">v{spec?.version || 1}</span>
      </div>

      {/* Requirement Section */}
      <Card>
        <h3 className="font-bold text-text-primary mb-2">요구사항</h3>
        <p className="text-sm text-text-secondary">{control.requirement}</p>
      </Card>
    </div>
  );
}
