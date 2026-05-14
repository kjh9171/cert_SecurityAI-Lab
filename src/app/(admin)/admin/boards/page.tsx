'use client';

import { useEffect, useState } from 'react';
import { Search, Plus, Eye, EyeOff, MessageSquare, User, Pin, Loader2 } from 'lucide-react';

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
}

export default function BoardsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createContent, setCreateContent] = useState('');
  const [createCategory, setCreateCategory] = useState<'NOTICE' | 'FAQ' | 'QNA' | 'REVIEW'>('NOTICE');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'NOTICE' | 'FAQ' | 'QNA' | 'REVIEW'>('all');

  useEffect(() => {
    fetchPosts();
  }, []);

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
    const matchesCategory = activeTab === 'all' || post.category === activeTab;
    return matchesSearch && matchesCategory;
  });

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
      const res = await fetch('/api/admin/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: createTitle, content: createContent, category: createCategory }),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setCreateTitle('');
        setCreateContent('');
        fetchPosts();
      }
    } catch (err) {
      console.error('Failed to create post:', err);
    } finally {
      setSaving(false);
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'NOTICE': return '공지사항';
      case 'FAQ': return '자주 묻는 질문';
      case 'QNA': return '질문과 답변';
      case 'REVIEW': return '후기';
      default: return category;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'NOTICE': return 'bg-red-900/30 text-red-400';
      case 'FAQ': return 'bg-cyan-900/30 text-cyan-400';
      case 'QNA': return 'bg-purple-900/30 text-purple-400';
      case 'REVIEW': return 'bg-yellow-900/30 text-yellow-400';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const tabs = [
    { id: 'all', label: '전체' },
    { id: 'NOTICE', label: '공지사항' },
    { id: 'FAQ', label: 'FAQ' },
    { id: 'QNA', label: 'Q&A' },
    { id: 'REVIEW', label: '후기' },
  ];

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
          <p className="mt-1 text-slate-400">게시물 및 댓글을 관리합니다</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
        >
          <Plus className="h-4 w-4" />
          새 게시물 작성
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-cyan-500 text-cyan-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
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

      {/* Posts Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">게시물</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">카테고리</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">작성자</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">조회</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">댓글</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">작성일</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">상태</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 uppercase">작업</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredPosts.map((post) => (
              <tr key={post.id} className="hover:bg-slate-800/30">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    {post.isPinned && (
                      <Pin className="h-4 w-4 text-yellow-400" />
                    )}
                    <div>
                      <p className="font-medium text-white">{post.title}</p>
                      <p className="text-sm text-slate-500 line-clamp-1">{post.content}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getCategoryColor(post.category)}`}>
                    {getCategoryLabel(post.category)}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-slate-500" />
                    <span className="text-sm text-slate-300">{post.authorName}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-center text-sm text-slate-400">
                  {post.viewCount}
                </td>
                <td className="px-4 py-4 text-center text-sm text-slate-400">
                  <div className="flex items-center justify-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {post.commentCount}
                  </div>
                </td>
                <td className="px-4 py-4 text-sm text-slate-500">
                  {new Date(post.createdAt).toLocaleDateString('ko-KR')}
                </td>
                <td className="px-4 py-4 text-center">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    post.isPublic ? 'bg-green-900/30 text-green-400' : 'bg-slate-700 text-slate-400'
                  }`}>
                    {post.isPublic ? '공개' : '비공개'}
                  </span>
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => handleTogglePin(post.id)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-yellow-400"
                      title={post.isPinned ? '고정 해제' : '고정'}
                    >
                      <Pin className={`h-4 w-4 ${post.isPinned ? 'fill-yellow-400' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleTogglePublic(post.id)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white"
                      title={post.isPublic ? '비공개로 변경' : '공개로 변경'}
                    >
                      {post.isPublic ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => handleDelete(post.id)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-red-400"
                      title="삭제"
                    >
                      삭제
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredPosts.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            검색 결과가 없습니다
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="text-lg font-bold text-white mb-4">새 게시물 작성</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                <select
                  value={createCategory}
                  onChange={(e) => setCreateCategory(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                >
                  <option value="NOTICE">공지사항</option>
                  <option value="FAQ">FAQ</option>
                  <option value="QNA">Q&A</option>
                  <option value="REVIEW">후기</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">제목</label>
                <input
                  type="text"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="제목을 입력하세요"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">내용</label>
                <textarea
                  value={createContent}
                  onChange={(e) => setCreateContent(e.target.value)}
                  rows={6}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                  placeholder="내용을 입력하세요"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white"
              >
                취소
              </button>
              <button
                onClick={handleCreate}
                disabled={saving || !createTitle || !createContent}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                작성 완료
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}