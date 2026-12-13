'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import dynamic from '@/lib/dynamic';

const RichTextEditor = dynamic(() => import('@/components/admin/RichTextEditor'), { ssr: false });

interface AttachmentFile {
  id?: string;
  name: string;
  size: number;
  type: string;
  url: string;
}

interface NoticeAttachmentData {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileUrl: string;
  createdAt: string;
}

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
  attachments?: NoticeAttachmentData[];
}

const FIELD_CLASS = 'w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';
const LABEL_CLASS = 'mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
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
        className="border border-[#e2e8f0]"
      />
    </div>
  );
}

function FileUploadArea({
  files,
  onAdd,
  onRemove,
}: {
  files: AttachmentFile[];
  onAdd: (f: AttachmentFile) => void;
  onRemove: (index: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload/notice', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        onAdd({ name: data.name, size: data.size, type: data.type, url: data.url });
      } else {
        const err = await res.json();
        alert(err.error || '업로드 실패');
      }
    } catch {
      alert('업로드 중 오류가 발생했습니다.');
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2">
      <label className={LABEL_CLASS}>첨부파일</label>
      <div className="flex flex-wrap gap-2">
        <input ref={inputRef} type="file" onChange={handleUpload} className="hidden" />
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} isLoading={uploading}>
          + 파일 선택
        </Button>
      </div>
      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-between border border-[#e2e8f0] bg-[#fafafa] px-3 py-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <svg className="h-4 w-4 shrink-0 text-[#888888]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="truncate text-[12px] text-[#555555]">{f.name}</span>
                <span className="shrink-0 font-mono text-[12px] text-[#9c9c9c]">({formatFileSize(f.size)})</span>
              </div>
              <button
                onClick={() => onRemove(i)}
                className="ml-2 shrink-0 text-[#9c9c9c] transition-colors hover:text-[#dc2626]"
                title="삭제"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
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
  const [noticeAttachments, setNoticeAttachments] = useState<AttachmentFile[]>([]);

  const [editingNotice, setEditingNotice] = useState<string | null>(null);
  const [editNoticeTitle, setEditNoticeTitle] = useState('');
  const [editNoticeContent, setEditNoticeContent] = useState('');
  const [editNoticeType, setEditNoticeType] = useState('GENERAL');
  const [editNoticePinned, setEditNoticePinned] = useState(false);
  const [editNoticeVideoUrl, setEditNoticeVideoUrl] = useState('');
  const [editNoticeStartDate, setEditNoticeStartDate] = useState('');
  const [editNoticeEndDate, setEditNoticeEndDate] = useState('');
  const [editNoticeIsPublished, setEditNoticeIsPublished] = useState(true);
  const [editNoticeAttachments, setEditNoticeAttachments] = useState<AttachmentFile[]>([]);

  useEffect(() => { loadNotices(); }, []);

  const loadNotices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=notices');
      if (res.ok) {
        const d = await res.json();
        setNotices(d.notices || []);
      }
    } catch (error) { console.error("[SilentError]", error); }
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
          attachments: noticeAttachments,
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
        setNoticeAttachments([]);
        setShowNoticeForm(false);
        loadNotices();
      }
    } catch (error) { console.error("[SilentError]", error); }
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
          attachments: editNoticeAttachments,
        }),
      });
      if (res.ok) {
        setEditingNotice(null);
        loadNotices();
      }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!confirm('정말 이 공지사항을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?noticeId=${noticeId}`, { method: 'DELETE' });
      if (res.ok) loadNotices();
    } catch (error) { console.error("[SilentError]", error); }
  };

  const isNoticeActive = (notice: NoticeRecord) => {
    if (!notice.isPublished) return false;
    const now = new Date();
    if (notice.startDate && new Date(notice.startDate) > now) return false;
    if (notice.endDate && new Date(notice.endDate) < now) return false;
    return true;
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Notices</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">공지사항 관리</h1>
        </div>
        {!showNoticeForm && <Button variant="outline" size="sm" onClick={() => setShowNoticeForm(true)}>+ 공지사항 추가</Button>}
      </div>

      {showNoticeForm && (
        <Card>
          <div className="space-y-3">
            <h4 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">새 공지사항 작성</h4>
            <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)}
              className={FIELD_CLASS} placeholder="제목" />
            <RichTextEditor content={noticeContent} onChange={setNoticeContent} placeholder="내용을 입력하세요..." />
            <FileUploadArea files={noticeAttachments} onAdd={(f) => setNoticeAttachments([...noticeAttachments, f])} onRemove={(i) => setNoticeAttachments(noticeAttachments.filter((_, idx) => idx !== i))} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>유형</label>
                <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)}
                  className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                  <option value="GENERAL">일반</option>
                  <option value="UPDATE">업데이트</option>
                  <option value="SECURITY">보안</option>
                  <option value="MAINTENANCE">점검</option>
                  <option value="VIDEO">동영상</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>YouTube URL (선택)</label>
                <input type="url" value={noticeVideoUrl} onChange={(e) => setNoticeVideoUrl(e.target.value)}
                  className={FIELD_CLASS} placeholder="https://youtube.com/watch?v=..." />
              </div>
              <div>
                <label className={LABEL_CLASS}>게시 시작일 (선택)</label>
                <input type="datetime-local" value={noticeStartDate} onChange={(e) => setNoticeStartDate(e.target.value)}
                  className={`${FIELD_CLASS} [color-scheme:dark]`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>게시 종료일 (선택)</label>
                <input type="datetime-local" value={noticeEndDate} onChange={(e) => setNoticeEndDate(e.target.value)}
                  className={`${FIELD_CLASS} [color-scheme:dark]`} />
              </div>
            </div>
            {noticeVideoUrl && <YouTubeEmbed url={noticeVideoUrl} />}
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-[12px] text-[#737373]">
                <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} className="h-3.5 w-3.5 accent-[#10b981]" />고정
              </label>
              <label className="flex items-center gap-2 text-[12px] text-[#737373]">
                <input type="checkbox" checked={noticeIsPublished} onChange={(e) => setNoticeIsPublished(e.target.checked)} className="h-3.5 w-3.5 accent-[#10b981]" />게시
              </label>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={handleCreateNotice}>등록</Button>
              <Button variant="outline" size="sm" onClick={() => setShowNoticeForm(false)}>취소</Button>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">전체 공지사항 ({notices.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
              <tr>
                <th className="px-3 py-2.5 font-normal">제목</th><th className="px-3 py-2.5 font-normal">유형</th><th className="px-3 py-2.5 font-normal">고정</th>
                <th className="px-3 py-2.5 font-normal">상태</th><th className="px-3 py-2.5 font-normal">게시기간</th><th className="px-3 py-2.5 font-normal">생성일</th><th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((notice) => (
                <tr key={notice.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                  <td className="max-w-[300px] truncate px-3 py-2.5 font-medium text-[#1a1a1a]">{notice.title}</td>
                  <td className="px-3 py-2.5"><Badge variant={notice.type === 'SECURITY' ? 'high' : notice.type === 'UPDATE' ? 'medium' : 'neutral'}>{notice.type}</Badge></td>
                  <td className="px-3 py-2.5">{notice.pinned ? <span className="text-amber-600/70">📌</span> : '-'}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant={isNoticeActive(notice) ? 'low' : 'critical'}>
                      {isNoticeActive(notice) ? '게시중' : notice.isPublished ? '기간종료' : '비게시'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-[12px] text-[#888888]">
                    {notice.startDate ? new Date(notice.startDate).toLocaleDateString('ko-KR') : '-'} ~ {notice.endDate ? new Date(notice.endDate).toLocaleDateString('ko-KR') : '-'}
                  </td>
                  <td className="px-3 py-2.5 text-[#737373]">{new Date(notice.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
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
                          setEditNoticeAttachments(notice.attachments?.map((a) => ({
                            id: a.id,
                            name: a.fileName,
                            size: a.fileSize,
                            type: a.mimeType,
                            url: a.fileUrl,
                          })) || []);
                        }}>수정</Button>
                      <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDeleteNotice(notice.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {notices.length === 0 && <div className="py-8 text-center text-[12px] text-[#888888]">공지사항이 없습니다.</div>}
        </div>
      </Card>

      {editingNotice && (
        <Card>
          <h3 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">공지사항 수정</h3>
          <div className="space-y-3">
            <input type="text" value={editNoticeTitle} onChange={(e) => setEditNoticeTitle(e.target.value)}
              className={FIELD_CLASS} placeholder="제목" />
            <RichTextEditor content={editNoticeContent} onChange={setEditNoticeContent} />
            <FileUploadArea files={editNoticeAttachments} onAdd={(f) => setEditNoticeAttachments([...editNoticeAttachments, f])} onRemove={(i) => setEditNoticeAttachments(editNoticeAttachments.filter((_, idx) => idx !== i))} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>유형</label>
                <select value={editNoticeType} onChange={(e) => setEditNoticeType(e.target.value)}
                  className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                  <option value="GENERAL">일반</option>
                  <option value="UPDATE">업데이트</option>
                  <option value="SECURITY">보안</option>
                  <option value="MAINTENANCE">점검</option>
                  <option value="VIDEO">동영상</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>YouTube URL (선택)</label>
                <input type="url" value={editNoticeVideoUrl} onChange={(e) => setEditNoticeVideoUrl(e.target.value)}
                  className={FIELD_CLASS} placeholder="https://youtube.com/watch?v=..." />
              </div>
              <div>
                <label className={LABEL_CLASS}>게시 시작일 (선택)</label>
                <input type="datetime-local" value={editNoticeStartDate} onChange={(e) => setEditNoticeStartDate(e.target.value)}
                  className={`${FIELD_CLASS} [color-scheme:dark]`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>게시 종료일 (선택)</label>
                <input type="datetime-local" value={editNoticeEndDate} onChange={(e) => setEditNoticeEndDate(e.target.value)}
                  className={`${FIELD_CLASS} [color-scheme:dark]`} />
              </div>
            </div>
            {editNoticeVideoUrl && <YouTubeEmbed url={editNoticeVideoUrl} />}
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-[12px] text-[#737373]">
                <input type="checkbox" checked={editNoticePinned} onChange={(e) => setEditNoticePinned(e.target.checked)} className="h-3.5 w-3.5 accent-[#10b981]" />고정
              </label>
              <label className="flex items-center gap-2 text-[12px] text-[#737373]">
                <input type="checkbox" checked={editNoticeIsPublished} onChange={(e) => setEditNoticeIsPublished(e.target.checked)} className="h-3.5 w-3.5 accent-[#10b981]" />게시
              </label>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={handleUpdateNotice}>저장</Button>
              <Button variant="outline" size="sm" onClick={() => setEditingNotice(null)}>취소</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
