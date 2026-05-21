'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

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
  status: string;
  score: number | null;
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

interface ScriptRecord {
  id: string;
  assetType: string;
  version: string;
  fileName: string;
  downloaded: boolean;
  createdAt: string;
  user: { name: string | null; email: string | null };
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
  { id: 'users', label: '회원 관리' },
  { id: 'scans', label: '서버진단 관리' },
  { id: 'scripts', label: '스크립트 관리' },
  { id: 'reports', label: '보고서 관리' },
  { id: 'inquiries', label: '문의사항 관리' },
  { id: 'notices', label: '공지사항 관리' },
  { id: 'manuals', label: '운영명세서' },
  { id: 'assets', label: '자산 관리' },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState<User[]>([]);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [scripts, setScripts] = useState<ScriptRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [editPlan, setEditPlan] = useState('');
  const [editRole, setEditRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [editingInquiry, setEditingInquiry] = useState<string | null>(null);
  const [inquiryAnswer, setInquiryAnswer] = useState('');
  const [showScriptForm, setShowScriptForm] = useState(false);
  const [scriptForm, setScriptForm] = useState({ assetType: '', fileName: '', version: '' });
  const [editingScript, setEditingScript] = useState<string | null>(null);
  const [editScriptForm, setEditScriptForm] = useState({ assetType: '', fileName: '', version: '' });

  useEffect(() => { loadData(); }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin?tab=${activeTab}`);
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        if (data.users) setUsers(data.users);
        if (data.scans) setScans(data.scans);
        if (data.inquiries) setInquiries(data.inquiries);
        if (data.notices) setNotices(data.notices);
        if (data.manuals) setManuals(data.manuals);
        if (data.assets) setAssets(data.assets);
        if (data.scripts) setScripts(data.scripts);
        if (data.reports) setReports(data.reports);
      }
    } catch { /* ignore */ }
    setLoading(false);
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
        body: JSON.stringify({ action: 'createNotice', title: noticeTitle, content: noticeContent, pinned: noticePinned }),
      });
      if (res.ok) { setNoticeTitle(''); setNoticeContent(''); setNoticePinned(false); setShowNoticeForm(false); loadData(); }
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
    if (!confirm('정말 이 스크립트를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?scriptId=${scriptId}`, { method: 'DELETE' });
      if (res.ok) loadData();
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
           version: scriptForm.version || '1.0'
         })
       });
       if (res.ok) {
         setScriptForm({ assetType: '', fileName: '', version: '' });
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
            version: editScriptForm.version
          })
        });
        if (res.ok) {
          setEditingScript(null);
          setEditScriptForm({ assetType: '', fileName: '', version: '' });
          loadData();
        }
      } catch (error) {
        console.error('Failed to update script:', error);
      }
    };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-neutral-textSecondary">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-primary">관리자 대시보드</h1>

      {/* 통계 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Card className="text-center p-3"><p className="text-[10px] text-neutral-textSecondary mb-1">전체 회원</p><p className="text-2xl font-bold text-brand-primary">{stats.totalUsers}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-neutral-textSecondary mb-1">Pro</p><p className="text-2xl font-bold text-brand-accent">{stats.proUsers}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-neutral-textSecondary mb-1">Enterprise</p><p className="text-2xl font-bold text-brand-primary">{stats.enterpriseUsers}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-neutral-textSecondary mb-1">MRR</p><p className="text-lg font-bold text-status-low">₩{stats.mrr.toLocaleString()}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-neutral-textSecondary mb-1">진단</p><p className="text-2xl font-bold text-neutral-textPrimary">{stats.totalScans}</p></Card>
          <Card className="text-center p-3"><p className="text-[10px] text-neutral-textSecondary mb-1">문의(대기)</p><p className="text-2xl font-bold text-amber-500">{stats.pendingInquiries}</p></Card>
        </div>
      )}

      {/* 탭 */}
      <div className="flex gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${activeTab === tab.id ? 'bg-brand-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 회원 관리 */}
      {activeTab === 'users' && (
        <Card>
          <h3 className="text-sm font-bold mb-4 text-neutral-textSecondary">전체 회원 목록 ({users.length}명)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                <tr>
                  <th className="px-3 py-2">이름</th><th className="px-3 py-2">이메일</th><th className="px-3 py-2">권한</th>
                  <th className="px-3 py-2">플랜</th><th className="px-3 py-2">자산</th><th className="px-3 py-2">진단</th>
                  <th className="px-3 py-2">가입일</th><th className="px-3 py-2">관리</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{user.name || '-'}</td>
                    <td className="px-3 py-2 text-neutral-textSecondary">{user.email}</td>
                    <td className="px-3 py-2">
                      {editingUser === user.id ? (
                        <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="border rounded px-1 py-0.5 text-[10px]">
                          <option value="USER">USER</option><option value="ADMIN">ADMIN</option>
                        </select>
                      ) : <Badge level={user.role === 'ADMIN' ? 'critical' : 'neutral'}>{user.role}</Badge>}
                    </td>
                    <td className="px-3 py-2">
                      {editingUser === user.id ? (
                        <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)} className="border rounded px-1 py-0.5 text-[10px]">
                          <option value="FREE">FREE</option><option value="PRO">PRO</option><option value="ENTERPRISE">ENTERPRISE</option>
                        </select>
                      ) : <Badge level={user.plan === 'ENTERPRISE' ? 'high' : user.plan === 'PRO' ? 'medium' : 'low'}>{user.plan}</Badge>}
                    </td>
                    <td className="px-3 py-2">{user._count.assets}</td>
                    <td className="px-3 py-2">{user._count.scanUploads}</td>
                    <td className="px-3 py-2">{new Date(user.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td className="px-3 py-2">
                      {editingUser === user.id ? (
                        <div className="flex gap-1">
                          <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" isLoading={saving} onClick={() => handleSaveUser(user.id)}>저장</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingUser(null)}>취소</Button>
                        </div>
                      ) : (
                        <div className="flex gap-1">
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingUser(user.id); setEditPlan(user.plan); setEditRole(user.role); }}>수정</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteUser(user.id)}>삭제</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && <div className="text-center py-8 text-neutral-textSecondary">가입된 회원이 없습니다.</div>}
          </div>
        </Card>
      )}

      {/* 서버진단 관리 */}
      {activeTab === 'scans' && (
        <Card>
          <h3 className="text-sm font-bold mb-4 text-neutral-textSecondary">서버진단 이력 ({scans.length}건)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                <tr><th className="px-3 py-2">파일</th><th className="px-3 py-2">사용자</th><th className="px-3 py-2">자산</th><th className="px-3 py-2">점수</th><th className="px-3 py-2">상태</th><th className="px-3 py-2">날짜</th><th className="px-3 py-2">관리</th></tr>
              </thead>
              <tbody>
                {scans.map((scan) => (
                  <tr key={scan.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-[10px]">{scan.fileName}</td>
                    <td className="px-3 py-2">{scan.user.name || scan.user.email}</td>
                    <td className="px-3 py-2">{scan.asset?.name || '-'}</td>
                    <td className="px-3 py-2 font-bold">{scan.score !== null ? `${scan.score}점` : '-'}</td>
                    <td className="px-3 py-2"><Badge level={scan.status === 'analyzed' ? 'low' : 'medium'}>{scan.status}</Badge></td>
                    <td className="px-3 py-2">{new Date(scan.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td className="px-3 py-2">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteScan(scan.id)}>삭제</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {scans.length === 0 && <div className="text-center py-8 text-neutral-textSecondary">진단 이력이 없습니다.</div>}
          </div>
        </Card>
      )}

       {/* 스크립트 관리 */}
       {activeTab === 'scripts' && (
         <Card>
           <div className="mb-4">
             <h3 className="text-sm font-bold mb-2 text-neutral-textSecondary">진단 스크립트 관리 ({scripts.length}건)</h3>
             <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setShowScriptForm(true)}>
               + 스크립트 추가
             </Button>
           </div>
           
           {/* Script Creation Form */}
           {showScriptForm && (
             <Card>
               <div className="space-y-3">
                 <h4 className="text-xs font-medium mb-2">새 진단 스크립트 추가</h4>
                 <form onSubmit={handleCreateScript} className="space-y-2">
                   <div className="space-y-1">
                     <label className="text-xs font-medium block">자산 유형</label>
                     <select
                       value={scriptForm.assetType}
                       onChange={(e) => setScriptForm({...scriptForm, assetType: e.target.value})}
                       className="w-full border rounded px-3 py-2 text-xs"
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
                     <label className="text-xs font-medium block">스크립트 파일명</label>
                     <input
                       type="text"
                       value={scriptForm.fileName}
                       onChange={(e) => setScriptForm({...scriptForm, fileName: e.target.value})}
                       className="w-full border rounded px-3 py-2 text-xs"
                       placeholder="예: linux_security_check.sh"
                       required
                     />
                   </div>
                   <div className="space-y-1">
                     <label className="text-xs font-medium block">버전</label>
                     <input
                       type="text"
                       value={scriptForm.version}
                       onChange={(e) => setScriptForm({...scriptForm, version: e.target.value})}
                       className="w-full border rounded px-3 py-2 text-xs"
                       placeholder="예: 1.0.0"
                     />
                   </div>
                   <div className="flex gap-2">
                     <Button variant="primary" className="text-xs py-2" onClick={handleCreateScript}>
                       스크립트 추가
                     </Button>
                     <Button variant="outline" className="text-xs py-2" onClick={() => setShowScriptForm(false)}>
                       취소
                     </Button>
                   </div>
                 </form>
               </div>
             </Card>
           )}
           
           <div className="overflow-x-auto">
             <table className="min-w-full text-xs text-left">
               <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                 <tr><th className="px-3 py-2">유형</th><th className="px-3 py-2">파일명</th><th className="px-3 py-2">버전</th><th className="px-3 py-2">사용자</th><th className="px-3 py-2">다운로드</th><th className="px-3 py-2">생성일</th><th className="px-3 py-2">관리</th></tr>
               </thead>
               <tbody>
                 {scripts.map((script) => (
                   <tr key={script.id} className="bg-white border-b hover:bg-gray-50">
                     <td className="px-3 py-2"><Badge level="neutral">{script.assetType}</Badge></td>
                     <td className="px-3 py-2 font-mono text-[10px]">{script.fileName}</td>
                     <td className="px-3 py-2">v{script.version}</td>
                     <td className="px-3 py-2">{script.user.name || script.user.email}</td>
                     <td className="px-3 py-2">{script.downloaded ? '✅' : '⏳'}</td>
                     <td className="px-3 py-2">{new Date(script.createdAt).toLocaleDateString('ko-KR')}</td>
                     <td className="px-3 py-2">
                       <div className="flex gap-1">
                         <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingScript(script.id)}>
                           수정
                         </Button>
                         <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteScript(script.id)}>
                           삭제
                         </Button>
                       </div>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
             {scripts.length === 0 && <div className="text-center py-8 text-neutral-textSecondary">스크립트 이력이 없습니다.</div>}
           </div>
         </Card>
       )}

      {/* 보고서 관리 */}
      {activeTab === 'reports' && (
        <Card>
          <h3 className="text-sm font-bold mb-4 text-neutral-textSecondary">보고서 관리 ({reports.length}건)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                <tr><th className="px-3 py-2">제목</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">자산</th><th className="px-3 py-2">작성자</th><th className="px-3 py-2">상태</th><th className="px-3 py-2">버전</th><th className="px-3 py-2">작성일</th><th className="px-3 py-2">관리</th></tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{report.title}</td>
                    <td className="px-3 py-2"><Badge level="neutral">{report.type}</Badge></td>
                    <td className="px-3 py-2">{report.asset?.name || '-'}</td>
                    <td className="px-3 py-2">{report.user.name || report.user.email}</td>
                    <td className="px-3 py-2"><Badge level={report.status === 'published' ? 'low' : 'medium'}>{report.status}</Badge></td>
                    <td className="px-3 py-2">v{report.version}</td>
                    <td className="px-3 py-2">{new Date(report.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td className="px-3 py-2">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteReport(report.id)}>삭제</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {reports.length === 0 && <div className="text-center py-8 text-neutral-textSecondary">보고서가 없습니다.</div>}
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
                    <span className="text-xs font-bold">{inq.title}</span>
                  </div>
                  <p className="text-[10px] text-neutral-textSecondary">
                    {inq.displayName} ({inq.displayEmail}) · {new Date(inq.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                  <p className="text-xs text-neutral-textPrimary mt-2 whitespace-pre-wrap">{inq.content}</p>
                  {inq.answer && (
                    <div className="mt-3 bg-blue-50 border border-blue-200 rounded p-3">
                      <p className="text-[10px] font-bold text-blue-800 mb-1">답변</p>
                      <p className="text-xs text-blue-700 whitespace-pre-wrap">{inq.answer}</p>
                    </div>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  {inq.status === 'PENDING' && (
                    <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingInquiry(inq.id)}>답변</Button>
                  )}
                  <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteInquiry(inq.id)}>삭제</Button>
                </div>
              </div>
              {editingInquiry === inq.id && (
                <div className="mt-3 pt-3 border-t space-y-2">
                  <textarea value={inquiryAnswer} onChange={(e) => setInquiryAnswer(e.target.value)} className="w-full border rounded-lg p-2 text-xs" rows={3} placeholder="답변 내용을 입력하세요." />
                  <div className="flex gap-2">
                    <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => handleAnswerInquiry(inq.id)}>답변 제출</Button>
                    <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => { setEditingInquiry(null); setInquiryAnswer(''); }}>취소</Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
          {inquiries.length === 0 && <Card className="text-center py-8 text-neutral-textSecondary">문의사항이 없습니다.</Card>}
        </div>
      )}

      {/* 공지사항 관리 */}
      {activeTab === 'notices' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-neutral-textSecondary">공지사항 목록 ({notices.length}건)</h3>
            <Button variant="primary" className="text-xs py-1 h-auto" onClick={() => setShowNoticeForm(true)}>+ 공지 작성</Button>
          </div>
          {showNoticeForm && (
            <Card>
              <div className="space-y-3">
                <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="공지 제목" />
                <textarea value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} className="w-full border rounded-lg p-2 text-sm" rows={4} placeholder="공지 내용" />
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} id="pin-notice" />
                  <label htmlFor="pin-notice" className="text-xs">상단 고정</label>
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
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {notice.pinned && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold">고정</span>}
                    <span className="text-xs font-bold">{notice.title}</span>
                  </div>
                  <p className="text-[10px] text-neutral-textSecondary">{new Date(notice.createdAt).toLocaleDateString('ko-KR')}</p>
                </div>
                <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteNotice(notice.id)}>삭제</Button>
              </div>
            </Card>
          ))}
          {notices.length === 0 && <Card className="text-center py-8 text-neutral-textSecondary">공지사항이 없습니다.</Card>}
        </div>
      )}

      {/* 운영명세서 */}
      {activeTab === 'manuals' && (
        <Card>
          <h3 className="text-sm font-bold mb-4 text-neutral-textSecondary">운영명세서 목록 ({manuals.length}건)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                <tr><th className="px-3 py-2">제목</th><th className="px-3 py-2">도메인</th><th className="px-3 py-2">영역</th><th className="px-3 py-2">작성자</th><th className="px-3 py-2">상태</th><th className="px-3 py-2">작성일</th><th className="px-3 py-2">관리</th></tr>
              </thead>
              <tbody>
                {manuals.map((m) => (
                  <tr key={m.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{m.title}</td>
                    <td className="px-3 py-2">{m.domain || '-'}</td>
                    <td className="px-3 py-2">{m.area || '-'}</td>
                    <td className="px-3 py-2">{m.user.name || m.user.email}</td>
                    <td className="px-3 py-2"><Badge level={m.status === 'published' ? 'low' : 'medium'}>{m.status}</Badge></td>
                    <td className="px-3 py-2">{new Date(m.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td className="px-3 py-2">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-600 border-red-200" onClick={() => handleDeleteManual(m.id)}>삭제</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {manuals.length === 0 && <div className="text-center py-8 text-neutral-textSecondary">운영명세서가 없습니다.</div>}
          </div>
        </Card>
      )}

      {/* 자산 관리 */}
      {activeTab === 'assets' && (
        <Card>
          <h3 className="text-sm font-bold mb-4 text-neutral-textSecondary">전체 자산 목록 ({assets.length}건)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                <tr><th className="px-3 py-2">자산명</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">주소</th><th className="px-3 py-2">소유자</th><th className="px-3 py-2">상태</th><th className="px-3 py-2">등록일</th></tr>
              </thead>
              <tbody>
                {assets.map((a) => (
                  <tr key={a.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{a.name}</td>
                    <td className="px-3 py-2"><Badge level="neutral">{a.type}</Badge></td>
                    <td className="px-3 py-2 font-mono text-[10px]">{a.address}</td>
                    <td className="px-3 py-2">{a.user.name || a.user.email}</td>
                    <td className="px-3 py-2"><Badge level={a.status === 'active' ? 'low' : 'neutral'}>{a.status}</Badge></td>
                    <td className="px-3 py-2">{new Date(a.createdAt).toLocaleDateString('ko-KR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {assets.length === 0 && <div className="text-center py-8 text-neutral-textSecondary">등록된 자산이 없습니다.</div>}
          </div>
        </Card>
      )}
    </div>
  );
}
