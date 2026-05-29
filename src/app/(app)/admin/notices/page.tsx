'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface NoticeRecord {
  id: string; title: string; content: string; type: string; pinned: boolean; createdAt: string;
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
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

  useEffect(() => { loadNotices(); }, []);

  const loadNotices = async () => {
    setLoading(true);
    try { const res = await fetch('/api/admin?tab=notices'); if (res.ok) { const d = await res.json(); setNotices(d.notices || []); } } catch {}
    setLoading(false);
  };

  const handleCreateNotice = async () => {
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    try {
      const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'createNotice', title: noticeTitle, content: noticeContent, type: noticeType, pinned: noticePinned }) });
      if (res.ok) { setNoticeTitle(''); setNoticeContent(''); setNoticeType('GENERAL'); setNoticePinned(false); setShowNoticeForm(false); loadNotices(); }
    } catch {}
  };

  const handleUpdateNotice = async () => {
    if (!editingNotice || !editNoticeTitle.trim() || !editNoticeContent.trim()) return;
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateNotice', id: editingNotice, title: editNoticeTitle, content: editNoticeContent, type: editNoticeType, pinned: editNoticePinned }) });
      if (res.ok) { setEditingNotice(null); loadNotices(); }
    } catch {}
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!confirm('정말 이 공지사항을 삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/admin?noticeId=${noticeId}`, { method: 'DELETE' }); if (res.ok) loadNotices(); } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">공지사항 관리</h1>
        {!showNoticeForm && <Button variant="outline" className="text-xs" onClick={() => setShowNoticeForm(true)}>+ 공지사항 추가</Button>}
      </div>
      {showNoticeForm && (
        <Card>
          <div className="space-y-3">
            <h4 className="text-xs font-medium text-white">새 공지사항 작성</h4>
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="제목" />
            <textarea value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" rows={4} placeholder="내용" />
            <div className="flex gap-3">
              <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                <option value="GENERAL">일반</option><option value="UPDATE">업데이트</option><option value="SECURITY">보안</option><option value="MAINTENANCE">점검</option><option value="VIDEO">동영상</option>
              </select>
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} className="rounded" />고정</label>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" className="text-xs py-2" onClick={handleCreateNotice}>등록</Button>
              <Button variant="outline" className="text-xs py-2" onClick={() => setShowNoticeForm(false)}>취소</Button>
            </div>
          </div>
        </Card>
      )}
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">전체 공지사항 ({notices.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2">제목</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">고정</th>
                <th className="px-3 py-2">생성일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((notice) => (
                <tr key={notice.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white max-w-[300px] truncate">{notice.title}</td>
                  <td className="px-3 py-2"><Badge level={notice.type === 'SECURITY' ? 'high' : notice.type === 'UPDATE' ? 'medium' : 'neutral'}>{notice.type}</Badge></td>
                  <td className="px-3 py-2">{notice.pinned ? <span className="text-amber-400">📌</span> : '-'}</td>
                  <td className="px-3 py-2 text-slate-400">{new Date(notice.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                        onClick={() => { setEditingNotice(notice.id); setEditNoticeTitle(notice.title); setEditNoticeContent(notice.content); setEditNoticeType(notice.type); setEditNoticePinned(notice.pinned); }}>수정</Button>
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteNotice(notice.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {notices.length === 0 && <div className="text-center py-8 text-slate-500">공지사항이 없습니다.</div>}
        </div>
      </Card>
      {editingNotice && (
        <Card>
          <h3 className="text-sm font-bold mb-3 text-slate-300">공지사항 수정</h3>
          <div className="space-y-3">
            <input type="text" value={editNoticeTitle} onChange={(e) => setEditNoticeTitle(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" />
            <textarea value={editNoticeContent} onChange={(e) => setEditNoticeContent(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" rows={4} />
            <div className="flex gap-3">
              <select value={editNoticeType} onChange={(e) => setEditNoticeType(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                <option value="GENERAL">일반</option><option value="UPDATE">업데이트</option><option value="SECURITY">보안</option><option value="MAINTENANCE">점검</option><option value="VIDEO">동영상</option>
              </select>
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={editNoticePinned} onChange={(e) => setEditNoticePinned(e.target.checked)} className="rounded" />고정</label>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" className="text-xs py-2" onClick={handleUpdateNotice}>저장</Button>
              <Button variant="outline" className="text-xs py-2" onClick={() => setEditingNotice(null)}>취소</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
