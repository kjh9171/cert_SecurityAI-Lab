'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import dynamic from 'next/dynamic';

const RichTextEditor = dynamic(() => import('@/components/admin/RichTextEditor'), { ssr: false });

interface NoticeRecord {
  id: string;
  title: string;
  content: string;
  type: string;
  pinned: boolean;
  videoUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  isPublished: boolean;
  createdAt: string;
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
}

function YouTubeEmbed({ url }: { url: string }) {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;
  return (
    <div className="my-4">
      <iframe
        width="100%"
        height="315"
        src={`https://www.youtube.com/embed/${videoId}`}
        title="YouTube video player"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="rounded-lg"
      />
    </div>
  );
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeType, setNoticeType] = useState('GENERAL');
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeVideoUrl, setNoticeVideoUrl] = useState('');
  const [noticeStartDate, setNoticeStartDate] = useState('');
  const [noticeEndDate, setNoticeEndDate] = useState('');
  const [noticeIsPublished, setNoticeIsPublished] = useState(true);
  const [editingNotice, setEditingNotice] = useState<string | null>(null);
  const [editNoticeTitle, setEditNoticeTitle] = useState('');
  const [editNoticeContent, setEditNoticeContent] = useState('');
  const [editNoticeType, setEditNoticeType] = useState('GENERAL');
  const [editNoticePinned, setEditNoticePinned] = useState(false);
  const [editNoticeVideoUrl, setEditNoticeVideoUrl] = useState('');
  const [editNoticeStartDate, setEditNoticeStartDate] = useState('');
  const [editNoticeEndDate, setEditNoticeEndDate] = useState('');
  const [editNoticeIsPublished, setEditNoticeIsPublished] = useState(true);

  useEffect(() => { loadNotices(); }, []);

  const loadNotices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=notices');
      if (res.ok) {
        const d = await res.json();
        setNotices(d.notices || []);
      }
    } catch {}
    setLoading(false);
  };

  const handleCreateNotice = async () => {
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createNotice',
          title: noticeTitle,
          content: noticeContent,
          type: noticeType,
          pinned: noticePinned,
          videoUrl: noticeVideoUrl || null,
          startDate: noticeStartDate || null,
          endDate: noticeEndDate || null,
          isPublished: noticeIsPublished,
        }),
      });
      if (res.ok) {
        setNoticeTitle('');
        setNoticeContent('');
        setNoticeType('GENERAL');
        setNoticePinned(false);
        setNoticeVideoUrl('');
        setNoticeStartDate('');
        setNoticeEndDate('');
        setNoticeIsPublished(true);
        setShowNoticeForm(false);
        loadNotices();
      }
    } catch {}
  };

  const handleUpdateNotice = async () => {
    if (!editingNotice || !editNoticeTitle.trim() || !editNoticeContent.trim()) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updateNotice',
          id: editingNotice,
          title: editNoticeTitle,
          content: editNoticeContent,
          type: editNoticeType,
          pinned: editNoticePinned,
          videoUrl: editNoticeVideoUrl || null,
          startDate: editNoticeStartDate || null,
          endDate: editNoticeEndDate || null,
          isPublished: editNoticeIsPublished,
        }),
      });
      if (res.ok) {
        setEditingNotice(null);
        loadNotices();
      }
    } catch {}
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!confirm('정말 이 공지사항을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?noticeId=${noticeId}`, { method: 'DELETE' });
      if (res.ok) loadNotices();
    } catch {}
  };

  const isNoticeActive = (notice: NoticeRecord) => {
    if (!notice.isPublished) return false;
    const now = new Date();
    if (notice.startDate && new Date(notice.startDate) > now) return false;
    if (notice.endDate && new Date(notice.endDate) < now) return false;
    return true;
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
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="제목" />
            <RichTextEditor content={noticeContent} onChange={setNoticeContent} placeholder="내용을 입력하세요..." />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">유형</label>
                <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                  <option value="GENERAL">일반</option>
                  <option value="UPDATE">업데이트</option>
                  <option value="SECURITY">보안</option>
                  <option value="MAINTENANCE">점검</option>
                  <option value="VIDEO">동영상</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">YouTube URL (선택)</label>
                <input type="url" value={noticeVideoUrl} onChange={(e) => setNoticeVideoUrl(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="https://youtube.com/watch?v=..." />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">게시 시작일 (선택)</label>
                <input type="datetime-local" value={noticeStartDate} onChange={(e) => setNoticeStartDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">게시 종료일 (선택)</label>
                <input type="datetime-local" value={noticeEndDate} onChange={(e) => setNoticeEndDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" />
              </div>
            </div>
            {noticeVideoUrl && <YouTubeEmbed url={noticeVideoUrl} />}
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} className="rounded" />고정
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={noticeIsPublished} onChange={(e) => setNoticeIsPublished(e.target.checked)} className="rounded" />게시
              </label>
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
                <th className="px-3 py-2">상태</th><th className="px-3 py-2">게시기간</th><th className="px-3 py-2">생성일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((notice) => (
                <tr key={notice.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white max-w-[300px] truncate">{notice.title}</td>
                  <td className="px-3 py-2"><Badge variant={notice.type === 'SECURITY' ? 'high' : notice.type === 'UPDATE' ? 'medium' : 'neutral'}>{notice.type}</Badge></td>
                  <td className="px-3 py-2">{notice.pinned ? <span className="text-amber-400">📌</span> : '-'}</td>
                  <td className="px-3 py-2">
                    <Badge variant={isNoticeActive(notice) ? 'low' : 'critical'}>
                      {isNoticeActive(notice) ? '게시중' : notice.isPublished ? '기간종료' : '비게시'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-400 text-[10px]">
                    {notice.startDate ? new Date(notice.startDate).toLocaleDateString('ko-KR') : '-'} ~ {notice.endDate ? new Date(notice.endDate).toLocaleDateString('ko-KR') : '-'}
                  </td>
                  <td className="px-3 py-2 text-slate-400">{new Date(notice.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                        onClick={() => {
                          setEditingNotice(notice.id);
                          setEditNoticeTitle(notice.title);
                          setEditNoticeContent(notice.content);
                          setEditNoticeType(notice.type);
                          setEditNoticePinned(notice.pinned);
                          setEditNoticeVideoUrl(notice.videoUrl || '');
                          setEditNoticeStartDate(notice.startDate ? new Date(notice.startDate).toISOString().slice(0, 16) : '');
                          setEditNoticeEndDate(notice.endDate ? new Date(notice.endDate).toISOString().slice(0, 16) : '');
                          setEditNoticeIsPublished(notice.isPublished);
                        }}>수정</Button>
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
            <input type="text" value={editNoticeTitle} onChange={(e) => setEditNoticeTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="제목" />
            <RichTextEditor content={editNoticeContent} onChange={setEditNoticeContent} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">유형</label>
                <select value={editNoticeType} onChange={(e) => setEditNoticeType(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white">
                  <option value="GENERAL">일반</option>
                  <option value="UPDATE">업데이트</option>
                  <option value="SECURITY">보안</option>
                  <option value="MAINTENANCE">점검</option>
                  <option value="VIDEO">동영상</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">YouTube URL (선택)</label>
                <input type="url" value={editNoticeVideoUrl} onChange={(e) => setEditNoticeVideoUrl(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" placeholder="https://youtube.com/watch?v=..." />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">게시 시작일 (선택)</label>
                <input type="datetime-local" value={editNoticeStartDate} onChange={(e) => setEditNoticeStartDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">게시 종료일 (선택)</label>
                <input type="datetime-local" value={editNoticeEndDate} onChange={(e) => setEditNoticeEndDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" />
              </div>
            </div>
            {editNoticeVideoUrl && <YouTubeEmbed url={editNoticeVideoUrl} />}
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={editNoticePinned} onChange={(e) => setEditNoticePinned(e.target.checked)} className="rounded" />고정
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={editNoticeIsPublished} onChange={(e) => setEditNoticeIsPublished(e.target.checked)} className="rounded" />게시
              </label>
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
