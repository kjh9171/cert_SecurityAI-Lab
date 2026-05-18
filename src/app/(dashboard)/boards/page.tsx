'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import {
  Bell, Pin, MessageSquare, User, ChevronRight, Search, Plus, Loader2,
  Mail, Reply, Eye, EyeOff, Megaphone, Edit2, Trash2, Paperclip, X, Image as ImageIcon, FileText, Download,
} from 'lucide-react';

interface Attachment {
  id: string;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  fileKey: string;
  isImage: boolean;
  createdAt: string;
}

interface BoardPost {
  id: string;
  title: string;
  content: string;
  authorName: string;
  authorEmail: string;
  category: 'NOTICE' | 'FAQ' | 'QNA' | 'REVIEW';
  isPinned: boolean;
  isPublic: boolean;
  viewCount: number;
  createdAt: string;
  reply: string | null;
  contactEmail: string | null;
  userId: string;
  attachments: Attachment[];
}

export default function BoardsPage() {
  const { data: session } = useSession();
  const [posts, setPosts] = useState<BoardPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('NOTICE');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPost, setSelectedPost] = useState<BoardPost | null>(null);
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [writeTitle, setWriteTitle] = useState('');
  const [writeContent, setWriteContent] = useState('');
  const [writeCategory, setWriteCategory] = useState<'QNA' | 'REVIEW'>('QNA');
  const [saving, setSaving] = useState(false);
  const [editingPost, setEditingPost] = useState<BoardPost | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editReply, setEditReply] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [writeIsPublic, setWriteIsPublic] = useState(false);

  const [writeFiles, setWriteFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tabs = [
    { id: 'NOTICE', label: '공지사항', icon: Megaphone },
    { id: 'FAQ', label: 'FAQ', icon: MessageSquare },
    { id: 'QNA', label: 'Q&A', icon: MessageSquare },
    { id: 'REVIEW', label: '후기', icon: MessageSquare },
  ];

  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN';
  const currentUserId = (session?.user as any)?.id;

  useEffect(() => { fetchPosts(); }, []);

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/boards');
      if (res.ok) {
        const data = await res.json();
        setPosts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = posts.filter(post => {
    if (post.category !== activeTab) return false;
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setWriteFiles(prev => [...prev, ...Array.from(e.target.files)]);
    }
  };

  const removeFile = (index: number) => {
    setWriteFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleWriteSubmit = async () => {
    if (!writeTitle || !writeContent) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', writeTitle);
      formData.append('content', writeContent);
      formData.append('category', writeCategory);
      formData.append('isPublic', String(writeIsPublic));
      writeFiles.forEach(file => formData.append('files', file));

      const res = await fetch('/api/boards', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setShowWriteModal(false);
        setWriteTitle('');
        setWriteContent('');
        setWriteFiles([]);
        setWriteIsPublic(false);
        fetchPosts();
        alert('문의가 등록되었습니다.');
      } else {
        alert(data.error || '등록 실패');
      }
    } catch (err) {
      console.error('Failed to create post:', err);
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleView = async (post: BoardPost) => {
    setSelectedPost(post);
    try {
      await fetch(`/api/boards/${post.id}/view`, { method: 'POST' });
    } catch (_) {}
  };

  const handleEdit = (post: BoardPost) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditReply(post.reply || '');
    setEditIsPublic(post.isPublic);
    setSelectedPost(null);
  };

  const handleEditSubmit = async () => {
    if (!editingPost || !editTitle || !editContent) return;
    setSaving(true);
    try {
      const updateData: Record<string, any> = {
        title: editTitle,
        content: editContent,
        isPublic: editIsPublic,
      };
      if (isAdmin) {
        updateData.reply = editReply;
      }
      const res = await fetch(`/api/boards/${editingPost.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });
      const data = await res.json();
      if (res.ok) {
        setEditingPost(null);
        fetchPosts();
        alert('수정되었습니다.');
      } else {
        alert(data.error || '수정 실패');
      }
    } catch (err) {
      console.error('Failed to update post:', err);
      alert('수정 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BoardPost) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/boards/${post.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedPost(null);
        fetchPosts();
        alert('삭제되었습니다.');
      } else {
        alert(data.error || '삭제 실패');
      }
    } catch (err) {
      console.error('Failed to delete post:', err);
      alert('삭제 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteAttachment = async (postId: string, attachmentId: string) => {
    if (!confirm('첨부파일을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/boards/attachments?id=${attachmentId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchPosts();
        if (selectedPost?.id === postId) {
          const updated = posts.find(p => p.id === postId);
          if (updated) setSelectedPost(updated);
        }
      }
    } catch (err) {
      console.error('Failed to delete attachment:', err);
    }
  };

  const canModify = (post: BoardPost) => {
    return isAdmin || post.userId === currentUserId;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">고객 센터</h1>
          <p className="mt-1 text-slate-400">공지사항, FAQ, Q&A, 후기를 확인하세요</p>
        </div>
        {session && (
          <button onClick={() => setShowWriteModal(true)}
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
            <Plus className="h-4 w-4" /> 문의 작성
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-slate-800 overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.id ? 'border-b-2 border-cyan-500 text-cyan-400' : 'text-slate-400 hover:text-white'
            }`}>
            <tab.icon className="h-4 w-4" /> {tab.label}
          </button>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input type="text" placeholder="검색..." value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
      </div>

      <div className="space-y-3">
        {filteredPosts.map(post => (
          <div key={post.id} onClick={() => handleView(post)}
            className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 hover:border-slate-700 transition cursor-pointer">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {post.isPinned && <Pin className="h-4 w-4 text-yellow-400 fill-yellow-400" />}
                  <h3 className="font-semibold text-white">{post.title}</h3>
                  {post.category === 'QNA' && !post.isPublic && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                      <EyeOff className="h-3 w-3" /> 비공개
                    </span>
                  )}
                  {post.reply && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-900/30 px-2 py-0.5 text-xs text-green-400">
                      답변 완료
                    </span>
                  )}
                  {post.attachments && post.attachments.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Paperclip className="h-3 w-3" /> {post.attachments.length}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-400 line-clamp-2 mb-2">{post.content}</p>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><User className="h-3 w-3" /> {post.authorName}</span>
                  <span>{new Date(post.createdAt).toLocaleDateString('ko-KR')}</span>
                  <span>조회 {post.viewCount}</span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-600 shrink-0 mt-1" />
            </div>
          </div>
        ))}
        {filteredPosts.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">
            게시물이 없습니다
          </div>
        )}
      </div>

      {/* Post Detail Modal */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {selectedPost.isPinned && <Pin className="h-4 w-4 text-yellow-400 fill-yellow-400" />}
                <h2 className="text-lg font-bold text-white">{selectedPost.title}</h2>
                {selectedPost.category === 'QNA' && !selectedPost.isPublic && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                    <EyeOff className="h-3 w-3" /> 비공개
                  </span>
                )}
              </div>
              <button onClick={() => setSelectedPost(null)} className="text-slate-400 hover:text-white text-xl">✕</button>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
              <span className="flex items-center gap-1"><User className="h-3 w-3" /> {selectedPost.authorName}</span>
              <span>{new Date(selectedPost.createdAt).toLocaleString('ko-KR')}</span>
              <span>조회 {selectedPost.viewCount}</span>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-4 mb-4">
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{selectedPost.content}</p>
            </div>

            {/* Attachments */}
            {selectedPost.attachments && selectedPost.attachments.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-1">
                  <Paperclip className="h-4 w-4" /> 첨부파일 ({selectedPost.attachments.length})
                </h4>
                <div className="space-y-2">
                  {selectedPost.attachments.map(att => (
                    <div key={att.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {att.isImage ? (
                          <ImageIcon className="h-4 w-4 text-cyan-400 shrink-0" />
                        ) : (
                          <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm text-white truncate">{att.originalName}</p>
                          <p className="text-xs text-slate-500">{formatFileSize(att.fileSize)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a href={att.fileKey} download={att.originalName}
                          className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white">
                          <Download className="h-4 w-4" />
                        </a>
                        {canModify(selectedPost) && (
                          <button onClick={(e) => { e.stopPropagation(); handleDeleteAttachment(selectedPost.id, att.id); }}
                            className="p-1.5 rounded hover:bg-red-900/30 text-slate-400 hover:text-red-400">
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Image previews */}
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {selectedPost.attachments.filter(a => a.isImage).map(att => (
                    <div key={att.id} className="rounded-lg overflow-hidden border border-slate-700">
                      <img src={att.fileKey} alt={att.originalName} className="w-full h-32 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedPost.reply && (
              <div className="rounded-lg border border-cyan-900/30 bg-cyan-950/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Reply className="h-4 w-4 text-cyan-400" />
                  <span className="text-sm font-semibold text-cyan-400">관리자 답변</span>
                </div>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{selectedPost.reply}</p>
                {selectedPost.contactEmail && (
                  <p className="text-xs text-slate-500 mt-2">📧 연락처: {selectedPost.contactEmail}</p>
                )}
              </div>
            )}
            {canModify(selectedPost) && (
              <div className="flex gap-2 mt-4 pt-4 border-t border-slate-800">
                <button onClick={() => handleEdit(selectedPost)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-300 hover:text-white hover:bg-slate-700">
                  <Edit2 className="h-3.5 w-3.5" /> 수정
                </button>
                <button onClick={() => handleDelete(selectedPost)}
                  className="flex items-center gap-1 rounded-lg bg-red-900/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-900/50">
                  <Trash2 className="h-3.5 w-3.5" /> 삭제
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Write Modal */}
      {showWriteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-white mb-4">문의 작성</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">분류</label>
                <select value={writeCategory} onChange={(e) => {
                  setWriteCategory(e.target.value as any);
                  if (e.target.value === 'REVIEW') setWriteIsPublic(true);
                  else setWriteIsPublic(false);
                }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  <option value="QNA">Q&A (문의)</option>
                  <option value="REVIEW">후기</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">제목</label>
                <input type="text" value={writeTitle} onChange={(e) => setWriteTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="제목을 입력하세요" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">내용</label>
                <textarea value={writeContent} onChange={(e) => setWriteContent(e.target.value)} rows={6}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="내용을 입력하세요" />
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm text-slate-400 mb-1">첨부파일</label>
                <input ref={fileInputRef} type="file" multiple onChange={handleFileSelect} className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.txt,.zip" />
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 w-full rounded-lg border border-dashed border-slate-600 bg-slate-800/50 px-4 py-3 text-sm text-slate-400 hover:text-white hover:border-cyan-500 transition">
                  <Paperclip className="h-4 w-4" />
                  파일 첨부 (이미지, 문서 등)
                </button>
                {writeFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {writeFiles.map((file, i) => (
                      <div key={i} className="flex items-center justify-between rounded-lg bg-slate-800 px-3 py-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {file.type.startsWith('image/') ? (
                            <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="text-xs text-white truncate">{file.name}</span>
                          <span className="text-xs text-slate-500 shrink-0">({formatFileSize(file.size)})</span>
                        </div>
                        <button onClick={() => removeFile(i)} className="text-slate-400 hover:text-red-400 shrink-0">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {writeCategory === 'QNA' && (
                <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">공개 설정</p>
                    <p className="text-xs text-slate-400">비공개로 설정하면 작성자와 관리자만 볼 수 있습니다</p>
                  </div>
                  <button
                    onClick={() => setWriteIsPublic(!writeIsPublic)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      writeIsPublic ? 'bg-cyan-600' : 'bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        writeIsPublic ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowWriteModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleWriteSubmit} disabled={saving || !writeTitle || !writeContent}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                등록
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[85vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-white mb-4">게시글 수정</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">제목</label>
                <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">내용</label>
                <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={6}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
              {editingPost.category === 'QNA' && (
                <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">공개 설정</p>
                    <p className="text-xs text-slate-400">비공개로 설정하면 작성자와 관리자만 볼 수 있습니다</p>
                  </div>
                  <button
                    onClick={() => setEditIsPublic(!editIsPublic)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      editIsPublic ? 'bg-cyan-600' : 'bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        editIsPublic ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              )}
              {isAdmin && (
                <div>
                  <label className="block text-sm text-slate-400 mb-1">관리자 답변</label>
                  <textarea value={editReply} onChange={(e) => setEditReply(e.target.value)} rows={4}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="답변을 입력하세요" />
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setEditingPost(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleEditSubmit} disabled={saving || !editTitle || !editContent}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
