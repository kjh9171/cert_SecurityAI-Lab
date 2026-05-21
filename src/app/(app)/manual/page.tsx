'use client';
import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Link from 'next/link';

interface Manual {
  id: string;
  title: string;
  domain: string | null;
  area: string | null;
  content: string;
  version: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const DOMAINS = [
  '관리체계 수립', '보안운영 관리', '접근통제 관리', '정보보호 교육',
  '보안점검 관리', '물리적 보안', '기술적 보안', '개인정보 보호',
  '업무연속성 관리', '공급망 보안', '클라우드 보안', '개발보안'
];

const CONTROL_ITEMS_101 = [
  { code: 'ISMS-P-001', domain: '관리체계 수립', area: '정보보호 방침', title: '정보보호 방침 수립 및 시행' },
  { code: 'ISMS-P-002', domain: '관리체계 수립', area: '정보보호 조직', title: '정보보호 전담조직 구성' },
  { code: 'ISMS-P-003', domain: '관리체계 수립', area: '정보보호 조직', title: '정보보호 책임자 지정' },
  { code: 'ISMS-P-004', domain: '보안운영 관리', area: '자산관리', title: '정보자산 목록 관리' },
  { code: 'ISMS-P-005', domain: '보안운영 관리', area: '자산관리', title: '정보자산 분류 및 평가' },
  { code: 'ISMS-P-006', domain: '보안운영 관리', area: '위험관리', title: '정보보호 위험분석' },
  { code: 'ISMS-P-007', domain: '보안운영 관리', area: '위험관리', title: '정보보호 위험처리' },
  { code: 'ISMS-P-008', domain: '접근통제 관리', area: '사용자 접근관리', title: '사용자 등록 및 해지' },
  { code: 'ISMS-P-009', domain: '접근통제 관리', area: '사용자 접근관리', title: '접근권한 정기 검토' },
  { code: 'ISMS-P-010', domain: '접근통제 관리', area: '시스템 접근통제', title: '시스템 접근 제한' },
  { code: 'ISMS-P-011', domain: '접근통제 관리', area: '시스템 접근통제', title: '고유식별정보 접근통제' },
  { code: 'ISMS-P-012', domain: '정보보호 교육', area: '보안 인식제고', title: '임직원 정보보호 교육' },
  { code: 'ISMS-P-013', domain: '정보보호 교육', area: '전문가 양성', title: '정보보호 전문가 양성' },
  { code: 'ISMS-P-014', domain: '보안점검 관리', area: '자체점검', title: '정보보호 자체점검' },
  { code: 'ISMS-P-015', domain: '보안점검 관리', area: '모의해킹', title: '모의해킹 실시' },
  { code: 'ISMS-P-016', domain: '보안점검 관리', area: '취약점 분석', title: '보안취약점 분석·평가' },
  { code: 'ISMS-P-017', domain: '물리적 보안', area: '물리적 접근통제', title: '보안구역 설정 및 관리' },
  { code: 'ISMS-P-018', domain: '물리적 보안', area: '물리적 접근통제', title: '출입통제 시스템 운영' },
  { code: 'ISMS-P-019', domain: '물리적 보안', area: '시설 보안', title: '전기·냉방 시설 관리' },
  { code: 'ISMS-P-020', domain: '물리적 보안', area: '시설 보안', title: '소방 시설 관리' },
  { code: 'ISMS-P-021', domain: '기술적 보안', area: '악성코드 방지', title: '악성코드 방지 조치' },
  { code: 'ISMS-P-022', domain: '기술적 보안', area: '백업관리', title: '정보시스템 백업' },
  { code: 'ISMS-P-023', domain: '기술적 보안', area: '백업관리', title: '백업 복구 테스트' },
  { code: 'ISMS-P-024', domain: '기술적 보안', area: '로그관리', title: '접속로그 기록 및 관리' },
  { code: 'ISMS-P-025', domain: '기술적 보안', area: '로그관리', title: '접속로그 분석 및 점검' },
  { code: 'ISMS-P-026', domain: '기술적 보안', area: '암호화', title: '중요정보 암호화 저장' },
  { code: 'ISMS-P-027', domain: '기술적 보안', area: '암호화', title: '중요정보 암호화 전송' },
  { code: 'ISMS-P-028', domain: '기술적 보안', area: '네트워크 보안', title: '방화벽 설치·운영' },
  { code: 'ISMS-P-029', domain: '기술적 보안', area: '네트워크 보안', title: '침입탐지/방지 시스템' },
  { code: 'ISMS-P-030', domain: '기술적 보안', area: '네트워크 보안', title: 'DDoS 방어 조치' },
  { code: 'ISMS-P-031', domain: '개인정보 보호', area: '개인정보 처리', title: '개인정보 처리방침 공개' },
  { code: 'ISMS-P-032', domain: '개인정보 보호', area: '개인정보 처리', title: '개인정보 수집·이용 동의' },
  { code: 'ISMS-P-033', domain: '개인정보 보호', area: '개인정보 파기', title: '개인정보 파기 절차' },
  { code: 'ISMS-P-034', domain: '개인정보 보호', area: '개인정보 파기', title: '개인정보 파기 방법' },
  { code: 'ISMS-P-035', domain: '업무연속성 관리', area: '비상대응', title: '보안사고 대응 절차' },
  { code: 'ISMS-P-036', domain: '업무연속성 관리', area: '비상대응', title: '보안사고 보고 체계' },
  { code: 'ISMS-P-037', domain: '업무연속성 관리', area: '재해복구', title: '재해복구 계획 수립' },
  { code: 'ISMS-P-038', domain: '업무연속성 관리', area: '재해복구', title: '재해복구 훈련 실시' },
  { code: 'ISMS-P-039', domain: '공급망 보안', area: '외부위탁 관리', title: '보안업무 외부위탁 관리' },
  { code: 'ISMS-P-040', domain: '공급망 보안', area: '외부위탁 관리', title: '위탁업체 보안점검' },
  { code: 'ISMS-P-041', domain: '클라우드 보안', area: '클라우드 서비스', title: '클라우드 서비스 보안기준' },
  { code: 'ISMS-P-042', domain: '클라우드 보안', area: '클라우드 서비스', title: '클라우드 데이터 보호' },
  { code: 'ISMS-P-043', domain: '개발보안', area: '보안개발 lifecycle', title: '보안개발절차 수립' },
  { code: 'ISMS-P-044', domain: '개발보안', area: '보안개발 lifecycle', title: '소스코드 보안검토' },
  { code: 'ISMS-P-045', domain: '개발보안', area: '보안테스트', title: '보안테스트 실시' },
  { code: 'ISMS-P-046', domain: '관리체계 수립', area: '문서관리', title: '정보보호 문서 관리' },
  { code: 'ISMS-P-047', domain: '관리체계 수립', area: '문서관리', title: '기록 관리' },
  { code: 'ISMS-P-048', domain: '관리체계 수립', area: '내부심사', title: '정보보호 내부심사' },
  { code: 'ISMS-P-049', domain: '관리체계 수립', area: '경영검토', title: '정보보호 경영검토' },
  { code: 'ISMS-P-050', domain: '보안운영 관리', area: '변경관리', title: '시스템 변경 관리' },
  { code: 'ISMS-P-051', domain: '보안운영 관리', area: '패치관리', title: '보안패치 관리' },
  { code: 'ISMS-P-052', domain: '보안운영 관리', area: '미디어보안', title: '저장매체 보안 관리' },
  { code: 'ISMS-P-053', domain: '접근통제 관리', area: '원격접속', title: '원격접속 보안' },
  { code: 'ISMS-P-054', domain: '접근통제 관리', area: '원격접속', title: '재택근무 보안' },
  { code: 'ISMS-P-055', domain: '기술적 보안', area: '웹보안', title: '웹 애플리케이션 보안' },
  { code: 'ISMS-P-056', domain: '기술적 보안', area: '웹보안', title: '웹 취약점 점검' },
  { code: 'ISMS-P-057', domain: '기술적 보안', area: '메일보안', title: '이메일 보안 조치' },
  { code: 'ISMS-P-058', domain: '기술적 보안', area: '엔드포인트', title: ' endpoint 보안 관리' },
  { code: 'ISMS-P-059', domain: '기술적 보안', area: '엔드포인트', title: 'USB 저장매체 통제' },
  { code: 'ISMS-P-060', domain: '개인정보 보호', area: '개인정보 안전성', title: '개인정보 안전성 확보' },
  { code: 'ISMS-P-061', domain: '개인정보 보호', area: '개인정보 안전성', title: '개인정보 접근기록 관리' },
  { code: 'ISMS-P-062', domain: '개인정보 보호', area: '개인정보 위탁', title: '개인정보 처리 위탁 관리' },
  { code: 'ISMS-P-063', domain: '개인정보 보호', area: '개인정보 영향평가', title: '개인정보 영향평가' },
  { code: 'ISMS-P-064', domain: '업무연속성 관리', area: '백업센터', title: '백업센터 운영' },
  { code: 'ISMS-P-065', domain: '공급망 보안', area: '공급망 위험', title: '공급망 보안위험 관리' },
  { code: 'ISMS-P-066', domain: '클라우드 보안', area: '클라우드 모니터링', title: '클라우드 보안 모니터링' },
  { code: 'ISMS-P-067', domain: '개발보안', area: '오픈소스', title: '오픈소스 보안 관리' },
  { code: 'ISMS-P-068', domain: '개발보안', area: 'API 보안', title: 'API 보안 관리' },
  { code: 'ISMS-P-069', domain: '관리체계 수립', area: '법규준수', title: '관련 법규 준수' },
  { code: 'ISMS-P-070', domain: '보안운영 관리', area: '구성관리', title: '시스템 구성 관리' },
  { code: 'ISMS-P-071', domain: '보안운영 관리', area: '용량관리', title: '시스템 용량 관리' },
  { code: 'ISMS-P-072', domain: '접근통제 관리', area: 'Privileged Access', title: '관리자 계정 관리' },
  { code: 'ISMS-P-073', domain: '접근통제 관리', area: 'Privileged Access', title: '특권접근 세션 관리' },
  { code: 'ISMS-P-074', domain: '기술적 보안', area: '인증관리', title: '다중인증(MFA) 적용' },
  { code: 'ISMS-P-075', domain: '기술적 보안', area: '인증관리', title: '패스워드 정책 관리' },
  { code: 'ISMS-P-076', domain: '기술적 보안', area: '데이터 유출방지', title: 'DLP 시스템 운영' },
  { code: 'ISMS-P-077', domain: '기술적 보안', area: '데이터 유출방지', title: '중요정보 반출 통제' },
  { code: 'ISMS-P-078', domain: '개인정보 보호', area: '개인정보 권리', title: '개인정보主体 권리 보장' },
  { code: 'ISMS-P-079', domain: '개인정보 보호', area: '개인정보 권리', title: '개인정보 열람·정정·삭제' },
  { code: 'ISMS-P-080', domain: '업무연속성 관리', area: 'BCP', title: '업무연속성계획 수립' },
  { code: 'ISMS-P-081', domain: '공급망 보안', area: '계약보안', title: '보안계약서 관리' },
  { code: 'ISMS-P-082', domain: '클라우드 보안', area: '클라우드 거버넌스', title: '클라우드 보안 거버넌스' },
  { code: 'ISMS-P-083', domain: '개발보안', area: 'CI/CD 보안', title: 'CI/CD 파이프라인 보안' },
  { code: 'ISMS-P-084', domain: '관리체계 수립', area: 'KPI 관리', title: '정보보호 KPI 관리' },
  { code: 'ISMS-P-085', domain: '보안운영 관리', area: '모바일 보안', title: '모바일 기기 보안관리' },
  { code: 'ISMS-P-086', domain: '보안운영 관리', area: '모바일 보안', title: 'BYOD 보안정책' },
  { code: 'ISMS-P-087', domain: '접근통제 관리', area: 'Zero Trust', title: 'Zero Trust 아키텍처' },
  { code: 'ISMS-P-088', domain: '기술적 보안', area: 'SIEM', title: '보안관제센터(SOC) 운영' },
  { code: 'ISMS-P-089', domain: '기술적 보안', area: 'SIEM', title: '보안이벤트 상관분석' },
  { code: 'ISMS-P-090', domain: '개인정보 보호', area: '가명정보', title: '가명정보 처리 관리' },
  { code: 'ISMS-P-091', domain: '개인정보 보호', area: '국외이전', title: '개인정보 국외이전 관리' },
  { code: 'ISMS-P-092', domain: '업무연속성 관리', area: 'RTO/RPO', title: '복구목표설정 및 관리' },
  { code: 'ISMS-P-093', domain: '공급망 보안', area: 'Third-party', title: '제3자 보안평가' },
  { code: 'ISMS-P-094', domain: '클라우드 보안', area: 'CSP 평가', title: '클라우드 서비스 공급자 평가' },
  { code: 'ISMS-P-095', domain: '개발보안', area: 'SAST/DAST', title: '정적/동적 보안테스트' },
  { code: 'ISMS-P-096', domain: '관리체계 수립', area: 'ISMS-P 인증', title: 'ISMS-P 인증 유지관리' },
  { code: 'ISMS-P-097', domain: '보안운영 관리', area: '-threat intelligence', title: '위협인텔리전스 활용' },
  { code: 'ISMS-P-098', domain: '기술적 보안', area: 'EDR/XDR', title: 'EDR/XDR 솔루션 운영' },
  { code: 'ISMS-P-099', domain: '개인정보 보호', area: 'Privacy by Design', title: 'Privacy by Design 적용' },
  { code: 'ISMS-P-100', domain: '업무연속성 관리', area: 'Cyber Insurance', title: '사이버보험 가입 관리' },
  { code: 'ISMS-P-101', domain: '관리체계 수립', area: 'Continuous Improvement', title: '지속적 개선 활동' },
];

export default function OperationManual() {
  const [manuals, setManuals] = useState<Manual[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [version, setVersion] = useState('1.0');
  const [status, setStatus] = useState('draft');
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'control'>('list');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [controlStatus, setControlStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    loadManuals();
    loadControlStatus();
  }, []);

  const loadManuals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/manual');
      if (res.ok) {
        const data = await res.json();
        setManuals(data.manuals);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const loadControlStatus = async () => {
    try {
      const res = await fetch('/api/gap');
      if (res.ok) {
        const data = await res.json();
        const statusMap: Record<string, string> = {};
        data.items?.forEach((item: { code: string; gap: { status: string } | null }) => {
          if (item.gap?.status) {
            statusMap[item.code] = item.gap.status;
          }
        });
        setControlStatus(statusMap);
      }
    } catch { /* ignore */ }
  };

  const handleNew = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setVersion('1.0');
    setStatus('draft');
  };

  const handleEdit = (manual: Manual) => {
    setEditingId(manual.id);
    setTitle(manual.title);
    setContent(manual.content);
    setVersion(manual.version);
    setStatus(manual.status);
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingId, title, content, version, status }),
      });
      if (res.ok) {
        setEditingId(null);
        loadManuals();
      }
    } catch { /* ignore */ }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/manual?id=${id}`, { method: 'DELETE' });
      if (res.ok) loadManuals();
    } catch { /* ignore */ }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'published': return <Badge level="low">게시됨</Badge>;
      case 'archived': return <Badge level="neutral">아카이브</Badge>;
      default: return <Badge level="medium">임시저장</Badge>;
    }
  };

  const getControlStatusBadge = (status: string) => {
    switch (status) {
      case 'Y': return <Badge level="low">이행</Badge>;
      case 'P': return <Badge level="medium">부분이행</Badge>;
      case 'N': return <Badge level="critical">미이행</Badge>;
      case 'NA': return <Badge level="neutral">해당없음</Badge>;
      default: return <Badge level="neutral">미평가</Badge>;
    }
  };

  const filteredControls = useMemo(() => {
    if (selectedDomain === 'all') return CONTROL_ITEMS_101;
    return CONTROL_ITEMS_101.filter(c => c.domain === selectedDomain);
  }, [selectedDomain]);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, Record<string, typeof CONTROL_ITEMS_101>> = {};
    filteredControls.forEach(item => {
      if (!groups[item.domain]) groups[item.domain] = {};
      if (!groups[item.domain][item.area]) groups[item.domain][item.area] = [];
      groups[item.domain][item.area].push(item);
    });
    return groups;
  }, [filteredControls]);

  const stats = useMemo(() => {
    const total = CONTROL_ITEMS_101.length;
    const compliant = Object.values(controlStatus).filter(s => s === 'Y').length;
    const partial = Object.values(controlStatus).filter(s => s === 'P').length;
    const nonCompliant = Object.values(controlStatus).filter(s => s === 'N').length;
    const notAssessed = total - compliant - partial - nonCompliant;
    const rate = total > 0 ? Math.round((compliant / total) * 100) : 0;
    return { total, compliant, partial, nonCompliant, notAssessed, rate };
  }, [controlStatus]);

  const domainStats = useMemo(() => {
    const domainData: { name: string; compliant: number; partial: number; nonCompliant: number }[] = [];
    DOMAINS.forEach(domain => {
      const domainItems = CONTROL_ITEMS_101.filter(c => c.domain === domain);
      const compliant = domainItems.filter(c => controlStatus[c.code] === 'Y').length;
      const partial = domainItems.filter(c => controlStatus[c.code] === 'P').length;
      const nonCompliant = domainItems.filter(c => controlStatus[c.code] === 'N').length;
      domainData.push({ name: domain.substring(0, 6), compliant, partial, nonCompliant });
    });
    return domainData;
  }, [controlStatus]);

  const chartData = [
    { name: '이행', value: stats.compliant, color: '#22C55E' },
    { name: '부분이행', value: stats.partial, color: '#EAB308' },
    { name: '미이행', value: stats.nonCompliant, color: '#DC2626' },
    { name: '미평가', value: stats.notAssessed, color: '#9CA3AF' },
  ].filter(d => d.value > 0);

  if (editingId !== null || editingId === undefined) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex justify-between items-center border-b pb-4 border-gray-200">
          <h1 className="text-2xl font-bold text-brand-primary">
            {editingId ? '운영명세서 수정' : '새 운영명세서 작성'}
          </h1>
          <Button variant="outline" onClick={() => setEditingId(null)}>목록으로</Button>
        </div>
        <Card>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-textSecondary mb-1">제목</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent" placeholder="운영명세서 제목" />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">버전</label>
                <input type="text" value={version} onChange={(e) => setVersion(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent" placeholder="1.0" />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">상태</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent">
                  <option value="draft">임시저장</option>
                  <option value="published">게시</option>
                  <option value="archived">아카이브</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-textSecondary mb-1">내용</label>
              <textarea value={content} onChange={(e) => setContent(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent font-mono" rows={20} placeholder="운영명세서 내용을 입력하세요." />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingId(null)}>취소</Button>
              <Button variant="primary" isLoading={saving} onClick={handleSave}>저장</Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">운영명세서</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">ISMS-P 101개 통제항목 준수 현황 및 운영명세를 관리합니다.</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-gray-200 p-1 rounded-xl">
            <button onClick={() => setActiveTab('list')} className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>명세서 목록</button>
            <button onClick={() => setActiveTab('control')} className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'control' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>통제항목 101</button>
          </div>
          {activeTab === 'list' && <Button variant="primary" onClick={handleNew}>+ 새 명세서</Button>}
        </div>
      </div>

      {activeTab === 'control' && (
        <div className="space-y-6">
          {/* 통계 */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className="text-center p-4">
              <p className="text-xs text-neutral-textSecondary mb-1">전체 항목</p>
              <p className="text-2xl font-bold text-brand-primary">{stats.total}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-xs text-neutral-textSecondary mb-1">이행</p>
              <p className="text-2xl font-bold text-green-500">{stats.compliant}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-xs text-neutral-textSecondary mb-1">부분이행</p>
              <p className="text-2xl font-bold text-amber-500">{stats.partial}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-xs text-neutral-textSecondary mb-1">미이행</p>
              <p className="text-2xl font-bold text-red-500">{stats.nonCompliant}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-xs text-neutral-textSecondary mb-1">준수율</p>
              <p className="text-2xl font-bold text-brand-accent">{stats.rate}%</p>
            </Card>
          </div>

          {/* 차트 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">통제항목 상태 분포</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">도메인별 준수 현황</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={domainStats}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={10} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="compliant" stackId="a" fill="#22C55E" />
                  <Bar dataKey="partial" stackId="a" fill="#EAB308" />
                  <Bar dataKey="nonCompliant" stackId="a" fill="#DC2626" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* 준수율 진행률 */}
          <Card>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium text-neutral-textPrimary">전체 인증 준비도</h3>
              <span className="text-2xl font-bold text-brand-primary">{stats.rate}%</span>
            </div>
            <ProgressBar progress={stats.rate} label="충족률" />
          </Card>

          {/* 도메인 필터 */}
          <div className="flex gap-2 flex-wrap">
            <Button variant={selectedDomain === 'all' ? 'primary' : 'outline'} onClick={() => setSelectedDomain('all')} className="text-xs">전체</Button>
            {DOMAINS.map(d => (
              <Button key={d} variant={selectedDomain === d ? 'primary' : 'outline'} onClick={() => setSelectedDomain(d)} className="text-xs">{d}</Button>
            ))}
          </div>

          {/* 통제항목 목록 */}
          {Object.entries(groupedByDomain).map(([domain, areas]) => (
            <div key={domain} className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-100 font-bold text-gray-800 text-xs tracking-wider uppercase border-b">{domain}</div>
              {Object.entries(areas).map(([area, areaItems]) => (
                <div key={area} className="divide-y">
                  <div className="px-5 py-2 bg-gray-50 text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">{area} ({areaItems.length}개)</div>
                  {areaItems.map((item) => {
                    const isExp = expandedItems[item.code];
                    const cStatus = controlStatus[item.code] || '';
                    return (
                      <div key={item.code}>
                        <div onClick={() => setExpandedItems(prev => ({ ...prev, [item.code]: !prev[item.code] }))} className="px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/40 transition text-xs">
                          <div className="flex items-start gap-3">
                            <span className="font-mono font-bold text-slate-400 w-24">{item.code}</span>
                            <span className="font-bold text-gray-900">{item.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {getControlStatusBadge(cStatus)}
                            <span className="text-gray-400">{isExp ? '▲' : '▼'}</span>
                          </div>
                        </div>
                        {isExp && (
                          <div className="px-5 pb-5 pt-2 bg-gray-50/40 border-t border-gray-100 space-y-3 text-xs">
                            <div className="p-3 bg-white border border-gray-100 rounded-lg">
                              <span className="block text-[10px] font-bold text-gray-400 mb-1">통제목적</span>
                              <p className="text-gray-600">{item.title}에 대한 통제 목적을 기재하세요.</p>
                            </div>
                            <div className="flex justify-end">
                              <Link href={`/gap`} className="text-brand-accent hover:underline">Gap 분석에서 평가하기 →</Link>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'list' && (
        <>
          {loading ? (
            <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
          ) : manuals.length > 0 ? (
            <div className="space-y-3">
              {manuals.map((m) => (
                <Card key={m.id} className="hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-lg text-neutral-textPrimary">{m.title}</h3>
                        {getStatusBadge(m.status)}
                      </div>
                      {m.domain && <p className="text-xs text-brand-accent mb-1">{m.domain} {m.area ? `> ${m.area}` : ''}</p>}
                      <p className="text-sm text-neutral-textSecondary line-clamp-2">{m.content.substring(0, 150)}...</p>
                      <div className="flex gap-4 mt-2 text-xs text-neutral-textSecondary">
                        <span>v{m.version}</span>
                        <span>수정: {new Date(m.updatedAt).toLocaleDateString('ko-KR')}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0 ml-4">
                      <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={() => handleEdit(m)}>수정</Button>
                      <Button variant="outline" className="text-xs py-1.5 h-auto text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(m.id)}>삭제</Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <div className="text-4xl mb-4">📄</div>
              <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">아직 운영명세서가 없습니다</h3>
              <p className="text-sm text-neutral-textSecondary mb-6">보안 정책, 운영 절차, 조치 계획 등을 문서화하여 ISMS-P 인증에 대비하세요.</p>
              <Button variant="primary" onClick={handleNew}>첫 운영명세서 작성하기</Button>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
