'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';

interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  plan: string;
  company: string | null;
  phone: string | null;
  createdAt: string;
  _count: { assets: number; scanUploads: number; checklistAnswers: number; gapAnalyses: number; operationManuals: number; inquiries: number; reports: number };
}

interface ScanRecord {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  createdAt: string;
  user: { name: string | null; email: string | null };
  asset: { name: string; type: string } | null;
}

interface InquiryRecord {
  id: string;
  title: string;
  content: string;
  status: string;
  answer: string | null;
  createdAt: string;
  user: { name: string | null; email: string | null };
  displayName: string;
  displayEmail: string;
}

interface NoticeRecord {
  id: string;
  title: string;
  content: string;
  type: string;
  pinned: boolean;
  createdAt: string;
}

interface ManualRecord {
  id: string;
  title: string;
  domain: string | null;
  area: string | null;
  status: string;
  approvedBy: string | null;
  createdAt: string;
  user: { name: string | null; email: string | null };
}

interface AssetRecord {
  id: string;
  name: string;
  type: string;
  address: string;
  status: string;
  createdAt: string;
  user: { name: string | null; email: string | null };
}

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  objective?: string;
  description?: string;
  requirement?: string;
  keyChecks?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// PageAccessOverrideRecord — 관리자 동적 페이지 접근 제어 레코드
// ============================================================
interface PageAccessOverrideRecord {
  id: string;
  userId: string;
  pagePath: string;
  access: string;
  reason: string | null;
  expiresAt: string | null;
  createdAt: string;
  user: { id: string; name: string | null; email: string | null; plan: string };
}

interface SubscriptionRecord {
  id: string;
  userId: string;
  plan: string;
  paymentId: string | null;
  paymentStatus: string;
  amount: number | null;
  currency: string;
  startedAt: string | null;
  expiresAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  refundReason: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  createdAt: string;
  user: { id: string; name: string | null; email: string | null; company: string | null };
}

interface ScriptRecord {
  id: string;
  assetType: string;
  version: string;
  fileName: string;
  description?: string | null;
  downloaded: boolean;
  isActive?: boolean;
  createdAt: string;
  updatedAt?: string;
  user: { name: string | null; email: string | null };
  _count?: { checkItems?: number };
  itemStats?: Record<string, number>;
}

interface ScriptCheckItemRecord {
  id: string;
  scriptId: string;
  category: string;
  checkName: string;
  description?: string | null;
  command?: string | null;
  expectedResult?: string | null;
  severity: string;
  remediation?: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ReportRecord {
  id: string;
  title: string;
  type: string;
  status: string;
  version: string;
  createdAt: string;
  user: { name: string | null; email: string | null };
  asset: { name: string; type: string } | null;
}

interface Stats {
  totalUsers: number; freeUsers: number; proUsers: number; enterpriseUsers: number;
  totalScans: number; totalChecklists: number; totalGapAnalyses: number;
  totalInquiries: number; pendingInquiries: number; totalNotices: number; totalManuals: number; totalReports: number;
  mrr: number;
}

const TABS = [
  { id: 'overview', label: '통합 통계' },
  { id: 'users', label: '회원 관리' },
  { id: 'payments', label: '결제 관리' },
  { id: 'scans', label: '서버진단 관리' },
  { id: 'scripts', label: '스크립트 관리' },
  { id: 'compliance', label: '통제항목 관리' },
  { id: 'reports', label: '보고서 관리' },
  { id: 'inquiries', label: '문의사항 관리' },
  { id: 'notices', label: '공지사항 관리' },
  { id: 'manuals', label: '운영명세서' },
  { id: 'isms-review', label: 'ISMS 검토' },
  { id: 'assets', label: '자산 관리' },
  { id: 'page-access', label: '페이지 접근 제어' },
];

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState<User[]>([]);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [scripts, setScripts] = useState<ScriptRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [scanFilters, setScanFilters] = useState({
    status: '',
    startDate: '',
    endDate: ''
  });
  const [selectedScans, setSelectedScans] = useState<string[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [editPlan, setEditPlan] = useState('');
  const [editRole, setEditRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeType, setNoticeType] = useState('GENERAL');
  const [noticePinned, setNoticePinned] = useState(false);
  const [editingNotice, setEditingNotice] = useState<string | null>(null);
  const [editNoticeTitle, setEditNoticeTitle] = useState('');
  const [editNoticeContent, setEditNoticeContent] = useState('');
  const [editNoticeType, setEditNoticeType] = useState('GENERAL');
  const [editNoticePinned, setEditNoticePinned] = useState(false);
  const [editingInquiry, setEditingInquiry] = useState<string | null>(null);
  const [inquiryAnswer, setInquiryAnswer] = useState('');
  const [showScriptForm, setShowScriptForm] = useState(false);
  const [scriptForm, setScriptForm] = useState({ assetType: '', fileName: '', version: '', description: '' });
  const [editingScript, setEditingScript] = useState<string | null>(null);
  const [editScriptForm, setEditScriptForm] = useState({ assetType: '', fileName: '', version: '', description: '', isActive: true });
  const [expandedScript, setExpandedScript] = useState<string | null>(null);
  const [scriptCheckItems, setScriptCheckItems] = useState<Record<string, ScriptCheckItemRecord[]>>({});
  const [loadingItems, setLoadingItems] = useState<string | null>(null);
  const [showItemForm, setShowItemForm] = useState<string | null>(null); // scriptId
  const [itemForm, setItemForm] = useState({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 });
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editItemForm, setEditItemForm] = useState({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 });
  const [complianceItems, setComplianceItems] = useState<ComplianceItem[]>([]);
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [assetForm, setAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' });
  const [editingAsset, setEditingAsset] = useState<string | null>(null);
  const [editAssetForm, setEditAssetForm] = useState({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '', status: 'active' });
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({ title: '', type: 'summary', content: '' });
  const [editingReport, setEditingReport] = useState<string | null>(null);
  const [editReportForm, setEditReportForm] = useState({ title: '', type: '', content: '', status: '', version: '' });
  const [editingScan, setEditingScan] = useState<string | null>(null);
  const [editScanScore, setEditScanScore] = useState<number>(0);
  const [editScanStatus, setEditScanStatus] = useState('');
  const [compSearch, setCompSearch] = useState('');
  const [compDomain, setCompDomain] = useState('');
  const [compArea, setCompArea] = useState('');
  const [showCompForm, setShowCompForm] = useState(false);
  const [compForm, setCompForm] = useState({ code: '', domain: '', area: '', title: '', objective: '', description: '', requirement: '', keyChecks: '', order: 0 });
  const [editingComp, setEditingComp] = useState<string | null>(null);
  const [showResetPwModal, setShowResetPwModal] = useState(false);
  const [resetPwUserId, setResetPwUserId] = useState<string>('');
  const [resetPwNewPassword, setResetPwNewPassword] = useState('');
  const [resetPwConfirmPassword, setResetPwConfirmPassword] = useState('');
  const [resetPwError, setResetPwError] = useState('');
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [paymentFilter, setPaymentFilter] = useState<string>('');
  const [refundReason, setRefundReason] = useState('');
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundSubId, setRefundSubId] = useState<string>('');
  const [editingManualId, setEditingManualId] = useState<string | null>(null);
  const [editingManualStatus, setEditingManualStatus] = useState<string>('');
  const [editingManualStatusFilter, setEditingManualStatusFilter] = useState<string>('');
  // 페이지 접근 오버라이드 상태
  const [pageAccessOverrides, setPageAccessOverrides] = useState<PageAccessOverrideRecord[]>([]);
  const [showPageAccessForm, setShowPageAccessForm] = useState(false);
  const [paUsers, setPaUsers] = useState<{ id: string; name: string | null; email: string | null; plan: string }[]>([]);
  const [paFormUserId, setPaFormUserId] = useState('');
  const [paFormPagePath, setPaFormPagePath] = useState('/reports');
  const [paFormAccess, setPaFormAccess] = useState<'ALLOW' | 'DENY'>('ALLOW');
  const [paFormReason, setPaFormReason] = useState('');
  const [paFormExpiresAt, setPaFormExpiresAt] = useState('');
  const [overviewData, setOverviewData] = useState<any>(null);
  const [complianceStats, setComplianceStats] = useState<any[]>([]);
  const [scanStats, setScanStats] = useState<any>(null);
  const [activitySubTab, setActivitySubTab] = useState('all');

  useEffect(() => {
    loadData();
    if (activeTab === 'compliance') loadCompliance();
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadData = async () => {
    setLoading(true);

    // ============================================================
    // 페이지 접근 제어 탭은 별도 API로 데이터 로드
    // ============================================================
    if (activeTab === 'page-access') {
      try {
        const [overridesRes, usersRes] = await Promise.all([
          fetch('/api/admin/page-access'),
          fetch('/api/admin?tab=users'),
        ]);
        if (overridesRes.ok) {
          const data = await overridesRes.json();
          setPageAccessOverrides(data.overrides || []);
        }
        if (usersRes.ok) {
          const data = await usersRes.json();
          setPaUsers((data.users || []).map((u: any) => ({ id: u.id, name: u.name, email: u.email, plan: u.plan })));
        }
      } catch { /* ignore */ }
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/admin?tab=${activeTab}`);
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        if (data.users) setUsers(data.users);
        if (data.subscriptions) setSubscriptions(data.subscriptions);
        if (data.scans) {
          // Apply filters if any
          let filteredScans = data.scans;
          if (scanFilters.status) {
            filteredScans = filteredScans.filter((scan: ScanRecord) => scan.status === scanFilters.status);
          }
          if (scanFilters.startDate) {
            filteredScans = filteredScans.filter((scan: ScanRecord) => 
              new Date(scan.createdAt) >= new Date(scanFilters.startDate)
            );
          }
          if (scanFilters.endDate) {
            filteredScans = filteredScans.filter((scan: ScanRecord) => 
              new Date(scan.createdAt) <= new Date(scanFilters.endDate)
            );
          }
          setScans(filteredScans);
        }
        if (data.inquiries) setInquiries(data.inquiries);
        if (data.notices) setNotices(data.notices);
        if (data.manuals) setManuals(data.manuals);
        if (data.assets) setAssets(data.assets);
        if (data.scripts) setScripts(data.scripts);
        if (data.reports) setReports(data.reports);
        if (data.compliance) setComplianceItems(data.compliance);
        if (data.overview) setOverviewData(data.overview);
      }
    } catch { /* ignore */ }
    setLoading(false);
    if (activeTab === 'overview') loadOverview();
    if (activeTab === 'compliance') loadComplianceStats();
    if (activeTab === 'scans') loadScanStats();
  };

  const loadOverview = async () => {
    try {
      const res = await fetch('/api/admin?tab=overview');
      if (res.ok) {
        const data = await res.json();
        setOverviewData(data.overview);
      }
    } catch { /* ignore */ }
  };

  const loadComplianceStats = async () => {
    try {
      const res = await fetch('/api/admin?tab=compliance-stats');
      if (res.ok) {
        const data = await res.json();
        setComplianceStats(data.items || []);
      }
    } catch { /* ignore */ }
  };

  const loadScanStats = async () => {
    try {
      const res = await fetch('/api/admin?tab=scan-stats');
      if (res.ok) {
        const data = await res.json();
        setScanStats(data.scanStats);
      }
    } catch { /* ignore */ }
  };

  const loadCompliance = async () => {
    try {
      const params = new URLSearchParams();
      if (compSearch) params.append('search', compSearch);
      if (compDomain) params.append('domain', compDomain);
      if (compArea) params.append('area', compArea);
      const res = await fetch(`/api/compliance?${params}`);
      if (res.ok) {
        const data = await res.json();
        setComplianceItems(data.items);
      }
    } catch { /* ignore */ }
  };

  const handleCreateCompliance = async () => {
    if (!compForm.code || !compForm.domain || !compForm.area || !compForm.title) return;
    try {
      const res = await fetch('/api/compliance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(compForm),
      });
      if (res.ok) {
        setShowCompForm(false);
        setCompForm({ code: '', domain: '', area: '', title: '', objective: '', description: '', requirement: '', keyChecks: '', order: 0 });
        loadCompliance();
      }
    } catch { /* ignore */ }
  };

  const handleUpdateCompliance = async (id: string) => {
    try {
      const res = await fetch('/api/compliance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...compForm }),
      });
      if (res.ok) {
        setEditingComp(null);
        setCompForm({ code: '', domain: '', area: '', title: '', objective: '', description: '', requirement: '', keyChecks: '', order: 0 });
        loadCompliance();
      }
    } catch { /* ignore */ }
  };

  const handleDeleteCompliance = async (id: string) => {
    if (!confirm('정말 이 통제항목을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/compliance?id=${id}`, { method: 'DELETE' });
      if (res.ok) loadCompliance();
    } catch { /* ignore */ }
  };

  const applyScanFilters = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/bulk-delete-scans?dateRange=${scanFilters.startDate},${scanFilters.endDate}&status=${scanFilters.status}`);
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const handleBulkDeleteScans = async () => {
    if (selectedScans.length === 0) return;
    
    if (!confirm(`${selectedScans.length}개의 진단 내역을 삭제하시겠습니까?`)) return;
    
    try {
      const res = await fetch('/api/admin/bulk-delete-scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedScans }),
      });
      
      if (res.ok) {
        setSelectedScans([]);
        loadData();
      }
    } catch { /* ignore */ }
  };

   const handleSaveUser = async (userId: string) => {
     setSaving(true);
     try {
       const res = await fetch('/api/admin', {
         method: 'PATCH',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ action: 'updateUser', userId, plan: editPlan, role: editRole }),
       });
       if (res.ok) { setEditingUser(null); loadData(); }
     } catch { /* ignore */ }
     setSaving(false);
   };

   const handleResetPasswordClick = (userId: string) => {
     setResetPwUserId(userId);
     setResetPwNewPassword('');
     setResetPwConfirmPassword('');
     setResetPwError('');
     setShowResetPwModal(true);
   };

   const handleResetPasswordConfirm = async () => {
     if (resetPwNewPassword.length < 8) {
       setResetPwError('비밀번호는 최소 8자 이상이어야 합니다.');
       return;
     }
     if (resetPwNewPassword !== resetPwConfirmPassword) {
       setResetPwError('비밀번호가 일치하지 않습니다.');
       return;
     }
     if (!confirm('정말 사용자의 비밀번호를 초기화하시겠습니까?')) return;
     
     try {
       const res = await fetch('/api/admin', {
         method: 'PATCH',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ action: 'resetPassword', userId: resetPwUserId, newPassword: resetPwNewPassword }),
       });
       if (res.ok) {
         alert('비밀번호가 성공적으로 초기화되었습니다.');
         setShowResetPwModal(false);
       } else {
         const errorData = await res.json();
         setResetPwError(errorData.message || '비밀번호 초기화에 실패했습니다.');
       }
     } catch (error) {
       console.error('Reset password error:', error);
       setResetPwError('비밀번호 초기화 중 오류가 발생했습니다.');
     }
   };

   const handleDeleteUser = async (userId: string) => {
     if (!confirm('정말 이 사용자를 삭제하시겠습니까?')) return;
     try {
       const res = await fetch(`/api/admin?userId=${userId}`, { method: 'DELETE' });
       if (res.ok) loadData();
     } catch { /* ignore */ }
   };

  const handleCreateNotice = async () => {
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'createNotice', title: noticeTitle, content: noticeContent, type: noticeType, pinned: noticePinned }),
      });
      if (res.ok) { setNoticeTitle(''); setNoticeContent(''); setNoticeType('GENERAL'); setNoticePinned(false); setShowNoticeForm(false); loadData(); }
    } catch { /* ignore */ }
  };

  const handleUpdateNotice = async () => {
    if (!editingNotice || !editNoticeTitle.trim() || !editNoticeContent.trim()) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateNotice', id: editingNotice, title: editNoticeTitle, content: editNoticeContent, type: editNoticeType, pinned: editNoticePinned }),
      });
      if (res.ok) { setEditingNotice(null); setEditNoticeTitle(''); setEditNoticeContent(''); setEditNoticeType('GENERAL'); setEditNoticePinned(false); loadData(); }
    } catch { /* ignore */ }
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!confirm('정말 이 공지사항을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?noticeId=${noticeId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch { /* ignore */ }
  };

  const handleAnswerInquiry = async (inquiryId: string) => {
    if (!inquiryAnswer.trim()) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateInquiry', id: inquiryId, answer: inquiryAnswer, status: 'ANSWERED' }),
      });
      if (res.ok) { setEditingInquiry(null); setInquiryAnswer(''); loadData(); }
    } catch { /* ignore */ }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    if (!confirm('정말 이 문의사항을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?inquiryId=${inquiryId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch { /* ignore */ }
  };

  const handleDeleteScan = async (scanId: string) => {
    if (!confirm('정말 이 진단 기록을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?scanId=${scanId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch { /* ignore */ }
  };

  const handleDeleteScript = async (scriptId: string) => {
    if (!confirm('정말 이 스크립트를 삭제하시겠습니까?\n연결된 모든 점검 항목도 함께 삭제됩니다.')) return;
    try {
      const res = await fetch(`/api/admin?scriptId=${scriptId}`, { method: 'DELETE' });
      if (res.ok) { loadData(); if (expandedScript === scriptId) setExpandedScript(null); }
    } catch { /* ignore */ }
  };

  const handleLoadCheckItems = async (scriptId: string) => {
    if (scriptCheckItems[scriptId]) return;
    setLoadingItems(scriptId);
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}/items`);
      if (res.ok) {
        const data = await res.json();
        setScriptCheckItems(prev => ({ ...prev, [scriptId]: data.items }));
      }
    } catch { /* ignore */ }
    setLoadingItems(null);
  };

  const handleCreateCheckItem = async (scriptId: string) => {
    if (!itemForm.category || !itemForm.checkName) return;
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemForm),
      });
      if (res.ok) {
        setItemForm({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 });
        setShowItemForm(null);
        const itemsRes = await fetch(`/api/admin/scripts/${scriptId}/items`);
        if (itemsRes.ok) {
          const data = await itemsRes.json();
          setScriptCheckItems(prev => ({ ...prev, [scriptId]: data.items }));
        }
        loadData();
      }
    } catch { /* ignore */ }
  };

  const handleUpdateCheckItem = async (itemId: string, scriptId: string) => {
    if (!editItemForm.category || !editItemForm.checkName) return;
    try {
      const res = await fetch(`/api/admin/scripts/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editItemForm),
      });
      if (res.ok) {
        setEditingItem(null);
        setEditItemForm({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 });
        const itemsRes = await fetch(`/api/admin/scripts/${scriptId}/items`);
        if (itemsRes.ok) {
          const data = await itemsRes.json();
          setScriptCheckItems(prev => ({ ...prev, [scriptId]: data.items }));
        }
        loadData();
      }
    } catch { /* ignore */ }
  };

  const handleDeleteCheckItem = async (itemId: string, scriptId: string) => {
    if (!confirm('정말 이 점검 항목을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/scripts/items/${itemId}`, { method: 'DELETE' });
      if (res.ok) {
        setScriptCheckItems(prev => ({
          ...prev,
          [scriptId]: (prev[scriptId] || []).filter(item => item.id !== itemId)
        }));
        loadData();
      }
    } catch { /* ignore */ }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('정말 이 보고서를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?reportId=${reportId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch { /* ignore */ }
  };

   const handleDeleteManual = async (manualId: string) => {
     if (!confirm('정말 이 운영명세서를 삭제하시겠습니까?')) return;
     try {
       const res = await fetch(`/api/admin?manualId=${manualId}`, { method: 'DELETE' });
       if (res.ok) loadData();
     } catch { /* ignore */ }
   };

   const handleCreateScript = async () => {
     if (!scriptForm.assetType || !scriptForm.fileName) return;
     try {
       const res = await fetch('/api/admin', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
           action: 'createScript',
           assetType: scriptForm.assetType,
           fileName: scriptForm.fileName,
           version: scriptForm.version || '1.0',
           description: scriptForm.description || null,
         })
       });
       if (res.ok) {
         setScriptForm({ assetType: '', fileName: '', version: '', description: '' });
         setShowScriptForm(false);
         loadData();
       }
     } catch (error) {
       console.error('Failed to create script:', error);
     }
   };

    const handleUpdateScript = async () => {
      if (!editingScript || !editScriptForm) return;
      try {
        const res = await fetch('/api/admin', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'updateScript',
            scriptId: editingScript,
            assetType: editScriptForm.assetType,
            fileName: editScriptForm.fileName,
            version: editScriptForm.version,
            description: editScriptForm.description,
          })
        });
        if (res.ok) {
          setEditingScript(null);
          setEditScriptForm({ assetType: '', fileName: '', version: '', description: '', isActive: true });
          loadData();
        }
      } catch (error) {
        console.error('Failed to update script:', error);
      }
    };

  const handleCreateAsset = async () => {
    if (!assetForm.name || !assetForm.address) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'createAsset', ...assetForm }),
      });
      if (res.ok) { setShowAssetForm(false); setAssetForm({ name: '', type: 'SERVER', address: '', description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '' }); loadData(); }
    } catch { /* ignore */ }
  };

  const handleUpdateAsset = async () => {
    if (!editingAsset || !editAssetForm.name) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateAsset', id: editingAsset, ...editAssetForm }),
      });
      if (res.ok) { setEditingAsset(null); loadData(); }
    } catch { /* ignore */ }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm('정말 이 자산을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?assetId=${assetId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch { /* ignore */ }
  };

  const handleCreateReport = async () => {
    if (!reportForm.title || !reportForm.content) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'createReport', ...reportForm }),
      });
      if (res.ok) { setShowReportForm(false); setReportForm({ title: '', type: 'summary', content: '' }); loadData(); }
    } catch { /* ignore */ }
  };

  const handleUpdateReport = async () => {
    if (!editingReport || !editReportForm.title) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateReport', id: editingReport, ...editReportForm }),
      });
      if (res.ok) { setEditingReport(null); loadData(); }
    } catch { /* ignore */ }
  };

  const handleUpdateScan = async (scanId: string) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateScan', scanId, score: editScanScore, status: editScanStatus }),
      });
      if (res.ok) { setEditingScan(null); loadData(); }
    } catch { /* ignore */ }
  };

  // ============================================================
  // 페이지 접근 오버라이드 핸들러
  // ============================================================

  /**
   * 새 페이지 접근 오버라이드 저장
   */
  const handleCreatePageAccessOverride = async () => {
    if (!paFormUserId || !paFormPagePath) {
      alert('사용자와 페이지를 선택해주세요.');
      return;
    }
    try {
      const res = await fetch('/api/admin/page-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: paFormUserId,
          pagePath: paFormPagePath,
          access: paFormAccess,
          reason: paFormReason || null,
          expiresAt: paFormExpiresAt ? new Date(paFormExpiresAt).toISOString() : null,
        }),
      });
      if (res.ok) {
        setShowPageAccessForm(false);
        setPaFormUserId('');
        setPaFormPagePath('/reports');
        setPaFormAccess('ALLOW');
        setPaFormReason('');
        setPaFormExpiresAt('');
        loadPageAccessOverrides();
      } else {
        const err = await res.json();
        alert(err.message || '저장에 실패했습니다.');
      }
    } catch (error) {
      console.error('[PageAccess Create Error]', error);
      alert('오류가 발생했습니다.');
    }
  };

  /**
   * 오버라이드 목록 다시 불러오기
   */
  const loadPageAccessOverrides = async () => {
    try {
      const res = await fetch('/api/admin/page-access');
      if (res.ok) {
        const data = await res.json();
        setPageAccessOverrides(data.overrides || []);
      }
    } catch { /* ignore */ }
  };

  /**
   * 오버라이드 삭제
   */
  const handleDeletePageAccessOverride = async (id: string) => {
    if (!confirm('정말 이 접근 제어 설정을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/page-access?id=${id}`, { method: 'DELETE' });
      if (res.ok) loadPageAccessOverrides();
    } catch { /* ignore */ }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">관리자 대시보드</h1>

      {/* 통계 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Card className="text-center p-3"><p className="text-[10px] text-slate-400 mb-1">전체 회원</p><p className="text-2xl font-bold text-cyan-400">{stats.totalUsers}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-slate-400 mb-1">Pro</p><p className="text-2xl font-bold text-cyan-400">{stats.proUsers}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-slate-400 mb-1">Enterprise</p><p className="text-2xl font-bold text-cyan-400">{stats.enterpriseUsers}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-slate-400 mb-1">MRR</p><p className="text-lg font-bold text-green-400">₩{stats.mrr.toLocaleString()}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-slate-400 mb-1">진단</p><p className="text-2xl font-bold text-white">{stats.totalScans}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-slate-400 mb-1">문의(대기)</p><p className="text-2xl font-bold text-amber-400">{stats.pendingInquiries}</p></Card>
        </div>
      )}

      {/* 탭 - 반응형 스크롤 */}
      <div className="flex gap-2 border-b border-slate-700 pb-2 overflow-x-auto scrollbar-thin" role="tablist" aria-label="관리자 메뉴">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex-shrink-0 ${activeTab === tab.id ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
          >
            {tab.label}
          </button>
        ))}
        <a href="/admin/logs" className="px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex-shrink-0 bg-slate-700 text-slate-300 hover:bg-slate-600">
          로그 관리
        </a>
        <a href="/admin/cve" className="px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex-shrink-0 bg-slate-700 text-slate-300 hover:bg-slate-600">
          CVE/CWE 관리
        </a>
      </div>

      {/* 통합 통계 */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {overviewData ? (
            <>
              {/* 상단 통계 카드 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">전체 사용자</p>
                  <p className="text-2xl font-bold text-white">{overviewData.totalUsers}</p>
                  <p className="text-[10px] text-slate-500">FREE {overviewData.freeUsers} / PRO {overviewData.proUsers} / ENTERPRISE {overviewData.enterpriseUsers}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">자산 / 진단</p>
                  <p className="text-2xl font-bold text-cyan-400">{overviewData.totalAssets} / {overviewData.totalDiagnostics}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">서버 진단</p>
                  <p className="text-2xl font-bold text-emerald-400">{overviewData.totalScans}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">월간 반복 수익(MRR)</p>
                  <p className="text-2xl font-bold text-amber-400">₩{(overviewData.mrr || 0).toLocaleString()}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">갭 분석</p>
                  <p className="text-2xl font-bold text-purple-400">{overviewData.totalGapAnalyses}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">운영명세서</p>
                  <p className="text-2xl font-bold text-blue-400">{overviewData.totalManuals}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">보고서</p>
                  <p className="text-2xl font-bold text-rose-400">{overviewData.totalReports}</p>
                </Card>
                <Card className="text-center p-4">
                  <p className="text-[10px] text-slate-400 mb-1">문의 / 공지</p>
                  <p className="text-2xl font-bold text-white">{overviewData.totalInquiries} / {overviewData.totalNotices}</p>
                  {overviewData.pendingInquiries > 0 && (
                    <p className="text-[10px] text-red-400 mt-1">미답변 {overviewData.pendingInquiries}건</p>
                  )}
                </Card>
              </div>

              {/* 최근 활동 내역 서브 탭 */}
              <Card>
                <h3 className="text-sm font-bold mb-3 text-slate-300">최근 활동 내역 (30일)</h3>
                <>
                  <div className="flex gap-1 mb-4 border-b border-slate-700 pb-2">
                    {[
                      { id: 'all', label: '전체 활동', count: (overviewData.recentActivity || []).length },
                      { id: 'notifications', label: '알림 내역', count: (overviewData.recentNotifications || []).length },
                      { id: 'admin', label: '관리자 활동', count: (overviewData.adminActivities || []).length },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => setActivitySubTab(sub.id)}
                        className={`px-3 py-1.5 rounded text-[11px] font-bold transition flex-shrink-0 ${activitySubTab === sub.id ? 'bg-cyan-500/20 text-cyan-300 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
                      >
                        {sub.label} ({sub.count})
                      </button>
                    ))}
                  </div>

                      {activitySubTab === 'all' && (
                        overviewData.recentActivity && overviewData.recentActivity.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-xs text-left">
                              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                                <tr>
                                  <th className="px-3 py-2">사용자</th>
                                  <th className="px-3 py-2">권한</th>
                                  <th className="px-3 py-2">유형</th>
                                  <th className="px-3 py-2">내용</th>
                                  <th className="px-3 py-2">대상</th>
                                  <th className="px-3 py-2">IP</th>
                                  <th className="px-3 py-2">일시</th>
                                </tr>
                              </thead>
                              <tbody>
                                {overviewData.recentActivity.slice(0, 30).map((log: any, idx: number) => (
                                  <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                                    <td className="px-3 py-2 text-slate-300 whitespace-nowrap">{log.user?.name || log.user?.email || '-'}</td>
                                    <td className="px-3 py-2">
                                      {log.user?.role === 'ADMIN' ? (
                                        <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded">ADMIN</span>
                                      ) : (
                                        <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">USER</span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2">
                                      <Badge level={log.type === 'LOGIN' ? 'low' : log.type === 'ADMIN_ACTION' ? 'high' : log.type === 'GAP_UPDATE' ? 'medium' : log.type === 'SCAN_UPLOAD' ? 'high' : 'neutral'}>{log.type}</Badge>
                                    </td>
                                    <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate" title={log.action || ''}>{log.action || '-'}</td>
                                    <td className="px-3 py-2 text-slate-500 max-w-[120px] truncate" title={log.target || ''}>{log.target || '-'}</td>
                                    <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.ip || '-'}</td>
                                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 text-center py-4">최근 활동이 없습니다.</p>
                        )
                      )}

                      {activitySubTab === 'notifications' && (
                        overviewData.recentNotifications && overviewData.recentNotifications.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-xs text-left">
                              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                                <tr>
                                  <th className="px-3 py-2">수신자</th>
                                  <th className="px-3 py-2">권한</th>
                                  <th className="px-3 py-2">유형</th>
                                  <th className="px-3 py-2">제목</th>
                                  <th className="px-3 py-2">메시지</th>
                                  <th className="px-3 py-2">읽음</th>
                                  <th className="px-3 py-2">일시</th>
                                </tr>
                              </thead>
                              <tbody>
                                {overviewData.recentNotifications.slice(0, 30).map((n: any, idx: number) => (
                                  <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                                    <td className="px-3 py-2 text-slate-300 whitespace-nowrap">{n.user?.name || n.user?.email || '-'}</td>
                                    <td className="px-3 py-2">
                                      {n.user?.role === 'ADMIN' ? (
                                        <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded">ADMIN</span>
                                      ) : (
                                        <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">USER</span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2">
                                      <Badge level={n.type === 'upgrade_request' || n.type === 'payment_complete_admin' ? 'high' : n.type === 'PAYMENT' ? 'medium' : 'neutral'}>{n.type}</Badge>
                                    </td>
                                    <td className="px-3 py-2 text-slate-200 max-w-[150px] truncate font-medium" title={n.title || ''}>{n.title || '-'}</td>
                                    <td className="px-3 py-2 text-slate-400 max-w-[250px] truncate" title={n.message || ''}>{n.message || '-'}</td>
                                    <td className="px-3 py-2">
                                      {n.isRead ? (
                                        <span className="text-[10px] text-green-400">읽음</span>
                                      ) : (
                                        <span className="text-[10px] text-amber-400 font-bold">안읽음</span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(n.createdAt).toLocaleString('ko-KR')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 text-center py-4">알림 내역이 없습니다.</p>
                        )
                      )}

                      {activitySubTab === 'admin' && (
                        overviewData.adminActivities && overviewData.adminActivities.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-xs text-left">
                              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                                <tr>
                                  <th className="px-3 py-2">관리자</th>
                                  <th className="px-3 py-2">유형</th>
                                  <th className="px-3 py-2">내용</th>
                                  <th className="px-3 py-2">대상</th>
                                  <th className="px-3 py-2">IP</th>
                                  <th className="px-3 py-2">User-Agent</th>
                                  <th className="px-3 py-2">일시</th>
                                </tr>
                              </thead>
                              <tbody>
                                {overviewData.adminActivities.slice(0, 30).map((log: any, idx: number) => (
                                  <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                                    <td className="px-3 py-2 text-red-300 whitespace-nowrap font-medium">{log.user?.name || log.user?.email || '-'}</td>
                                    <td className="px-3 py-2">
                                      <Badge level={log.type === 'ADMIN_ACTION' ? 'high' : log.type === 'LOGIN' ? 'low' : 'medium'}>{log.type}</Badge>
                                    </td>
                                    <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate" title={log.action || ''}>{log.action || '-'}</td>
                                    <td className="px-3 py-2 text-slate-400 max-w-[120px] truncate" title={log.target || ''}>{log.target || '-'}</td>
                                    <td className="px-3 py-2 text-slate-500 text-[10px] font-mono">{log.ip || '-'}</td>
                                    <td className="px-3 py-2 text-slate-600 max-w-[150px] truncate text-[10px]" title={log.userAgent || ''}>{log.userAgent || '-'}</td>
                                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 text-center py-4">관리자 활동 내역이 없습니다.</p>
                        )
                      )}
                  </>
              </Card>
            </>
          ) : (
            <Card className="text-center py-12">
              <p className="text-slate-500">데이터를 불러오는 중...</p>
            </Card>
          )}
        </div>
      )}

      {/* 회원 관리 */}
      {activeTab === 'users' && (
        <Card>
          <h3 className="text-sm font-bold mb-4 text-slate-300">전체 회원 목록 ({users.length}명)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                <tr>
                  <th className="px-3 py-2 text-slate-300">이름</th><th className="px-3 py-2 text-slate-300">이메일</th><th className="px-3 py-2 text-slate-300">권한</th>
                  <th className="px-3 py-2 text-slate-300">플랜</th><th className="px-3 py-2 text-slate-300">자산</th><th className="px-3 py-2 text-slate-300">진단</th>
                  <th className="px-3 py-2 text-slate-300">가입일</th><th className="px-3 py-2 text-slate-300">관리</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                    <td className="px-3 py-2 font-medium text-white">{user.name || '-'}</td>
                    <td className="px-3 py-2 text-slate-400">{user.email}</td>
                    <td className="px-3 py-2">
                      {editingUser === user.id ? (
                        <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                          <option value="USER">USER</option><option value="ADMIN">ADMIN</option>
                        </select>
                      ) : <Badge level={user.role === 'ADMIN' ? 'critical' : 'neutral'}>{user.role}</Badge>}
                    </td>
                    <td className="px-3 py-2">
                      {editingUser === user.id ? (
                        <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                          <option value="FREE">FREE</option><option value="PRO">PRO</option><option value="ENTERPRISE">ENTERPRISE</option>
                        </select>
                      ) : <Badge level={user.plan === 'ENTERPRISE' ? 'high' : user.plan === 'PRO' ? 'medium' : 'low'}>{user.plan}</Badge>}
                    </td>
                    <td className="px-3 py-2 text-slate-300">{user._count.assets}</td>
                    <td className="px-3 py-2 text-slate-300">{user._count.scanUploads}</td>
                    <td className="px-3 py-2 text-slate-400">{new Date(user.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td className="px-3 py-2">
                    {editingUser === user.id ? (
                      <div className="flex gap-1">
                        <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" isLoading={saving} onClick={() => handleSaveUser(user.id)}>저장</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingUser(null)}>취소</Button>
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingUser(user.id); setEditPlan(user.plan); setEditRole(user.role); }}>수정</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleResetPasswordClick(user.id)}>비밀번호 초기화</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteUser(user.id)}>삭제</Button>
                      </div>
                    )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && <div className="text-center py-8 text-slate-500">가입된 회원이 없습니다.</div>}
          </div>
        </Card>
      )}

        {/* 결제 관리 */}
        {activeTab === 'payments' && (
          <Card>
            <h3 className="text-sm font-bold mb-4 text-slate-300">결제 내역 관리 ({subscriptions.length}건)</h3>
            
            {/* 필터 */}
            <div className="flex gap-2 mb-4">
              <select
                className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
              >
                <option value="">전체 상태</option>
                <option value="pending">대기</option>
                <option value="completed">승인완료</option>
                <option value="rejected">거절</option>
                <option value="refunded">환불</option>
                <option value="cancelled">취소</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2 text-slate-300">사용자</th>
                    <th className="px-3 py-2 text-slate-300">회사</th>
                    <th className="px-3 py-2 text-slate-300">플랜</th>
                    <th className="px-3 py-2 text-slate-300">금액</th>
                    <th className="px-3 py-2 text-slate-300">결제ID</th>
                    <th className="px-3 py-2 text-slate-300">상태</th>
                    <th className="px-3 py-2 text-slate-300">신청일</th>
                    <th className="px-3 py-2 text-slate-300">승인일</th>
                    <th className="px-3 py-2 text-slate-300">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions
                    .filter(s => !paymentFilter || s.paymentStatus === paymentFilter)
                    .map((sub) => (
                    <tr key={sub.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                      <td className="px-3 py-2 font-medium text-white">{sub.user.name || sub.user.email}</td>
                      <td className="px-3 py-2 text-slate-400">{sub.user.company || '-'}</td>
                      <td className="px-3 py-2">
                        <Badge level={sub.plan === 'ENTERPRISE' ? 'high' : sub.plan === 'PRO' ? 'medium' : 'low'}>{sub.plan}</Badge>
                      </td>
                      <td className="px-3 py-2 text-white font-medium">
                        {sub.amount ? `${sub.amount.toLocaleString()} ${sub.currency}` : '-'}
                      </td>
                      <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{sub.paymentId || '-'}</td>
                      <td className="px-3 py-2">
                        <Badge level={
                          sub.paymentStatus === 'completed' ? 'low' :
                          sub.paymentStatus === 'pending' ? 'medium' :
                          sub.paymentStatus === 'refunded' ? 'high' :
                          'critical'
                        }>
                          {sub.paymentStatus === 'completed' ? '승인완료' :
                           sub.paymentStatus === 'pending' ? '대기' :
                           sub.paymentStatus === 'rejected' ? '거절' :
                           sub.paymentStatus === 'refunded' ? '환불' :
                           sub.paymentStatus === 'cancelled' ? '취소' : sub.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-slate-400">{new Date(sub.createdAt).toLocaleDateString('ko-KR')}</td>
                      <td className="px-3 py-2 text-slate-400">{sub.approvedAt ? new Date(sub.approvedAt).toLocaleDateString('ko-KR') : '-'}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1">
                          {sub.paymentStatus === 'pending' && (
                            <>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-green-400 border-green-700"
                                onClick={async () => {
                                  const res = await fetch('/api/admin', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ action: 'approvePayment', subscriptionId: sub.id }),
                                  });
                                  if (res.ok) loadData();
                                }}
                              >승인</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700"
                                onClick={async () => {
                                  if (!confirm('정말 이 결제를 거절하시겠습니까?')) return;
                                  const res = await fetch('/api/admin', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ action: 'rejectPayment', subscriptionId: sub.id }),
                                  });
                                  if (res.ok) loadData();
                                }}
                              >거절</Button>
                            </>
                          )}
                          {sub.paymentStatus === 'completed' && (
                            <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-amber-400 border-amber-700"
                              onClick={() => {
                                setRefundSubId(sub.id);
                                setRefundReason('');
                                setShowRefundModal(true);
                              }}
                            >환불</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subscriptions.length === 0 && <div className="text-center py-8 text-slate-500">결제 내역이 없습니다.</div>}
            </div>
          </Card>
        )}

        {/* 서버진단 관리 */}
        {activeTab === 'scans' && (
          <Card>
            <h3 className="text-sm font-bold mb-4 text-slate-300">서버진단 이력 ({scans.length}건)</h3>

            {/* 진단 통계 요약 */}
            {scanStats && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                  <p className="text-[10px] text-slate-400">평균 점수</p>
                  <p className="text-lg font-bold text-cyan-400">{scanStats.avgScore}점</p>
                </div>
                <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                  <p className="text-[10px] text-slate-400">치명적</p>
                  <p className="text-lg font-bold text-red-400">{scanStats.totalCritical}</p>
                </div>
                <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                  <p className="text-[10px] text-slate-400">높음</p>
                  <p className="text-lg font-bold text-orange-400">{scanStats.totalHigh}</p>
                </div>
                <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                  <p className="text-[10px] text-slate-400">중간</p>
                  <p className="text-lg font-bold text-amber-400">{scanStats.totalMedium}</p>
                </div>
                <div className="p-3 bg-slate-800 border border-slate-700 rounded-lg text-center">
                  <p className="text-[10px] text-slate-400">낮음</p>
                  <p className="text-lg font-bold text-emerald-400">{scanStats.totalLow}</p>
                </div>
              </div>
            )}

            {/* 검색 및 필터 */}
           <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
             <select 
               className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
               value={scanFilters.status}
               onChange={(e) => setScanFilters({...scanFilters, status: e.target.value})}
             >
               <option value="">모든 상태</option>
               <option value="raw">RAW</option>
               <option value="analyzed">분석 완료</option>
               <option value="failed">실패</option>
             </select>
             <input
               type="date"
               className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
               value={scanFilters.startDate}
               onChange={(e) => setScanFilters({...scanFilters, startDate: e.target.value})}
             />
             <input
               type="date"
               className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
               value={scanFilters.endDate}
               onChange={(e) => setScanFilters({...scanFilters, endDate: e.target.value})}
             />
             <Button onClick={applyScanFilters} variant="outline">필터 적용</Button>
           </div>

           {/* 대량 삭제 버튼 */}
           {selectedScans.length > 0 && (
             <div className="flex items-center gap-2 mb-4">
               <Button 
                 variant="danger" 
                 onClick={handleBulkDeleteScans}
                 size="sm"
               >
                 {selectedScans.length}개 삭제
               </Button>
               <span className="text-xs text-slate-400">
                 {selectedScans.length}개 항목 선택됨
               </span>
             </div>
           )}

           <div className="overflow-x-auto">
             <table className="min-w-full text-xs text-left">
               <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                 <tr>
                   <th className="px-3 py-2">
                     <input 
                       type="checkbox" 
                       checked={selectedScans.length === scans.length && scans.length > 0}
                       onChange={() => setSelectedScans(
                         selectedScans.length === scans.length && scans.length > 0 
                           ? [] 
                           : scans.map(scan => scan.id)
                       )}
                     />
                   </th>
                   <th className="px-3 py-2 text-slate-300">파일</th>
                   <th className="px-3 py-2 text-slate-300">사용자</th>
                   <th className="px-3 py-2 text-slate-300">자산</th>
                   <th className="px-3 py-2 text-slate-300">점수</th>
                   <th className="px-3 py-2 text-slate-300">취약점</th>
                   <th className="px-3 py-2 text-slate-300">상태</th>
                   <th className="px-3 py-2 text-slate-300">날짜</th>
                   <th className="px-3 py-2 text-slate-300">관리</th>
                 </tr>
               </thead>
               <tbody>
                  {scans.map((scan) => (
                    <tr key={scan.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                      {editingScan === scan.id ? (
                        <>
                          <td className="px-3 py-2">
                            <input type="checkbox" disabled />
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{scan.fileName}</td>
                          <td className="px-3 py-2 text-slate-300">{scan.user.name || scan.user.email}</td>
                          <td className="px-3 py-2 text-slate-400">{scan.asset?.name || '-'}</td>
                          <td className="px-3 py-2">
                            <input type="number" value={editScanScore} onChange={(e) => setEditScanScore(parseInt(e.target.value) || 0)} className="w-16 bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white text-center" min={0} max={100} />
                          </td>
                          <td className="px-3 py-2 text-xs">
                            <div className="flex gap-1">
                              {scan.critical > 0 && <span className="bg-red-600 text-white px-1 rounded">C:{scan.critical}</span>}
                              {scan.high > 0 && <span className="bg-orange-600 text-white px-1 rounded">H:{scan.high}</span>}
                              {scan.medium > 0 && <span className="bg-yellow-600 text-white px-1 rounded">M:{scan.medium}</span>}
                              {scan.low > 0 && <span className="bg-blue-600 text-white px-1 rounded">L:{scan.low}</span>}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <select value={editScanStatus} onChange={(e) => setEditScanStatus(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                              <option value="raw">RAW</option><option value="analyzed">analyzed</option><option value="failed">failed</option>
                            </select>
                          </td>
                          <td className="px-3 py-2 text-slate-400">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleUpdateScan(scan.id)}>저장</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingScan(null)}>취소</Button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-2">
                            <input 
                              type="checkbox" 
                              checked={selectedScans.includes(scan.id)}
                              onChange={() => setSelectedScans(
                                selectedScans.includes(scan.id)
                                  ? selectedScans.filter(id => id !== scan.id)
                                  : [...selectedScans, scan.id]
                              )}
                            />
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{scan.fileName}</td>
                          <td className="px-3 py-2 text-slate-300">{scan.user.name || scan.user.email}</td>
                          <td className="px-3 py-2 text-slate-400">{scan.asset?.name || '-'}</td>
                          <td className="px-3 py-2 font-bold text-white">
                            {scan.score !== null ? `${scan.score}점` : '-'}
                          </td>
                          <td className="px-3 py-2 text-xs">
                            <div className="flex gap-1">
                              {scan.critical > 0 && <span className="bg-red-600 text-white px-1 rounded">C:{scan.critical}</span>}
                              {scan.high > 0 && <span className="bg-orange-600 text-white px-1 rounded">H:{scan.high}</span>}
                              {scan.medium > 0 && <span className="bg-yellow-600 text-white px-1 rounded">M:{scan.medium}</span>}
                              {scan.low > 0 && <span className="bg-blue-600 text-white px-1 rounded">L:{scan.low}</span>}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <Badge level={scan.status === 'analyzed' ? 'low' : scan.status === 'failed' ? 'critical' : 'medium'}>
                              {scan.status === 'analyzed' ? '분석 완료' : scan.status === 'failed' ? '실패' : 'RAW'}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-slate-400">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingScan(scan.id); setEditScanScore(scan.score ?? 0); setEditScanStatus(scan.status); }}>수정</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteScan(scan.id)}>삭제</Button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
               </tbody>
             </table>
             {scans.length === 0 && <div className="text-center py-8 text-slate-500">진단 이력이 없습니다.</div>}
           </div>
         </Card>
       )}

        {/* 스크립트 관리 */}
        {activeTab === 'scripts' && (
          <div className="space-y-4">
            {/* Script Creation Form */}
            {showScriptForm && (
              <Card>
                <div className="space-y-3">
                  <h4 className="text-xs font-medium text-white">새 진단 스크립트 추가</h4>
                  <div className="space-y-1">
                    <label className="text-xs font-medium block text-slate-300">자산 유형</label>
                    <select
                      value={scriptForm.assetType}
                      onChange={(e) => setScriptForm({...scriptForm, assetType: e.target.value})}
                      className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                      required
                    >
                      <option value="">선택하세요</option>
                      <option value="SERVER">서버</option>
                      <option value="NETWORK">네트워크</option>
                      <option value="DATABASE">데이터베이스</option>
                      <option value="WEB">웹 애플리케이션</option>
                      <option value="CLOUD">클라우드</option>
                      <option value="ENDPOINT">엔드포인트</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium block text-slate-300">스크립트 파일명</label>
                    <input
                      type="text"
                      value={scriptForm.fileName}
                      onChange={(e) => setScriptForm({...scriptForm, fileName: e.target.value})}
                      className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                      placeholder="예: linux_security_check.sh"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium block text-slate-300">설명</label>
                    <textarea
                      value={scriptForm.description}
                      onChange={(e) => setScriptForm({...scriptForm, description: e.target.value})}
                      className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                      placeholder="스크립트에 대한 설명을 입력하세요"
                      rows={2}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium block text-slate-300">버전</label>
                      <input
                        type="text"
                        value={scriptForm.version}
                        onChange={(e) => setScriptForm({...scriptForm, version: e.target.value})}
                        className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                        placeholder="예: 1.0.0"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="primary" className="text-xs py-2" onClick={handleCreateScript}>
                      스크립트 추가
                    </Button>
                    <Button variant="outline" className="text-xs py-2" onClick={() => setShowScriptForm(false)}>
                      취소
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* Script list header */}
            {scripts.length > 0 && (
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-300">진단 스크립트 ({scripts.length}건)</h3>
                <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setShowScriptForm(true)}>
                  + 스크립트 추가
                </Button>
              </div>
            )}

            {scripts.length === 0 && !showScriptForm && (
              <Card className="text-center py-8">
                <p className="text-slate-500 mb-3">등록된 스크립트가 없습니다.</p>
                <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setShowScriptForm(true)}>
                  + 첫 스크립트 추가
                </Button>
              </Card>
            )}

            {scripts.map((script) => (
              <Card key={script.id}>
                {/* Script Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      onClick={() => {
                        if (expandedScript === script.id) {
                          setExpandedScript(null);
                        } else {
                          setExpandedScript(script.id);
                          handleLoadCheckItems(script.id);
                        }
                      }}
                      className="text-slate-400 hover:text-white transition shrink-0"
                    >
                      <svg className={`w-4 h-4 transition-transform ${expandedScript === script.id ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge level="neutral">{script.assetType}</Badge>
                        <span className="text-xs font-bold text-white truncate">{script.fileName}</span>
                        <span className="text-[10px] text-slate-500">v{script.version}</span>
                        {!script.isActive && <span className="text-[10px] text-red-400 bg-red-900/30 px-1.5 py-0.5 rounded">비활성</span>}
                      </div>
                      {script.description && (
                        <p className="text-[10px] text-slate-400 mt-1 truncate">{script.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden md:flex items-center gap-2 mr-2">
                      {script._count && (
                        <span className="text-[10px] text-slate-400">{script._count.checkItems || 0}개 항목</span>
                      )}
                      {script.itemStats && Object.keys(script.itemStats).length > 0 && (
                        <div className="flex gap-1">
                          {script.itemStats['critical'] > 0 && <span className="text-[10px] bg-red-600/30 text-red-300 px-1.5 rounded">{script.itemStats['critical']}C</span>}
                          {script.itemStats['high'] > 0 && <span className="text-[10px] bg-orange-600/30 text-orange-300 px-1.5 rounded">{script.itemStats['high']}H</span>}
                          {script.itemStats['medium'] > 0 && <span className="text-[10px] bg-yellow-600/30 text-yellow-300 px-1.5 rounded">{script.itemStats['medium']}M</span>}
                          {script.itemStats['low'] > 0 && <span className="text-[10px] bg-blue-600/30 text-blue-300 px-1.5 rounded">{script.itemStats['low']}L</span>}
                        </div>
                      )}
                    </div>
                    {editingScript === script.id ? (
                      <div className="flex gap-1">
                        <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={handleUpdateScript}>저장</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingScript(null); setEditScriptForm({ assetType: '', fileName: '', version: '', description: '', isActive: true }); }}>취소</Button>
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                          onClick={() => { setEditingScript(script.id); setEditScriptForm({ assetType: script.assetType, fileName: script.fileName, version: script.version, description: script.description || '', isActive: script.isActive ?? true }); }}>
                          수정
                        </Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteScript(script.id)}>
                          삭제
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline Edit Form */}
                {editingScript === script.id && (
                  <div className="mb-3 p-3 bg-slate-800/50 border border-slate-600 rounded-lg grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">자산 유형</label>
                      <select value={editScriptForm.assetType} onChange={(e) => setEditScriptForm({...editScriptForm, assetType: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white">
                        <option value="SERVER">SERVER</option><option value="NETWORK">NETWORK</option><option value="DATABASE">DATABASE</option><option value="WEB">WEB</option><option value="CLOUD">CLOUD</option><option value="ENDPOINT">ENDPOINT</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">파일명</label>
                      <input type="text" value={editScriptForm.fileName} onChange={(e) => setEditScriptForm({...editScriptForm, fileName: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">버전</label>
                      <input type="text" value={editScriptForm.version} onChange={(e) => setEditScriptForm({...editScriptForm, version: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">활성</label>
                      <select value={editScriptForm.isActive ? 'true' : 'false'} onChange={(e) => setEditScriptForm({...editScriptForm, isActive: e.target.value === 'true'})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white">
                        <option value="true">활성</option><option value="false">비활성</option>
                      </select>
                    </div>
                    <div className="md:col-span-2 lg:col-span-4">
                      <label className="text-[10px] text-slate-400 block mb-1">설명</label>
                      <textarea value={editScriptForm.description} onChange={(e) => setEditScriptForm({...editScriptForm, description: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" rows={1} />
                    </div>
                  </div>
                )}

                {/* Expanded Check Items */}
                {expandedScript === script.id && (
                  <div className="border-t border-slate-700 pt-3 mt-3">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold text-cyan-400">보안 점검 항목</h4>
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setShowItemForm(script.id); setItemForm({ category: '', checkName: '', description: '', command: '', expectedResult: '', severity: 'medium', remediation: '', order: 0 }); }}>
                        + 항목 추가
                      </Button>
                    </div>

                    {/* Add Check Item Form */}
                    {showItemForm === script.id && (
                      <div className="mb-3 p-3 bg-slate-800/50 border border-slate-600 rounded-lg space-y-2">
                        <h5 className="text-[10px] font-bold text-slate-300">새 점검 항목 추가</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">카테고리 *</label>
                            <select value={itemForm.category} onChange={(e) => setItemForm({...itemForm, category: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white">
                              <option value="">선택</option>
                              <option value="계정관리">계정관리</option>
                              <option value="서비스관리">서비스관리</option>
                              <option value="패치관리">패치관리</option>
                              <option value="로그관리">로그관리</option>
                              <option value="파일시스템">파일시스템</option>
                              <option value="네트워크">네트워크</option>
                              <option value="암호화">암호화</option>
                              <option value="접근제어">접근제어</option>
                              <option value="감사">감사</option>
                              <option value="세션관리">세션관리</option>
                              <option value="보안헤더">보안헤더</option>
                              <option value="IAM">IAM</option>
                              <option value="스토리지">스토리지</option>
                              <option value="엔드포인트보안">엔드포인트보안</option>
                              <option value="기타">기타</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">점검 항목명 *</label>
                            <input type="text" value={itemForm.checkName} onChange={(e) => setItemForm({...itemForm, checkName: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" placeholder="예: root 계정 원격 접속 제한" />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">심각도</label>
                            <select value={itemForm.severity} onChange={(e) => setItemForm({...itemForm, severity: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white">
                              <option value="critical">치명적(Critical)</option>
                              <option value="high">높음(High)</option>
                              <option value="medium">중간(Medium)</option>
                              <option value="low">낮음(Low)</option>
                            </select>
                          </div>
                          <div className="md:col-span-2 lg:col-span-3">
                            <label className="text-[10px] text-slate-400 block mb-0.5">설명/근거</label>
                            <input type="text" value={itemForm.description} onChange={(e) => setItemForm({...itemForm, description: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" placeholder="이 점검이 필요한 이유" />
                          </div>
                          <div className="md:col-span-2 lg:col-span-2">
                            <label className="text-[10px] text-slate-400 block mb-0.5">점검 명령어</label>
                            <input type="text" value={itemForm.command} onChange={(e) => setItemForm({...itemForm, command: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white font-mono" placeholder="예: grep PermitRootLogin /etc/ssh/sshd_config" />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">기대 결과</label>
                            <input type="text" value={itemForm.expectedResult} onChange={(e) => setItemForm({...itemForm, expectedResult: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" placeholder="예: PermitRootLogin no" />
                          </div>
                          <div className="md:col-span-3">
                            <label className="text-[10px] text-slate-400 block mb-0.5">조치 방법</label>
                            <input type="text" value={itemForm.remediation} onChange={(e) => setItemForm({...itemForm, remediation: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-[10px] text-white" placeholder="취약할 경우 조치 방법" />
                          </div>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <Button variant="primary" className="text-[10px] py-1 h-auto" onClick={() => handleCreateCheckItem(script.id)}>항목 추가</Button>
                          <Button variant="outline" className="text-[10px] py-1 h-auto" onClick={() => setShowItemForm(null)}>취소</Button>
                        </div>
                      </div>
                    )}

                    {/* Check Items Table */}
                    {loadingItems === script.id ? (
                      <p className="text-[10px] text-slate-500 text-center py-4">항목 로딩 중...</p>
                    ) : scriptCheckItems[script.id] && scriptCheckItems[script.id].length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-[10px] text-left">
                          <thead className="text-[10px] text-slate-500 uppercase bg-slate-800/50 border-b border-slate-700">
                            <tr>
                              <th className="px-2 py-1 text-slate-400">순서</th>
                              <th className="px-2 py-1 text-slate-400">카테고리</th>
                              <th className="px-2 py-1 text-slate-400">점검 항목</th>
                              <th className="px-2 py-1 text-slate-400">심각도</th>
                              <th className="px-2 py-1 text-slate-400 hidden md:table-cell">명령어</th>
                              <th className="px-2 py-1 text-slate-400 hidden lg:table-cell">기대 결과</th>
                              <th className="px-2 py-1 text-slate-400">관리</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(scriptCheckItems[script.id] || []).map((item) => (
                              <tr key={item.id} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                                {editingItem === item.id ? (
                                  <>
                                    <td className="px-2 py-1">
                                      <input type="number" value={editItemForm.order} onChange={(e) => setEditItemForm({...editItemForm, order: parseInt(e.target.value) || 0})} className="w-10 bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white text-center" />
                                    </td>
                                    <td className="px-2 py-1">
                                      <select value={editItemForm.category} onChange={(e) => setEditItemForm({...editItemForm, category: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                                        <option value="계정관리">계정관리</option>
                                        <option value="서비스관리">서비스관리</option>
                                        <option value="패치관리">패치관리</option>
                                        <option value="로그관리">로그관리</option>
                                        <option value="파일시스템">파일시스템</option>
                                        <option value="네트워크">네트워크</option>
                                        <option value="암호화">암호화</option>
                                        <option value="접근제어">접근제어</option>
                                        <option value="감사">감사</option>
                                        <option value="세션관리">세션관리</option>
                                        <option value="보안헤더">보안헤더</option>
                                        <option value="IAM">IAM</option>
                                        <option value="스토리지">스토리지</option>
                                        <option value="엔드포인트보안">엔드포인트보안</option>
                                        <option value="기타">기타</option>
                                      </select>
                                    </td>
                                    <td className="px-2 py-1">
                                      <div className="space-y-0.5">
                                        <input type="text" value={editItemForm.checkName} onChange={(e) => setEditItemForm({...editItemForm, checkName: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white" />
                                        <input type="text" value={editItemForm.description} onChange={(e) => setEditItemForm({...editItemForm, description: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-slate-400" placeholder="설명" />
                                        <input type="text" value={editItemForm.remediation || ''} onChange={(e) => setEditItemForm({...editItemForm, remediation: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-slate-400" placeholder="조치 방법" />
                                      </div>
                                    </td>
                                    <td className="px-2 py-1">
                                      <select value={editItemForm.severity} onChange={(e) => setEditItemForm({...editItemForm, severity: e.target.value})} className="bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                                        <option value="critical">Critical</option>
                                        <option value="high">High</option>
                                        <option value="medium">Medium</option>
                                        <option value="low">Low</option>
                                      </select>
                                    </td>
                                    <td className="px-2 py-1 hidden md:table-cell">
                                      <input type="text" value={editItemForm.command || ''} onChange={(e) => setEditItemForm({...editItemForm, command: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white font-mono" />
                                    </td>
                                    <td className="px-2 py-1 hidden lg:table-cell">
                                      <input type="text" value={editItemForm.expectedResult || ''} onChange={(e) => setEditItemForm({...editItemForm, expectedResult: e.target.value})} className="w-full bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white" />
                                    </td>
                                    <td className="px-2 py-1">
                                      <div className="flex gap-1">
                                        <Button variant="primary" className="text-[9px] py-0.5 h-auto px-1" onClick={() => handleUpdateCheckItem(item.id, script.id)}>저장</Button>
                                        <Button variant="outline" className="text-[9px] py-0.5 h-auto px-1" onClick={() => setEditingItem(null)}>취소</Button>
                                      </div>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="px-2 py-1 text-slate-500">{item.order}</td>
                                    <td className="px-2 py-1">
                                      <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">{item.category}</span>
                                    </td>
                                    <td className="px-2 py-1">
                                      <div>
                                        <span className="text-white">{item.checkName}</span>
                                        {item.description && <p className="text-[9px] text-slate-500 truncate max-w-[200px]">{item.description}</p>}
                                      </div>
                                    </td>
                                    <td className="px-2 py-1">
                                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                        item.severity === 'critical' ? 'bg-red-600/30 text-red-300' :
                                        item.severity === 'high' ? 'bg-orange-600/30 text-orange-300' :
                                        item.severity === 'medium' ? 'bg-yellow-600/30 text-yellow-300' :
                                        'bg-blue-600/30 text-blue-300'
                                      }`}>
                                        {item.severity === 'critical' ? '치명적' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '중간' : '낮음'}
                                      </span>
                                    </td>
                                    <td className="px-2 py-1 hidden md:table-cell">
                                      <code className="text-[9px] text-cyan-400 font-mono truncate block max-w-[150px]">{item.command || '-'}</code>
                                    </td>
                                    <td className="px-2 py-1 hidden lg:table-cell text-slate-400 truncate max-w-[120px]">{item.expectedResult || '-'}</td>
                                    <td className="px-2 py-1">
                                      <div className="flex gap-1">
                                        <Button variant="outline" className="text-[9px] py-0.5 h-auto px-1"
                                          onClick={() => {
                                            setEditingItem(item.id);
                                            setEditItemForm({
                                              category: item.category,
                                              checkName: item.checkName,
                                              description: item.description || '',
                                              command: item.command || '',
                                              expectedResult: item.expectedResult || '',
                                              severity: item.severity,
                                              remediation: item.remediation || '',
                                              order: item.order,
                                            });
                                          }}>
                                          수정
                                        </Button>
                                        <Button variant="outline" className="text-[9px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteCheckItem(item.id, script.id)}>
                                          삭제
                                        </Button>
                                      </div>
                                    </td>
                                  </>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 text-center py-4">등록된 점검 항목이 없습니다. 항목을 추가해주세요.</p>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

       {/* 통제항목 관리 */}
        {activeTab === 'compliance' && (
          <>
          <Card>
            <div className="mb-4">
              <h3 className="text-sm font-bold mb-2 text-white">ISMS 통제항목 관리 ({complianceItems.length}건)</h3>
              <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => { setShowCompForm(true); setCompForm({ code: '', domain: '', area: '', title: '', objective: '', description: '', requirement: '', keyChecks: '', order: 0 }); }}>
                + 통제항목 추가
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="검색어..." value={compSearch} onChange={(e) => setCompSearch(e.target.value)} />
              <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="도메인" value={compDomain} onChange={(e) => setCompDomain(e.target.value)} />
              <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="영역" value={compArea} onChange={(e) => setCompArea(e.target.value)} />
              <Button variant="outline" className="text-xs py-2" onClick={loadCompliance}>검색</Button>
            </div>

            {showCompForm && (
              <div className="mb-4 p-4 bg-slate-800 border border-slate-600 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="코드 *" value={compForm.code} onChange={(e) => setCompForm({...compForm, code: e.target.value})} />
                  <input className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="도메인 *" value={compForm.domain} onChange={(e) => setCompForm({...compForm, domain: e.target.value})} />
                  <input className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="영역 *" value={compForm.area} onChange={(e) => setCompForm({...compForm, area: e.target.value})} />
                  <input className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="제목 *" value={compForm.title} onChange={(e) => setCompForm({...compForm, title: e.target.value})} />
                  <input className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="통제목적" value={compForm.objective} onChange={(e) => setCompForm({...compForm, objective: e.target.value})} />
                  <input className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="순서" type="number" value={compForm.order} onChange={(e) => setCompForm({...compForm, order: parseInt(e.target.value) || 0})} />
                </div>
                <div className="flex gap-2 mt-3">
                  <Button variant="primary" className="text-xs py-2" onClick={editingComp ? () => handleUpdateCompliance(editingComp) : handleCreateCompliance}>
                    {editingComp ? '수정' : '생성'}
                  </Button>
                  <Button variant="outline" className="text-xs py-2" onClick={() => { setShowCompForm(false); setEditingComp(null); }}>취소</Button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2">코드</th>
                    <th className="px-3 py-2">도메인</th>
                    <th className="px-3 py-2">영역</th>
                    <th className="px-3 py-2">제목</th>
                    <th className="px-3 py-2">순서</th>
                    <th className="px-3 py-2">생성일</th>
                    <th className="px-3 py-2">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {complianceItems.map((item) => (
                    <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-800/50 text-white">
                      <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{item.code}</td>
                      <td className="px-3 py-2">
                        <span className="bg-blue-900/50 text-blue-300 px-2 py-1 rounded text-xs">{item.domain}</span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="bg-green-900/50 text-green-300 px-2 py-1 rounded text-xs">{item.area}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-200">{item.title}</td>
                      <td className="px-3 py-2 text-slate-400">{item.order}</td>
                      <td className="px-3 py-2 text-slate-400">{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1">
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                            onClick={() => {
                              setEditingComp(item.id);
                              setCompForm({ code: item.code, domain: item.domain, area: item.area, title: item.title, objective: item.objective || '', description: item.description || '', requirement: item.requirement || '', keyChecks: item.keyChecks || '', order: item.order });
                              setShowCompForm(true);
                            }}>
                            수정
                          </Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700"
                            onClick={() => handleDeleteCompliance(item.id)}>
                            삭제
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
               {complianceItems.length === 0 && <div className="text-center py-8 text-slate-500">통제항목이 없습니다.</div>}
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-bold mb-4 text-slate-300">사용자 평가 현황 ({complianceStats.length}개 항목)</h3>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">코드</th>
                    <th className="px-3 py-2">도메인</th>
                    <th className="px-3 py-2">영역</th>
                    <th className="px-3 py-2">제목</th>
                    <th className="px-3 py-2 text-emerald-400">Y</th>
                    <th className="px-3 py-2 text-amber-400">P</th>
                    <th className="px-3 py-2 text-red-400">N</th>
                    <th className="px-3 py-2 text-slate-500">NA</th>
                    <th className="px-3 py-2">합계</th>
                  </tr>
                </thead>
                <tbody>
                  {complianceStats.length > 0 ? complianceStats.map((item: any) => (
                    <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-800/50 text-white">
                      <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{item.code}</td>
                      <td className="px-3 py-2">
                        <span className="bg-blue-900/50 text-blue-300 px-2 py-1 rounded text-xs">{item.domain}</span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="bg-green-900/50 text-green-300 px-2 py-1 rounded text-xs">{item.area}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate">{item.title}</td>
                      <td className="px-3 py-2 text-emerald-400 font-bold">{item.assessments.Y}</td>
                      <td className="px-3 py-2 text-amber-400 font-bold">{item.assessments.P}</td>
                      <td className="px-3 py-2 text-red-400 font-bold">{item.assessments.N}</td>
                      <td className="px-3 py-2 text-slate-500">{item.assessments.NA}</td>
                      <td className="px-3 py-2 font-medium">{item.assessments.total}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={9} className="text-center py-8 text-slate-500">사용자 평가 데이터가 없습니다.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
          </>
        )}

        {/* 보고서 관리 */}
        {activeTab === 'reports' && (
          <Card>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-slate-300">보고서 관리 ({reports.length}건)</h3>
              <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => { setShowReportForm(true); setEditingReport(null); }}>+ 보고서 추가</Button>
            </div>
            {showReportForm && !editingReport && (
              <Card>
                <div className="space-y-3">
                  <h4 className="text-xs font-medium text-white">새 보고서 추가</h4>
                  <input type="text" value={reportForm.title} onChange={(e) => setReportForm({...reportForm, title: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="보고서 제목 *" />
                  <select value={reportForm.type} onChange={(e) => setReportForm({...reportForm, type: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                    <option value="summary">요약</option><option value="detailed">상세</option><option value="gap">Gap 분석</option><option value="compliance">컴플라이언스</option>
                  </select>
                  <textarea value={reportForm.content} onChange={(e) => setReportForm({...reportForm, content: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" rows={4} placeholder="보고서 내용 *" />
                  <div className="flex gap-2">
                    <Button variant="primary" className="text-xs py-1 h-auto" onClick={handleCreateReport}>등록</Button>
                    <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setShowReportForm(false)}>취소</Button>
                  </div>
                </div>
              </Card>
            )}
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr><th className="px-3 py-2 text-slate-300">제목</th><th className="px-3 py-2 text-slate-300">유형</th><th className="px-3 py-2 text-slate-300">자산</th><th className="px-3 py-2 text-slate-300">작성자</th><th className="px-3 py-2 text-slate-300">상태</th><th className="px-3 py-2 text-slate-300">버전</th><th className="px-3 py-2 text-slate-300">작성일</th><th className="px-3 py-2 text-slate-300">관리</th></tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                      {editingReport === report.id ? (
                        <>
                          <td className="px-3 py-2"><input type="text" value={editReportForm.title} onChange={(e) => setEditReportForm({...editReportForm, title: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white" /></td>
                          <td className="px-3 py-2">
                            <select value={editReportForm.type} onChange={(e) => setEditReportForm({...editReportForm, type: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                              <option value="summary">summary</option><option value="detailed">detailed</option><option value="gap">gap</option><option value="compliance">compliance</option>
                            </select>
                          </td>
                          <td className="px-3 py-2 text-slate-400">{report.asset?.name || '-'}</td>
                          <td className="px-3 py-2 text-slate-300">{report.user.name || report.user.email}</td>
                          <td className="px-3 py-2">
                            <select value={editReportForm.status} onChange={(e) => setEditReportForm({...editReportForm, status: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                              <option value="draft">draft</option><option value="published">published</option><option value="archived">archived</option>
                            </select>
                          </td>
                          <td className="px-3 py-2"><input type="text" value={editReportForm.version} onChange={(e) => setEditReportForm({...editReportForm, version: e.target.value})} className="w-16 bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white" /></td>
                          <td className="px-3 py-2 text-slate-400">{new Date(report.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={handleUpdateReport}>저장</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingReport(null)}>취소</Button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-2 font-medium text-white">{report.title}</td>
                          <td className="px-3 py-2"><Badge level="neutral">{report.type}</Badge></td>
                          <td className="px-3 py-2 text-slate-400">{report.asset?.name || '-'}</td>
                          <td className="px-3 py-2 text-slate-300">{report.user.name || report.user.email}</td>
                          <td className="px-3 py-2"><Badge level={report.status === 'published' ? 'low' : 'medium'}>{report.status}</Badge></td>
                          <td className="px-3 py-2 text-slate-400">v{report.version}</td>
                          <td className="px-3 py-2 text-slate-400">{new Date(report.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingReport(report.id); setEditReportForm({ title: report.title, type: report.type, content: '', status: report.status, version: report.version }); }}>수정</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteReport(report.id)}>삭제</Button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {reports.length === 0 && <div className="text-center py-8 text-slate-500">보고서가 없습니다.</div>}
            </div>
          </Card>
        )}

      {/* 문의사항 관리 */}
      {activeTab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.map((inq) => (
            <Card key={inq.id}>
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge level={inq.status === 'ANSWERED' ? 'low' : inq.status === 'CLOSED' ? 'neutral' : 'medium'}>
                      {inq.status === 'ANSWERED' ? '답변완료' : inq.status === 'CLOSED' ? '종료' : '대기중'}
                    </Badge>
                    <span className="text-xs font-bold text-white">{inq.title}</span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {inq.displayName} ({inq.displayEmail}) · {new Date(inq.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                  <p className="text-xs text-slate-300 mt-2 whitespace-pre-wrap">{inq.content}</p>
                  {inq.answer && (
                    <div className="mt-3 bg-cyan-900/30 border border-cyan-700 rounded p-3">
                      <p className="text-[10px] font-bold text-cyan-300 mb-1">답변</p>
                      <p className="text-xs text-cyan-200 whitespace-pre-wrap">{inq.answer}</p>
                    </div>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  {inq.status === 'PENDING' && (
                    <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingInquiry(inq.id)}>답변</Button>
                  )}
                  <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteInquiry(inq.id)}>삭제</Button>
                </div>
              </div>
              {editingInquiry === inq.id && (
                <div className="mt-3 pt-3 border-t border-slate-700 space-y-2">
                  <textarea value={inquiryAnswer} onChange={(e) => setInquiryAnswer(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-xs text-white" rows={3} placeholder="답변 내용을 입력하세요." />
                  <div className="flex gap-2">
                    <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => handleAnswerInquiry(inq.id)}>답변 제출</Button>
                    <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => { setEditingInquiry(null); setInquiryAnswer(''); }}>취소</Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
          {inquiries.length === 0 && <Card className="text-center py-8 text-slate-500">문의사항이 없습니다.</Card>}
        </div>
      )}

      {/* 공지사항 관리 */}
      {activeTab === 'notices' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-300">공지사항 목록 ({notices.length}건)</h3>
            <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => setShowNoticeForm(true)}>+ 공지 작성</Button>
          </div>
          {showNoticeForm && (
            <Card>
              <div className="space-y-3">
                <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white" placeholder="공지 제목" />
                <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white">
                  <option value="GENERAL">공지</option>
                  <option value="UPDATE">업데이트</option>
                  <option value="SECURITY">보안</option>
                  <option value="MAINTENANCE">점검</option>
                </select>
                <textarea value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white" rows={4} placeholder="공지 내용" />
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} id="pin-notice" />
                  <label htmlFor="pin-notice" className="text-xs text-slate-300">상단 고정</label>
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" className="text-xs py-1 h-auto" onClick={handleCreateNotice}>게시</Button>
                  <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setShowNoticeForm(false)}>취소</Button>
                </div>
              </div>
            </Card>
          )}
          {notices.map((notice) => (
            <Card key={notice.id}>
              {editingNotice === notice.id ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editNoticeTitle}
                    onChange={(e) => setEditNoticeTitle(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white"
                    placeholder="공지 제목"
                  />
                  <select value={editNoticeType} onChange={(e) => setEditNoticeType(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white">
                    <option value="GENERAL">공지</option>
                    <option value="UPDATE">업데이트</option>
                    <option value="SECURITY">보안</option>
                    <option value="MAINTENANCE">점검</option>
                  </select>
                  <textarea
                    value={editNoticeContent}
                    onChange={(e) => setEditNoticeContent(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white"
                    rows={4}
                    placeholder="공지 내용"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editNoticePinned}
                      onChange={(e) => setEditNoticePinned(e.target.checked)}
                      id={`edit-pin-${notice.id}`}
                    />
                    <label htmlFor={`edit-pin-${notice.id}`} className="text-xs text-slate-300">상단 고정</label>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="primary" className="text-xs py-1 h-auto" onClick={handleUpdateNotice}>저장</Button>
                    <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => { setEditingNotice(null); setEditNoticeTitle(''); setEditNoticeContent(''); setEditNoticeType('GENERAL'); setEditNoticePinned(false); }}>취소</Button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {notice.pinned && <span className="text-[10px] bg-red-900/30 text-red-300 px-1.5 py-0.5 rounded font-bold">고정</span>}
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        notice.type === 'UPDATE' ? 'bg-blue-900/30 text-blue-300' :
                        notice.type === 'SECURITY' ? 'bg-red-900/30 text-red-300' :
                        notice.type === 'MAINTENANCE' ? 'bg-amber-900/30 text-amber-300' :
                        'bg-slate-700 text-slate-300'
                      }`}>
                        {notice.type === 'UPDATE' ? '업데이트' : notice.type === 'SECURITY' ? '보안' : notice.type === 'MAINTENANCE' ? '점검' : '공지'}
                      </span>
                      <span className="text-xs font-bold text-white">{notice.title}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mb-1">{new Date(notice.createdAt).toLocaleDateString('ko-KR')}</p>
                    <p className="text-xs text-slate-300 whitespace-pre-wrap line-clamp-2">{notice.content}</p>
                  </div>
                  <div className="flex gap-1 shrink-0 ml-3">
                    <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingNotice(notice.id); setEditNoticeTitle(notice.title); setEditNoticeContent(notice.content); setEditNoticeType(notice.type); setEditNoticePinned(notice.pinned); }}>수정</Button>
                    <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteNotice(notice.id)}>삭제</Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
          {notices.length === 0 && <Card className="text-center py-8 text-slate-500">공지사항이 없습니다.</Card>}
        </div>
      )}

      {/* 운영명세서 */}
      {activeTab === 'manuals' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-300">운영명세서 목록 ({manuals.length}건)</h3>
            <div className="flex gap-2">
              <select
                className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-[10px] text-white"
                value={editingManualStatusFilter || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditingManualStatusFilter(val || '');
                  setManuals(prev => {
                    if (!val) return prev;
                    return prev.filter(m => m.status === val);
                  });
                }}
              >
                <option value="">전체 상태</option>
                <option value="draft">작성중</option>
                <option value="submitted">검토대기</option>
                <option value="published">승인</option>
                <option value="archived">보관</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                <tr>
                  <th className="px-3 py-2 text-slate-300">제목</th>
                  <th className="px-3 py-2 text-slate-300">도메인</th>
                  <th className="px-3 py-2 text-slate-300">영역</th>
                  <th className="px-3 py-2 text-slate-300">작성자</th>
                  <th className="px-3 py-2 text-slate-300">상태</th>
                  <th className="px-3 py-2 text-slate-300">승인자</th>
                  <th className="px-3 py-2 text-slate-300">작성일</th>
                  <th className="px-3 py-2 text-slate-300">관리</th>
                </tr>
              </thead>
              <tbody>
                {manuals.map((m) => {
                  const isEditingStatus = editingManualId === m.id;
                  return (
                    <tr key={m.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                      <td className="px-3 py-2 font-medium text-white">{m.title}</td>
                      <td className="px-3 py-2 text-slate-400">{m.domain || '-'}</td>
                      <td className="px-3 py-2 text-slate-400">{m.area || '-'}</td>
                      <td className="px-3 py-2 text-slate-300">{m.user.name || m.user.email}</td>
                      <td className="px-3 py-2">
                        {isEditingStatus ? (
                          <select
                            value={editingManualStatus}
                            onChange={(e) => setEditingManualStatus(e.target.value)}
                            className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white"
                          >
                            <option value="draft">작성중</option>
                            <option value="submitted">검토대기</option>
                            <option value="published">승인</option>
                            <option value="archived">보관</option>
                          </select>
                        ) : (
                          <Badge level={m.status === 'published' ? 'low' : m.status === 'submitted' ? 'medium' : 'neutral'}>{m.status}</Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-400">{m.approvedBy || '-'}</td>
                      <td className="px-3 py-2 text-slate-400">{new Date(m.createdAt).toLocaleDateString('ko-KR')}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1">
                          {isEditingStatus ? (
                            <>
                              <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1"
                                onClick={async () => {
                                  try {
                                    await fetch('/api/admin', {
                                      method: 'PATCH',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        action: 'updateManualStatus',
                                        manualId: m.id,
                                        status: editingManualStatus,
                                      }),
                                    });
                                  } catch { /* ignore */ }
                                  setEditingManualId(null);
                                  loadData();
                                }}
                              >저장</Button>
                              <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingManualId(null)}>취소</Button>
                            </>
                          ) : (
                            <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                              onClick={() => {
                                setEditingManualId(m.id);
                                setEditingManualStatus(m.status);
                              }}
                            >수정</Button>
                          )}
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteManual(m.id)}>삭제</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {manuals.length === 0 && <div className="text-center py-8 text-slate-500">운영명세서가 없습니다.</div>}
          </div>
        </Card>
      )}

      {/* ISMS 검토 */}
      {activeTab === 'isms-review' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-300">운영명세서 검토</h3>
            <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => router.push('/admin/isms-specs')}>
              검토 페이지로 이동 →
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <Card className="text-center p-4">
              <p className="text-[10px] text-slate-400 mb-1">검토대기</p>
              <p className="text-2xl font-bold text-blue-400">{manuals.filter(m => m.status === 'submitted').length}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-[10px] text-slate-400 mb-1">승인</p>
              <p className="text-2xl font-bold text-green-400">{manuals.filter(m => m.status === 'published').length}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-[10px] text-slate-400 mb-1">작성중</p>
              <p className="text-2xl font-bold text-slate-300">{manuals.filter(m => m.status === 'draft').length}</p>
            </Card>
            <Card className="text-center p-4">
              <p className="text-[10px] text-slate-400 mb-1">전체</p>
              <p className="text-2xl font-bold text-white">{manuals.length}</p>
            </Card>
          </div>
          {manuals.filter(m => m.status === 'submitted').length > 0 && (
            <div className="p-3 bg-blue-900/30 border border-blue-700/50 rounded-lg">
              <p className="text-xs text-blue-300">
                ⏳ {manuals.filter(m => m.status === 'submitted').length}개의 운영명세서가 검토를 기다리고 있습니다.
              </p>
            </div>
          )}
        </Card>
      )}

      {/* 비밀번호 초기화 모달 */}
      {showResetPwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-600 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-4">비밀번호 초기화</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 block mb-1">새 비밀번호</label>
                <input
                  type="password"
                  value={resetPwNewPassword}
                  onChange={(e) => setResetPwNewPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                  placeholder="최소 8자 이상"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-slate-300 block mb-1">비밀번호 확인</label>
                <input
                  type="password"
                  value={resetPwConfirmPassword}
                  onChange={(e) => setResetPwConfirmPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                  placeholder="비밀번호 재입력"
                />
              </div>
              {resetPwError && (
                <p className="text-xs text-red-400">{resetPwError}</p>
              )}
              <div className="flex gap-2 pt-2">
                <Button variant="primary" className="text-xs py-2" onClick={handleResetPasswordConfirm}>초기화</Button>
                <Button variant="outline" className="text-xs py-2" onClick={() => setShowResetPwModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 환불 사유 입력 모달 */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-600 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-4">환불 처리</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 block mb-1">환불 사유</label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-white"
                  rows={3}
                  placeholder="환불 사유를 입력하세요"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="primary" className="text-xs py-2"
                  onClick={async () => {
                    if (!confirm('정말 환불 처리하시겠습니까? 사용자의 플랜이 FREE로 변경됩니다.')) return;
                    const res = await fetch('/api/admin', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'refundPayment', subscriptionId: refundSubId, refundReason }),
                    });
                    if (res.ok) {
                      setShowRefundModal(false);
                      loadData();
                    }
                  }}
                >환불 처리</Button>
                <Button variant="outline" className="text-xs py-2" onClick={() => setShowRefundModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 자산 관리 */}
      {activeTab === 'assets' && (
        <Card>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-slate-300">전체 자산 목록 ({assets.length}건)</h3>
            <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => { setShowAssetForm(true); setEditingAsset(null); }}>+ 자산 추가</Button>
          </div>
          {showAssetForm && !editingAsset && (
            <Card>
              <div className="space-y-3">
                <h4 className="text-xs font-medium text-white">새 자산 추가</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input type="text" value={assetForm.name} onChange={(e) => setAssetForm({...assetForm, name: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="자산명 *" />
                  <select value={assetForm.type} onChange={(e) => setAssetForm({...assetForm, type: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                    <option value="SERVER">서버</option><option value="NETWORK">네트워크</option><option value="DATABASE">데이터베이스</option><option value="WEB">웹</option><option value="CLOUD">클라우드</option><option value="ENDPOINT">엔드포인트</option>
                  </select>
                  <input type="text" value={assetForm.address} onChange={(e) => setAssetForm({...assetForm, address: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="IP/도메인 *" />
                  <input type="text" value={assetForm.os} onChange={(e) => setAssetForm({...assetForm, os: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="운영체제" />
                  <input type="text" value={assetForm.location} onChange={(e) => setAssetForm({...assetForm, location: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="위치" />
                  <input type="text" value={assetForm.tags} onChange={(e) => setAssetForm({...assetForm, tags: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="태그 (쉼표 구분)" />
                  <input type="text" value={assetForm.managerName} onChange={(e) => setAssetForm({...assetForm, managerName: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="담당 관리자" />
                  <input type="text" value={assetForm.responsiblePerson} onChange={(e) => setAssetForm({...assetForm, responsiblePerson: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="책임자" />
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" className="text-xs py-1 h-auto" onClick={handleCreateAsset}>등록</Button>
                  <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setShowAssetForm(false)}>취소</Button>
                </div>
              </div>
            </Card>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                <tr><th className="px-3 py-2 text-slate-300">자산명</th><th className="px-3 py-2 text-slate-300">유형</th><th className="px-3 py-2 text-slate-300">주소</th><th className="px-3 py-2 text-slate-300">소유자</th><th className="px-3 py-2 text-slate-300">상태</th><th className="px-3 py-2 text-slate-300">등록일</th><th className="px-3 py-2 text-slate-300">관리</th></tr>
              </thead>
              <tbody>
                {assets.map((a) => (
                  <tr key={a.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                    {editingAsset === a.id ? (
                      <>
                        <td className="px-3 py-2"><input type="text" value={editAssetForm.name} onChange={(e) => setEditAssetForm({...editAssetForm, name: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white" /></td>
                        <td className="px-3 py-2">
                          <select value={editAssetForm.type} onChange={(e) => setEditAssetForm({...editAssetForm, type: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                            <option value="SERVER">SERVER</option><option value="NETWORK">NETWORK</option><option value="DATABASE">DATABASE</option><option value="WEB">WEB</option><option value="CLOUD">CLOUD</option><option value="ENDPOINT">ENDPOINT</option>
                          </select>
                        </td>
                        <td className="px-3 py-2"><input type="text" value={editAssetForm.address} onChange={(e) => setEditAssetForm({...editAssetForm, address: e.target.value})} className="w-full bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white" /></td>
                        <td className="px-3 py-2 text-slate-400">{a.user.name || a.user.email}</td>
                        <td className="px-3 py-2">
                          <select value={editAssetForm.status} onChange={(e) => setEditAssetForm({...editAssetForm, status: e.target.value})} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                            <option value="active">active</option><option value="inactive">inactive</option><option value="decommissioned">decommissioned</option>
                          </select>
                        </td>
                        <td className="px-3 py-2 text-slate-400">{new Date(a.createdAt).toLocaleDateString('ko-KR')}</td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1">
                            <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={handleUpdateAsset}>저장</Button>
                            <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingAsset(null)}>취소</Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2 font-medium text-white">{a.name}</td>
                        <td className="px-3 py-2"><Badge level="neutral">{a.type}</Badge></td>
                        <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{a.address}</td>
                        <td className="px-3 py-2 text-slate-300">{a.user.name || a.user.email}</td>
                        <td className="px-3 py-2"><Badge level={a.status === 'active' ? 'low' : 'neutral'}>{a.status}</Badge></td>
                        <td className="px-3 py-2 text-slate-400">{new Date(a.createdAt).toLocaleDateString('ko-KR')}</td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1">
                            <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingAsset(a.id); setEditAssetForm({ name: a.name, type: a.type, address: a.address, description: '', location: '', os: '', tags: '', managerName: '', responsiblePerson: '', status: a.status }); }}>수정</Button>
                            <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteAsset(a.id)}>삭제</Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {assets.length === 0 && <div className="text-center py-8 text-slate-500">등록된 자산이 없습니다.</div>}
          </div>
        </Card>
      )}

      {/* ============================================================ */}
      {/* 페이지 접근 제어 — 관리자 동적 페이지 권한 오버라이드 */}
      {/* ============================================================ */}
      {activeTab === 'page-access' && (
        <div className="space-y-4">
          <Card>
            {/* 헤더: 타이틀 + 추가 버튼 */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-300">페이지 접근 오버라이드 관리</h3>
              <Button variant="primary" className="text-xs py-1 h-auto"
                onClick={() => setShowPageAccessForm(!showPageAccessForm)}
              >
                {showPageAccessForm ? '취소' : '+ 오버라이드 추가'}
              </Button>
            </div>

            {/* ============================================================ */}
            {/* 새 오버라이드 등록 폼 */}
            {/* ============================================================ */}
            {showPageAccessForm && (
              <div className="mb-4 p-4 bg-slate-800/50 border border-slate-600 rounded-lg space-y-3">
                <h4 className="text-xs font-bold text-white">새 페이지 접근 오버라이드</h4>

                {/* 대상 사용자 선택 */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">대상 사용자 *</label>
                  <select
                    value={paFormUserId}
                    onChange={(e) => setPaFormUserId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                  >
                    <option value="">사용자 선택</option>
                    {paUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name || u.email} (플랜: {u.plan})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 대상 페이지 경로 선택 */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">대상 페이지 *</label>
                  <select
                    value={paFormPagePath}
                    onChange={(e) => setPaFormPagePath(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                  >
                    <option value="/reports">📋 보고서 서비스 (/reports)</option>
                    <option value="/gap">📊 ISMS-P Gap 분석 (/gap)</option>
                    <option value="/manual">📑 운영명세서 관리 (/manual)</option>
                    <option value="/consulting">💬 전문가 컨설팅 (/consulting)</option>
                  </select>
                </div>

                {/* 접근 권한 (허용/차단) */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">접근 권한 *</label>
                  <select
                    value={paFormAccess}
                    onChange={(e) => setPaFormAccess(e.target.value as 'ALLOW' | 'DENY')}
                    className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                  >
                    <option value="ALLOW">✅ 허용 (ALLOW) — 플랜과 무관하게 접근 허용</option>
                    <option value="DENY">🚫 차단 (DENY) — 플랜과 무관하게 접근 차단</option>
                  </select>
                </div>

                {/* 설정 사유 */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">사유 (선택)</label>
                  <input
                    type="text"
                    value={paFormReason}
                    onChange={(e) => setPaFormReason(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                    placeholder="예: 1일간 체험 허용, 정책 위반으로 차단"
                  />
                </div>

                {/* 만료 일시 */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">만료일시 (선택, 비우면 영구 적용)</label>
                  <input
                    type="datetime-local"
                    value={paFormExpiresAt}
                    onChange={(e) => setPaFormExpiresAt(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs text-white"
                  />
                </div>

                {/* 저장/취소 버튼 */}
                <div className="flex gap-2 pt-2">
                  <Button variant="primary" className="text-xs py-2" onClick={handleCreatePageAccessOverride}>
                    저장
                  </Button>
                  <Button variant="outline" className="text-xs py-2" onClick={() => {
                    setShowPageAccessForm(false);
                    setPaFormUserId('');
                    setPaFormPagePath('/reports');
                    setPaFormAccess('ALLOW');
                    setPaFormReason('');
                    setPaFormExpiresAt('');
                  }}>
                    취소
                  </Button>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* 오버라이드 목록 테이블 */}
            {/* ============================================================ */}
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2">사용자</th>
                    <th className="px-3 py-2">플랜</th>
                    <th className="px-3 py-2">페이지</th>
                    <th className="px-3 py-2">권한</th>
                    <th className="px-3 py-2">사유</th>
                    <th className="px-3 py-2">만료일</th>
                    <th className="px-3 py-2">생성일</th>
                    <th className="px-3 py-2">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {pageAccessOverrides.map((override) => {
                    const isExpired = override.expiresAt && new Date(override.expiresAt) < new Date();
                    return (
                      <tr key={override.id} className="border-b border-slate-700 hover:bg-slate-800/50 text-white">
                        <td className="px-3 py-2 font-medium">{override.user.name || override.user.email}</td>
                        <td className="px-3 py-2">
                          <Badge level={
                            override.user.plan === 'ENTERPRISE' ? 'high' :
                            override.user.plan === 'PRO' ? 'medium' : 'low'
                          }>{override.user.plan}</Badge>
                        </td>
                        <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{override.pagePath}</td>
                        <td className="px-3 py-2">
                          {override.access === 'ALLOW' ? (
                            <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold">✅ 허용</span>
                          ) : (
                            <span className="bg-red-500/20 text-red-300 px-2 py-0.5 rounded text-[10px] font-bold">🚫 차단</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-400 max-w-[150px] truncate">{override.reason || '-'}</td>
                        <td className="px-3 py-2">
                          {override.expiresAt ? (
                            <span className={isExpired ? 'text-red-400' : 'text-amber-400'}>
                              {isExpired ? '만료됨' : new Date(override.expiresAt).toLocaleDateString('ko-KR')}
                            </span>
                          ) : (
                            <span className="text-slate-500">영구</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-400">{new Date(override.createdAt).toLocaleDateString('ko-KR')}</td>
                        <td className="px-3 py-2">
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700"
                            onClick={() => handleDeletePageAccessOverride(override.id)}>
                            삭제
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {pageAccessOverrides.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  등록된 페이지 접근 오버라이드가 없습니다.
                </div>
              )}
            </div>
          </Card>

          {/* ============================================================ */}
          {/* 사용 방법 안내 카드 */}
          {/* ============================================================ */}
          <Card className="p-4">
            <h4 className="text-xs font-bold text-cyan-400 mb-2">💡 페이지 접근 오버라이드 사용 방법</h4>
            <ul className="text-[10px] text-slate-400 space-y-1 list-disc list-inside">
              <li>사용자의 플랜과 관계없이 <strong className="text-white">특정 페이지 접근을 허용</strong>하거나 <strong className="text-white">차단</strong>할 수 있습니다.</li>
              <li>예: Free 사용자에게 보고서 페이지를 1일간 체험 허용, 또는 Enterprise 사용자의 특정 페이지 차단</li>
              <li>만료일시를 설정하면 해당 시간 이후 자동으로 오버라이드가 해제됩니다.</li>
              <li>오버라이드는 기본 플랜 정책보다 <strong className="text-amber-400">항상 우선 적용</strong>됩니다.</li>
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
