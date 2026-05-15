'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Bell, Pin, MessageSquare, User, ChevronRight, Search, Plus, Loader2,
  Mail, Reply, Eye, EyeOff, Megaphone,
} from 'lucide-react';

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

  const tabs = [
    { id: 'NOTICE', label: '공지사항', icon: Megaphone },
    { id: 'FAQ', label: 'FAQ', icon: MessageSquare },
    { id: 'QNA', label: 'Q&A', icon: MessageSquare },
    { id: 'REVIEW', label: '후기', icon: MessageSquare },
  ];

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
    if (post.category === 'QNA' && !post.isPublic) {
      if (post.authorEmail !== session?.user?.email) return false;
    }
    if (!post.isPublic && post.category === 'NOTICE') return false;
    if (!post.isPublic && post.category !== 'QNA') return false;
    if (post.category !== activeTab) return false;
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleWriteSubmit = async () => {
    if (!writeTitle || !writeContent) return;
    setSaving(true);
    try {
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: writeTitle, content: writeContent, category: writeCategory }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowWriteModal(false);
        setWriteTitle('');
        setWriteContent('');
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
                  {post.reply && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-900/30 px-2 py-0.5 text-xs text-green-400">
                      답변 완료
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
          </div>
        </div>
      )}

      {/* Write Modal */}
      {showWriteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="text-lg font-bold text-white mb-4">문의 작성</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">분류</label>
                <select value={writeCategory} onChange={(e) => setWriteCategory(e.target.value as any)}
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
    </div>
  );
}
