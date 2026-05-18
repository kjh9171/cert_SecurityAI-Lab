'use client';

import { useEffect, useState, useRef } from 'react';
import { Search, Plus, Eye, EyeOff, MessageSquare, User, Pin, Loader2, Mail, Key, Reply, Edit2, Trash2, Paperclip, X, Image as ImageIcon, FileText, Download } from 'lucide-react';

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

interface Post {
  id: string;
  title: string;
  content: string;
  authorName: string;
  authorEmail: string;
  category: 'NOTICE' | 'FAQ' | 'QNA' | 'REVIEW';
  isPinned: boolean;
  isPublic: boolean;
  viewCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  reply: string | null;
  contactEmail: string | null;
  publishStartAt: string | null;
  publishEndAt: string | null;
  attachments: Attachment[];
}

export default function BoardsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createContent, setCreateContent] = useState('');
  const [createCategory, setCreateCategory] = useState<'NOTICE' | 'FAQ' | 'QNA' | 'REVIEW'>('NOTICE');
  const [createPublishStartAt, setCreatePublishStartAt] = useState('');
  const [createPublishEndAt, setCreatePublishEndAt] = useState('');
  const [createFiles, setCreateFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [replyPost, setReplyPost] = useState<Post | null>(null);
  const [replyText, setReplyText] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<'NOTICE' | 'FAQ' | 'QNA' | 'REVIEW'>('NOTICE');
  const [editPublishStartAt, setEditPublishStartAt] = useState('');
  const [editPublishEndAt, setEditPublishEndAt] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [viewPost, setViewPost] = useState<Post | null>(null);

  const createFileRef = useRef<HTMLInputElement>(null);
  const editFileRef = useRef<HTMLInputElement>(null);

  const tabs = [
    { id: 'all', label: '전체' },
    { id: 'NOTICE', label: '공지사항' },
    { id: 'FAQ', label: 'FAQ' },
    { id: 'QNA', label: 'Q&A' },
    { id: 'INQUIRY', label: '비밀번호 문의' },
    { id: 'REVIEW', label: '후기' },
  ];

  useEffect(() => { fetchPosts(); }, []);

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/admin/boards');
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
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.authorName.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesCategory = true;
    if (activeTab === 'INQUIRY') {
      matchesCategory = post.category === 'QNA' && post.title.includes('[비밀번호 초기화 요청]');
    } else if (activeTab !== 'all') {
      matchesCategory = post.category === activeTab;
    }
    return matchesSearch && matchesCategory;
  });

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleCreateFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setCreateFiles(prev => [...prev, ...Array.from(e.target.files)]);
    }
  };

  const removeCreateFile = (index: number) => {
    setCreateFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleEditFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && editPost) {
      const formData = new FormData();
      Array.from(e.target.files).forEach(file => formData.append('files', file));
      fetch(`/api/boards/attachments?boardId=${editPost.id}`, { method: 'POST', body: formData })
        .then(() => fetchPosts());
    }
  };

  const handleDeleteAttachment = async (postId: string, attachmentId: string) => {
    if (!confirm('첨부파일을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/boards/attachments?id=${attachmentId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchPosts();
      }
    } catch (err) {
      console.error('Failed to delete attachment:', err);
    }
  };

  const handleTogglePublic = async (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;
    try {
      const res = await fetch(`/api/admin/boards/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !post.isPublic }),
      });
      if (res.ok) {
        setPosts(posts.map(p => p.id === postId ? { ...p, isPublic: !p.isPublic } : p));
      }
    } catch (err) {
      console.error('Failed to toggle public:', err);
    }
  };

  const handleTogglePin = async (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;
    try {
      const res = await fetch(`/api/admin/boards/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: !post.isPinned }),
      });
      if (res.ok) {
        setPosts(posts.map(p => p.id === postId ? { ...p, isPinned: !p.isPinned } : p));
      }
    } catch (err) {
      console.error('Failed to toggle pin:', err);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('이 게시물을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/boards/${postId}`, { method: 'DELETE' });
      if (res.ok) {
        setPosts(posts.filter(p => p.id !== postId));
      }
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  const handleCreate = async () => {
    if (!createTitle || !createContent) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', createTitle);
      formData.append('content', createContent);
      formData.append('category', createCategory);
      if (createPublishStartAt) formData.append('publishStartAt', createPublishStartAt);
      if (createPublishEndAt) formData.append('publishEndAt', createPublishEndAt);
      createFiles.forEach(file => formData.append('files', file));

      const res = await fetch('/api/admin/boards', { method: 'POST', body: formData });
      if (res.ok) {
        setShowCreateModal(false);
        setCreateTitle('');
        setCreateContent('');
        setCreateFiles([]);
        setCreatePublishStartAt('');
        setCreatePublishEndAt('');
        fetchPosts();
      }
    } catch (err) {
      console.error('Failed to create post:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleReplySubmit = async () => {
    if (!replyPost || !replyText) return;
    setSavingReply(true);
    try {
      const res = await fetch(`/api/admin/boards/${replyPost.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: replyText, contactEmail: contactEmail || null }),
      });
      if (res.ok) {
        setReplyPost(null);
        setReplyText('');
        setContactEmail('');
        fetchPosts();
      }
    } catch (err) {
      console.error('Failed to save reply:', err);
    } finally {
      setSavingReply(false);
    }
  };

  const handleEdit = (post: Post) => {
    setEditPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditCategory(post.category);
    setEditPublishStartAt(post.publishStartAt ? post.publishStartAt.split('T')[0] : '');
    setEditPublishEndAt(post.publishEndAt ? post.publishEndAt.split('T')[0] : '');
  };

  const handleEditSubmit = async () => {
    if (!editPost || !editTitle || !editContent) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/boards/${editPost.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          category: editCategory,
          publishStartAt: editPublishStartAt || null,
          publishEndAt: editPublishEndAt || null,
        }),
      });
      if (res.ok) {
        setEditPost(null);
        fetchPosts();
        alert('게시글이 수정되었습니다.');
      } else {
        const data = await res.json();
        alert(data.error || '수정 실패');
      }
    } catch (err) {
      console.error('Failed to edit post:', err);
      alert('수정 중 오류가 발생했습니다.');
    } finally {
      setSavingEdit(false);
    }
  };

  const getCategoryLabel = (category: string, title: string) => {
    if (category === 'QNA' && title.includes('[비밀번호 초기화 요청]')) return '비밀번호 문의';
    switch (category) {
      case 'NOTICE': return '공지사항';
      case 'FAQ': return 'FAQ';
      case 'QNA': return 'Q&A';
      case 'REVIEW': return '후기';
      default: return category;
    }
  };

  const getCategoryColor = (category: string, title: string) => {
    if (category === 'QNA' && title.includes('[비밀번호 초기화 요청]')) return 'bg-yellow-900/30 text-yellow-400';
    switch (category) {
      case 'NOTICE': return 'bg-red-900/30 text-red-400';
      case 'FAQ': return 'bg-cyan-900/30 text-cyan-400';
      case 'QNA': return 'bg-purple-900/30 text-purple-400';
      case 'REVIEW': return 'bg-green-900/30 text-green-400';
      default: return 'bg-slate-700 text-slate-300';
    }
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">게시판 관리</h1>
          <p className="mt-1 text-slate-400">게시물 및 문의사항을 관리합니다</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
        >
          <Plus className="h-4 w-4" />
          새 게시물 작성
        </button>
      </div>

      <div className="flex gap-1 border-b border-slate-800 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-cyan-500 text-cyan-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="제목, 내용 또는 작성자 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">게시물</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">카테고리</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">작성자</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">첨부</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">조회</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">답변</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">작성일</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">상태</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 uppercase">작업</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredPosts.map((post) => (
              <tr key={post.id} className="hover:bg-slate-800/30">
                <td className="px-4 py-4">
                  <button onClick={() => setViewPost(post)} className="text-left">
                    <div className="flex items-center gap-2">
                      {post.isPinned && <Pin className="h-4 w-4 text-yellow-400" />}
                      <div>
                        <p className="font-medium text-white">{post.title}</p>
                        <p className="text-sm text-slate-500 line-clamp-1">{post.content}</p>
                      </div>
                    </div>
                  </button>
                </td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getCategoryColor(post.category, post.title)}`}>
                    {getCategoryLabel(post.category, post.title)}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-slate-500" />
                    <span className="text-sm text-slate-300">{post.authorName}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  {post.attachments && post.attachments.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-sm text-slate-400">
                      <Paperclip className="h-3.5 w-3.5" /> {post.attachments.length}
                    </span>
                  ) : (
                    <span className="text-sm text-slate-600">-</span>
                  )}
                </td>
                <td className="px-4 py-4 text-center text-sm text-slate-400">{post.viewCount}</td>
                <td className="px-4 py-4 text-center text-sm text-slate-400">
                  <div className="flex items-center justify-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {post.reply ? 1 : 0}
                  </div>
                </td>
                <td className="px-4 py-4 text-sm text-slate-500">
                  {new Date(post.createdAt).toLocaleDateString('ko-KR')}
                </td>
                <td className="px-4 py-4 text-center">
                  {post.reply ? (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-900/30 text-green-400">답변 완료</span>
                  ) : post.isPublic ? (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-900/30 text-green-400">공개</span>
                  ) : (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-slate-700 text-slate-400">비공개</span>
                  )}
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setViewPost(post)} className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white" title="보기">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleEdit(post)} className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-blue-400" title="수정">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    {(post.category === 'QNA' || post.category === 'FAQ' || post.category === 'REVIEW') && (
                      <button onClick={() => { setReplyPost(post); setReplyText(post.reply || ''); setContactEmail(post.contactEmail || ''); }}
                        className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-cyan-400" title={post.reply ? '답변 수정' : '답변 작성'}>
                        <Reply className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => handleTogglePin(post.id)} className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-yellow-400" title={post.isPinned ? '고정 해제' : '고정'}>
                      <Pin className={`h-4 w-4 ${post.isPinned ? 'fill-yellow-400' : ''}`} />
                    </button>
                    <button onClick={() => handleTogglePublic(post.id)} className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white" title={post.isPublic ? '비공개로 변경' : '공개로 변경'}>
                      {post.isPublic ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button onClick={() => handleDelete(post.id)} className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-red-400" title="삭제">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredPosts.length === 0 && (
          <div className="py-12 text-center text-slate-500">검색 결과가 없습니다</div>
        )}
      </div>

      {/* View Post Modal */}
      {viewPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">{viewPost.title}</h2>
              <button onClick={() => setViewPost(null)} className="text-slate-400 hover:text-white text-xl">✕</button>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
              <span className="flex items-center gap-1"><User className="h-3 w-3" /> {viewPost.authorName}</span>
              <span>{new Date(viewPost.createdAt).toLocaleString('ko-KR')}</span>
              <span>조회 {viewPost.viewCount}</span>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-4 mb-4">
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{viewPost.content}</p>
            </div>

            {viewPost.attachments && viewPost.attachments.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-1">
                  <Paperclip className="h-4 w-4" /> 첨부파일 ({viewPost.attachments.length})
                </h4>
                <div className="space-y-2">
                  {viewPost.attachments.map(att => (
                    <div key={att.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {att.isImage ? <ImageIcon className="h-4 w-4 text-cyan-400 shrink-0" /> : <FileText className="h-4 w-4 text-slate-400 shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-sm text-white truncate">{att.originalName}</p>
                          <p className="text-xs text-slate-500">{formatFileSize(att.fileSize)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a href={att.fileKey} download={att.originalName} className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white">
                          <Download className="h-4 w-4" />
                        </a>
                        <button onClick={() => handleDeleteAttachment(viewPost.id, att.id)} className="p-1.5 rounded hover:bg-red-900/30 text-slate-400 hover:text-red-400">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {viewPost.attachments.filter(a => a.isImage).map(att => (
                    <div key={att.id} className="rounded-lg overflow-hidden border border-slate-700">
                      <img src={att.fileKey} alt={att.originalName} className="w-full h-32 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewPost.reply && (
              <div className="rounded-lg border border-cyan-900/30 bg-cyan-950/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Reply className="h-4 w-4 text-cyan-400" />
                  <span className="text-sm font-semibold text-cyan-400">관리자 답변</span>
                </div>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{viewPost.reply}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-white mb-4">새 게시물 작성</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                <select value={createCategory} onChange={(e) => setCreateCategory(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  <option value="NOTICE">공지사항</option>
                  <option value="FAQ">FAQ</option>
                  <option value="QNA">Q&A</option>
                  <option value="REVIEW">후기</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">제목</label>
                <input type="text" value={createTitle} onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="제목을 입력하세요" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">내용</label>
                <textarea value={createContent} onChange={(e) => setCreateContent(e.target.value)} rows={6}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="내용을 입력하세요" />
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1">첨부파일</label>
                <input ref={createFileRef} type="file" multiple onChange={handleCreateFileSelect} className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.txt,.zip" />
                <button type="button" onClick={() => createFileRef.current?.click()}
                  className="flex items-center gap-2 w-full rounded-lg border border-dashed border-slate-600 bg-slate-800/50 px-4 py-3 text-sm text-slate-400 hover:text-white hover:border-cyan-500 transition">
                  <Paperclip className="h-4 w-4" /> 파일 첨부
                </button>
                {createFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {createFiles.map((file, i) => (
                      <div key={i} className="flex items-center justify-between rounded-lg bg-slate-800 px-3 py-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {file.type.startsWith('image/') ? <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" /> : <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                          <span className="text-xs text-white truncate">{file.name}</span>
                          <span className="text-xs text-slate-500 shrink-0">({formatFileSize(file.size)})</span>
                        </div>
                        <button onClick={() => removeCreateFile(i)} className="text-slate-400 hover:text-red-400 shrink-0">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">게시 시작일</label>
                  <input type="date" value={createPublishStartAt} onChange={(e) => setCreatePublishStartAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">게시 종료일</label>
                  <input type="date" value={createPublishEndAt} onChange={(e) => setCreatePublishEndAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleCreate} disabled={saving || !createTitle || !createContent}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} 작성 완료
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reply Modal */}
      {replyPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[85vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-white mb-1">문의 답변</h2>
            <p className="text-sm text-slate-400 mb-4">{replyPost.title}</p>

            <div className="mb-4 rounded-lg bg-slate-800/50 p-3">
              <p className="text-xs text-slate-500 mb-1">사용자 문의 내용</p>
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{replyPost.content}</p>
            </div>

            {replyPost.attachments && replyPost.attachments.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-1">
                  <Paperclip className="h-4 w-4" /> 첨부파일 ({replyPost.attachments.length})
                </h4>
                <div className="space-y-1">
                  {replyPost.attachments.map(att => (
                    <div key={att.id} className="flex items-center justify-between rounded-lg bg-slate-800/50 px-3 py-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {att.isImage ? <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" /> : <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                        <span className="text-xs text-white truncate">{att.originalName}</span>
                        <span className="text-xs text-slate-500 shrink-0">({formatFileSize(att.fileSize)})</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a href={att.fileKey} download={att.originalName} className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white">
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button onClick={() => handleDeleteAttachment(replyPost.id, att.id)} className="p-1 rounded hover:bg-red-900/30 text-slate-400 hover:text-red-400">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">답변 내용 <span className="text-red-400">*</span></label>
                <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={4}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="문의에 대한 답변을 입력하세요." />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">연락처 이메일</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-10 pr-3 py-2 text-sm text-white" placeholder="answer@company.com" />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setReplyPost(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleReplySubmit} disabled={savingReply || !replyText}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {savingReply ? <><Loader2 className="h-4 w-4 animate-spin" /> 저장 중...</> : <><Reply className="h-4 w-4" /> 답변 등록</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-white mb-4">게시글 수정</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                <select value={editCategory} onChange={(e) => setEditCategory(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  <option value="NOTICE">공지사항</option>
                  <option value="FAQ">FAQ</option>
                  <option value="QNA">Q&A</option>
                  <option value="REVIEW">후기</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">제목</label>
                <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="제목을 입력하세요" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">내용</label>
                <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={6}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="내용을 입력하세요" />
              </div>

              {/* Existing attachments */}
              {editPost.attachments && editPost.attachments.length > 0 && (
                <div>
                  <label className="block text-sm text-slate-400 mb-1">현재 첨부파일</label>
                  <div className="space-y-1">
                    {editPost.attachments.map(att => (
                      <div key={att.id} className="flex items-center justify-between rounded-lg bg-slate-800 px-3 py-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {att.isImage ? <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" /> : <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                          <span className="text-xs text-white truncate">{att.originalName}</span>
                          <span className="text-xs text-slate-500 shrink-0">({formatFileSize(att.fileSize)})</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a href={att.fileKey} download={att.originalName} className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white">
                            <Download className="h-3.5 w-3.5" />
                          </a>
                          <button onClick={() => handleDeleteAttachment(editPost.id, att.id)} className="p-1 rounded hover:bg-red-900/30 text-slate-400 hover:text-red-400">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add new attachments */}
              <div>
                <label className="block text-sm text-slate-400 mb-1">파일 추가</label>
                <input ref={editFileRef} type="file" multiple onChange={handleEditFileSelect} className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.txt,.zip" />
                <button type="button" onClick={() => editFileRef.current?.click()}
                  className="flex items-center gap-2 w-full rounded-lg border border-dashed border-slate-600 bg-slate-800/50 px-4 py-3 text-sm text-slate-400 hover:text-white hover:border-cyan-500 transition">
                  <Paperclip className="h-4 w-4" /> 파일 추가 첨부
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">게시 시작일</label>
                  <input type="date" value={editPublishStartAt} onChange={(e) => setEditPublishStartAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">게시 종료일</label>
                  <input type="date" value={editPublishEndAt} onChange={(e) => setEditPublishEndAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setEditPost(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleEditSubmit} disabled={savingEdit || !editTitle || !editContent}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />} 저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
