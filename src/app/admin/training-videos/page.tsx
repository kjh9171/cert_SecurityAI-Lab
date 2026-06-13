'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Switch } from '@/components/ui/Switch';
import { Label } from '@/components/ui/Label';

interface TrainingVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  description: string;
  isFeatured: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export default function TrainingVideosAdminPage() {
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState<TrainingVideo | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newIsFeatured, setNewIsFeatured] = useState(false);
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
          order: newOrder,
        }),
      });
      if (res.ok) {
        setNewTitle('');
        setNewYoutubeUrl('');
        setNewDescription('');
        setNewIsFeatured(false);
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
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-cyan-500 hover:bg-cyan-600 text-white"
        >
          {showAddForm ? '취소' : '+ 새 비디오 추가'}
        </Button>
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
              <Label htmlFor="newTitle" className="text-slate-300 text-sm">제목</Label>
              <Input
                id="newTitle"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="비디오 제목"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div>
              <Label htmlFor="newYoutubeUrl" className="text-slate-300 text-sm">YouTube URL</Label>
              <Input
                id="newYoutubeUrl"
                value={newYoutubeUrl}
                onChange={(e) => setNewYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div>
              <Label htmlFor="newDescription" className="text-slate-300 text-sm">설명</Label>
              <Textarea
                id="newDescription"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="비디오 설명"
                className="bg-slate-900 border-slate-700 text-white min-h-[80px]"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="newIsFeatured"
                checked={newIsFeatured}
                onCheckedChange={setNewIsFeatured}
              />
              <Label htmlFor="newIsFeatured" className="text-slate-300 text-sm">피드 강조</Label>
            </div>
            <div>
              <Label htmlFor="newOrder" className="text-slate-300 text-sm">순서</Label>
              <Input
                id="newOrder"
                type="number"
                value={newOrder}
                onChange={(e) => setNewOrder(parseInt(e.target.value) || 0)}
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={createVideo}
                className="bg-cyan-500 hover:bg-cyan-600 text-white"
                disabled={!newTitle || !newYoutubeUrl}
              >
                추가
              </Button>
              <Button
                onClick={() => setShowAddForm(false)}
                variant="outline"
                className="text-slate-300"
              >
                취소
              </Button>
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
                          <Input
                            value={editingVideo.title}
                            onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                            className="bg-slate-900 border-slate-700 text-white h-8"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <Input
                            value={editingVideo.youtubeUrl}
                            onChange={(e) => setEditingVideo({ ...editingVideo, youtubeUrl: e.target.value })}
                            className="bg-slate-900 border-slate-700 text-white h-8"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <Textarea
                            value={editingVideo.description}
                            onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                            className="bg-slate-900 border-slate-700 text-white h-16 min-h-[40px]"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <Switch
                            checked={editingVideo.isFeatured}
                            onCheckedChange={(checked) => setEditingVideo({ ...editingVideo, isFeatured: checked })}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <Input
                            type="number"
                            value={editingVideo.order}
                            onChange={(e) => setEditingVideo({ ...editingVideo, order: parseInt(e.target.value) || 0 })}
                            className="bg-slate-900 border-slate-700 text-white h-8 w-16"
                          />
                        </td>
                        <td className="py-2 px-2 text-slate-400">
                          {new Date(video.createdAt).toLocaleDateString('ko-KR')}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              onClick={() => updateVideo(editingVideo)}
                              className="bg-green-500 hover:bg-green-600 text-white text-xs px-2 py-1 h-6"
                            >
                              저장
                            </Button>
                            <Button
                              onClick={cancelEditing}
                              variant="outline"
                              className="text-slate-300 text-xs px-2 py-1 h-6"
                            >
                              취소
                            </Button>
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
                        <td className="py-2 px-2 text-slate-400 whitespace-nowrap">
                          {new Date(video.createdAt).toLocaleDateString('ko-KR')}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              onClick={() => startEditing(video)}
                              variant="outline"
                              className="text-cyan-400 hover:text-cyan-300 text-xs px-2 py-1 h-6"
                            >
                              수정
                            </Button>
                            <Button
                              onClick={() => deleteVideo(video.id)}
                              variant="outline"
                              className="text-red-400 hover:text-red-300 text-xs px-2 py-1 h-6"
                            >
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
        )}
      </Card>
    </div>
  );
}
