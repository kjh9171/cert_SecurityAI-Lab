'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Search, Plus, ExternalLink, Check, X, Loader2 } from 'lucide-react';

interface TrainingVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  description: string;
  isFeatured: boolean;
  isPublished: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  channelTitle: string;
  duration?: string;
  viewCount?: number;
}

export default function TrainingVideosAdminPage() {
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState<TrainingVideo | null>(null);
  const [showYouTubeSearch, setShowYouTubeSearch] = useState(false);
  const [youtubeVideos, setYoutubeVideos] = useState<YouTubeVideo[]>([]);
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [youtubeSearchQuery, setYoutubeSearchQuery] = useState('');
  const [youtubePageToken, setYoutubePageToken] = useState<string | null>(null);
  const [selectedVideos, setSelectedVideos] = useState<Set<string>>(new Set());

  const [newTitle, setNewTitle] = useState('');
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newIsFeatured, setNewIsFeatured] = useState(false);
  const [newIsPublished, setNewIsPublished] = useState(true);
  const [newOrder, setNewOrder] = useState(0);

  const fetchVideos = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/training-videos');
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      } else {
        setError('교육 비디오 데이터를 불러오지 못했습니다.');
      }
    } catch (err) {
      console.error('Load training videos failed:', err);
      setError('교육 비디오 데이터 로드 중 네트워크 오류가 발생했습니다.');
    }
    setLoading(false);
  };

  const fetchYouTubeVideos = async (searchQuery?: string, pageToken?: string) => {
    setYoutubeLoading(true);
    setYoutubeError(null);
    try {
      const params = new URLSearchParams({
        action: 'search',
        maxResults: '20',
        order: 'date',
      });
      if (searchQuery) params.set('q', searchQuery);
      if (pageToken) params.set('pageToken', pageToken);

      const res = await fetch(`/api/admin/youtube/search?${params}`);
      if (res.ok) {
        const data = await res.json();
        if (pageToken) {
          setYoutubeVideos(prev => [...prev, ...data.videos]);
        } else {
          setYoutubeVideos(data.videos);
        }
        setYoutubePageToken(data.nextPageToken || null);
      } else {
        const err = await res.json();
        setYoutubeError(err.error || 'YouTube 비디오를 불러오지 못했습니다.');
      }
    } catch (err) {
      console.error('Fetch YouTube videos failed:', err);
      setYoutubeError('네트워크 오류가 발생했습니다.');
    }
    setYoutubeLoading(false);
  };

  const addSelectedYouTubeVideos = async () => {
    const selectedIds = Array.from(selectedVideos);
    if (selectedIds.length === 0) return;

    try {
      const res = await fetch('/api/admin/youtube/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoIds: selectedIds }),
      });
      if (res.ok) {
        await res.json();
        setSelectedVideos(new Set());
        setShowYouTubeSearch(false);
        fetchVideos();
      } else {
        const err = await res.json();
        alert(err.error || '비디오 추가에 실패했습니다.');
      }
    } catch (err) {
      console.error('Add YouTube videos failed:', err);
      alert('비디오 추가 중 오류가 발생했습니다.');
    }
  };

  const toggleVideoSelection = (videoId: string) => {
    setSelectedVideos(prev => {
      const next = new Set(prev);
      if (next.has(videoId)) {
        next.delete(videoId);
      } else {
        next.add(videoId);
      }
      return next;
    });
  };

  const formatDuration = (isoDuration?: string) => {
    if (!isoDuration) return '';
    const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return '';
    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatViewCount = (count?: number) => {
    if (!count) return '';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const createVideo = async () => {
    if (!newTitle || !newYoutubeUrl) return;
    try {
      const res = await fetch('/api/admin/training-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          youtubeUrl: newYoutubeUrl,
          description: newDescription,
          isFeatured: newIsFeatured,
          isPublished: newIsPublished,
          order: newOrder,
        }),
      });
      if (res.ok) {
        setNewTitle('');
        setNewYoutubeUrl('');
        setNewDescription('');
        setNewIsFeatured(false);
        setNewIsPublished(true);
        setNewOrder(0);
        setShowAddForm(false);
        fetchVideos();
      }
    } catch (err) {
      console.error('Create video failed:', err);
    }
  };

  const updateVideo = async (video: TrainingVideo) => {
    try {
      const res = await fetch('/api/admin/training-videos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(video),
      });
      if (res.ok) {
        setEditingVideo(null);
        fetchVideos();
      }
    } catch (err) {
      console.error('Update video failed:', err);
    }
  };

  const deleteVideo = async (id: string) => {
    if (!confirm('이 교육 비디오를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/training-videos?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchVideos();
      }
    } catch (err) {
      console.error('Delete video failed:', err);
    }
  };

  const startEditing = (video: TrainingVideo) => {
    setEditingVideo({ ...video });
  };

  const cancelEditing = () => {
    setEditingVideo(null);
  };

  const filteredVideos = videos.filter(video =>
    video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    video.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    fetchVideos();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
        <p className="text-red-400 font-semibold mb-2">데이터 로딩 실패</p>
        <p className="text-sm text-slate-400 mb-4">{error}</p>
        <button
          onClick={fetchVideos}
          className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-bold hover:bg-cyan-600 transition"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">교육 비디오 관리</h1>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => {
              setShowYouTubeSearch(true);
              fetchYouTubeVideos();
            }}
            variant="outline"
            className="gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span>YouTube에서 가져오기</span>
          </Button>
          <Button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-cyan-500 hover:bg-cyan-600 text-white"
          >
            {showAddForm ? '취소' : '+ 직접 추가'}
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder="제목 또는 설명으로 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <svg
          className="absolute right-3 top-2.5 w-5 h-5 text-slate-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-cyan-400 mb-4">새 비디오 추가</h3>
          <div className="space-y-4">
            <div>
              <label htmlFor="newTitle" className="text-slate-300 text-sm">제목</label>
              <input
                id="newTitle"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="비디오 제목"
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label htmlFor="newYoutubeUrl" className="text-slate-300 text-sm">YouTube URL</label>
              <input
                id="newYoutubeUrl"
                type="text"
                value={newYoutubeUrl}
                onChange={(e) => setNewYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label htmlFor="newDescription" className="text-slate-300 text-sm">설명</label>
              <textarea
                id="newDescription"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="비디오 설명"
                rows={4}
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                id="newIsFeatured"
                type="checkbox"
                checked={newIsFeatured}
                onChange={(e) => setNewIsFeatured(e.target.checked)}
                className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500 focus:ring-2"
              />
              <label htmlFor="newIsFeatured" className="text-slate-300 text-sm">피드 강조</label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                id="newIsPublished"
                type="checkbox"
                checked={newIsPublished}
                onChange={(e) => setNewIsPublished(e.target.checked)}
                className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500 focus:ring-2"
              />
              <label htmlFor="newIsPublished" className="text-slate-300 text-sm">공개</label>
            </div>
            <div>
              <label htmlFor="newOrder" className="text-slate-300 text-sm">순서</label>
              <input
                id="newOrder"
                type="number"
                value={newOrder}
                onChange={(e) => setNewOrder(parseInt(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={createVideo}
                className="px-4 py-2 bg-cyan-500 text-white text-sm font-bold rounded hover:bg-cyan-600 transition disabled:opacity-50"
                disabled={!newTitle || !newYoutubeUrl}
              >
                추가
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-slate-700 text-slate-300 text-sm font-bold rounded hover:bg-slate-600 transition"
              >
                취소
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Videos List */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-cyan-400">교육 비디오 목록</h3>
          <Badge variant="neutral" className="text-xs">
            총 {filteredVideos.length}개
          </Badge>
        </div>

        {filteredVideos.length === 0 ? (
          <p className="text-slate-500 text-center py-8">
            {searchTerm ? '검색 결과가 없습니다.' : '등록된 교육 비디오가 없습니다.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-700">
                  <th className="text-left py-2 px-2">제목</th>
                  <th className="text-left py-2 px-2">YouTube URL</th>
                  <th className="text-left py-2 px-2">설명</th>
                  <th className="text-center py-2 px-2">피드 강조</th>
                  <th className="text-center py-2 px-2">순서</th>
                  <th className="text-center py-2 px-2">상태</th>
                  <th className="text-left py-2 px-2">생성일</th>
                  <th className="text-center py-2 px-2">관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredVideos.map((video) => (
                  <tr key={video.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                    {editingVideo?.id === video.id ? (
                      // Edit form
                      <>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={editingVideo.title}
                            onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={editingVideo.youtubeUrl}
                            onChange={(e) => setEditingVideo({ ...editingVideo, youtubeUrl: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <textarea
                            value={editingVideo.description}
                            onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                            rows={2}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={editingVideo.isFeatured}
                            onChange={(e) => setEditingVideo({ ...editingVideo, isFeatured: e.target.checked })}
                            className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            value={editingVideo.order}
                            onChange={(e) => setEditingVideo({ ...editingVideo, order: parseInt(e.target.value) || 0 })}
                            className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={editingVideo.isPublished}
                            onChange={(e) => setEditingVideo({ ...editingVideo, isPublished: e.target.checked })}
                            className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500"
                          />
                        </td>
                        <td className="py-2 px-2 text-slate-400">
                          {new Date(video.createdAt).toLocaleDateString('ko-KR')}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => updateVideo(editingVideo)}
                              className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded hover:bg-green-600 transition"
                            >
                              저장
                            </button>
                            <button
                              onClick={cancelEditing}
                              className="px-2 py-1 bg-slate-600 text-slate-300 text-xs font-bold rounded hover:bg-slate-500 transition"
                            >
                              취소
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      // Display mode
                      <>
                        <td className="py-2 px-2 text-white font-medium">{video.title}</td>
                        <td className="py-2 px-2 text-slate-300 max-w-xs truncate">
                          <a
                            href={video.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:underline"
                          >
                            {video.youtubeUrl}
                          </a>
                        </td>
                        <td className="py-2 px-2 text-slate-400 max-w-xs truncate">
                          {video.description}
                        </td>
                        <td className="py-2 px-2 text-center">
                          {video.isFeatured ? (
                            <Badge variant="high" className="text-[10px]">피드 강조</Badge>
                          ) : (
                            <span className="text-slate-500 text-xs">-</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center text-slate-400">{video.order}</td>
                        <td className="py-2 px-2 text-center">
                          {video.isPublished ? (
                            <Badge variant="low" className="text-[10px]">공개</Badge>
                          ) : (
                            <Badge variant="neutral" className="text-[10px]">비공개</Badge>
                          )}
                        </td>
                        <td className="py-2 px-2 text-slate-400 whitespace-nowrap">
                          {new Date(video.createdAt).toLocaleDateString('ko-KR')}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => startEditing(video)}
                              className="px-2 py-1 bg-cyan-500 text-white text-xs font-bold rounded hover:bg-cyan-600 transition"
                            >
                              수정
                            </button>
                            <button
                              onClick={() => deleteVideo(video.id)}
                              className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded hover:bg-red-600 transition"
                            >
                              삭제
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* YouTube Search Modal */}
      {showYouTubeSearch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-700">
              <h3 className="text-lg font-bold text-cyan-400 flex items-center gap-2">
                <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                YouTube 비디오 검색 및 추가
              </h3>
              <button
                onClick={() => {
                  setShowYouTubeSearch(false);
                  setYoutubeVideos([]);
                  setSelectedVideos(new Set());
                }}
                className="p-2 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-slate-700">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={youtubeSearchQuery}
                    onChange={(e) => setYoutubeSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchYouTubeVideos((e.target as HTMLInputElement).value)}
                    placeholder="검색어 입력 (채널 내 검색 또는 키워드 검색)"
                    className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <Button
                  onClick={() => fetchYouTubeVideos(youtubeSearchQuery)}
                  disabled={youtubeLoading}
                  className="whitespace-nowrap"
                >
                  {youtubeLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      검색 중...
                    </>
                  ) : (
                    '검색'
                  )}
                </Button>
              </div>
            </div>

            {/* YouTube Videos Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {youtubeError && (
                <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm">
                  {youtubeError}
                </div>
              )}

              {youtubeVideos.length === 0 && !youtubeLoading && !youtubeError ? (
                <div className="text-center py-12 text-slate-500">
                  <svg className="w-12 h-12 mx-auto mb-3 text-slate-600" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <p>검색 결과가 없습니다. 검색어를 입력해주세요.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {youtubeVideos.map((video) => {
                    const isSelected = selectedVideos.has(video.videoId);
                    return (
                      <div
                        key={video.videoId}
                        className={`relative bg-slate-800 rounded-xl border-2 transition-all ${
                          isSelected
                            ? 'border-cyan-500 bg-cyan-500/10'
                            : 'border-slate-700 hover:border-cyan-500/50'
                        }`}
                        onClick={() => toggleVideoSelection(video.videoId)}
                      >
                        <div className="aspect-video relative">
                          <img
                            src={video.thumbnailUrl}
                            alt={video.title}
                            className="w-full h-full object-cover rounded-t-xl"
                            loading="lazy"
                          />
                          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-0.5 rounded">
                            {formatDuration(video.duration)}
                          </div>
                          {isSelected && (
                            <div className="absolute inset-0 bg-cyan-500/20 rounded-t-xl flex items-center justify-center">
                              <Check className="w-8 h-8 text-cyan-400" />
                            </div>
                          )}
                        </div>
                        <div className="p-3">
                          <h4 className="font-medium text-white line-clamp-2 mb-1">{video.title}</h4>
                          <p className="text-xs text-slate-400 line-clamp-2 mb-2">{video.description}</p>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <ExternalLink className="w-3 h-3" />
                              {video.channelTitle}
                            </span>
                            {video.viewCount && (
                              <span className="flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                {formatViewCount(video.viewCount)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Load More */}
              {youtubePageToken && !youtubeLoading && (
                <div className="text-center mt-6">
                  <Button
                    variant="outline"
                    onClick={() => fetchYouTubeVideos(youtubeSearchQuery, youtubePageToken)}
                    className="w-full"
                  >
                    더 보기
                  </Button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-700 flex items-center justify-between">
              <span className="text-sm text-slate-400">
                {selectedVideos.size}개 선택됨
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowYouTubeSearch(false);
                    setYoutubeVideos([]);
                    setSelectedVideos(new Set());
                  }}
                >
                  취소
                </Button>
                <Button
                  onClick={addSelectedYouTubeVideos}
                  disabled={selectedVideos.size === 0}
                  className="bg-cyan-500 hover:bg-cyan-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {selectedVideos.size}개 추가
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
