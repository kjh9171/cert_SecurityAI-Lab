'use client';
import { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertTriangle, FileText } from 'lucide-react';

interface ActionPlanItem {
  id: string;
  gapItemId: string;
  actionDescription: string;
  assignedPerson: string;
  deadline: string;
  status: 'pending' | 'in-progress' | 'completed';
}

export default async function ActionPlanPage({ params }: { params: { reportId: string } }) {
  const { reportId } = params;
  const [actionPlanItems, setActionPlanItems] = useState<ActionPlanItem[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<ActionPlanItem | null>(null);

  useEffect(() => {
    // Fetch action plans from API
    fetchActionPlans(reportId);
  }, [reportId]);

  const fetchActionPlans = async (reportId: string) => {
    try {
      const response = await fetch(`/api/v1/gap-analysis/reports/${reportId}/action-plan`);
      const data = await response.json();
      if (data.success) {
        setActionPlanItems(data.actionPlans || []);
      }
    } catch (error) {
      console.error('Failed to fetch action plans:', error);
    }
  };

  const saveActionPlan = async () => {
    if (!editingItem) return;

    try {
      const response = await fetch(`/api/v1/gap-analysis/reports/${reportId}/action-plan`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingItem),
      });

      if (response.ok) {
        setActionPlanItems(prev => prev.map(item => item.id === editingItem.id ? editingItem : item));
        setIsEditing(false);
        setEditingItem(null);
        alert('개선 계획 저장 완료!');
      } else {
        alert('저장에 실패했습니다.');
      }
    } catch (error) {
      console.error('Save error:', error);
      alert('네트워크 오류입니다.');
    }
  };

  const deleteActionPlan = async (id: string) => {
    try {
      const response = await fetch(`/api/v1/gap-analysis/reports/${reportId}/action-plan/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setActionPlanItems(prev => prev.filter(item => item.id !== id));
        alert('삭제 완료!');
      } else {
        alert('삭제 중 오류가 발생했습니다.');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('네트워크 오류입니다.');
    }
  };

  const getGapItems = async () => {
    try {
      const response = await fetch(`/api/v1/gap-analysis/reports/${reportId}`);
      const data = await response.json();
      return data.gaps || [];
    } catch (error) {
      console.error('Error fetching gaps:', error);
      return [];
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'in-progress': return <Clock className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* 헤더 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">개선 계획 (Action Plan) 관리</h1>
          <p className="text-gray-600">보고서 ID: {reportId}</p>
        </div>

        {/* 요약 카드 */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">전체 항목</p>
            <p className="text-3xl font-bold text-gray-900">{actionPlanItems.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">진행 중</p>
            <p className="text-3xl font-bold text-blue-600">
              {actionPlanItems.filter(i => i.status === 'in-progress').length}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">완료</p>
            <p className="text-3xl font-bold text-green-600">
              {actionPlanItems.filter(i => i.status === 'completed').length}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-sm text-gray-600 mb-2">미시작</p>
            <p className="text-3xl font-bold text-orange-600">
              {actionPlanItems.filter(i => i.status === 'pending').length}
            </p>
          </div>
        </div>

        {/* 개선 계획 목록 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">개선 계획 항목</h2>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
            >
              {isEditing ? '취소' : '+ 추가'}
            </button>
          </div>

          {actionPlanItems.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>개선 계획 항목이 없습니다.</p>
              <p className="text-sm mt-2">처음 버튼을 눌러 추가하세요.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {actionPlanItems.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${getStatusColor(item.status)}`}>
                      {getStatusIcon(item.status)}
                    </div>
                    
                    <div className="flex-1">
                      {isEditing && item.id === editingItem?.id ? (
                        <EditForm
                          item={item}
                          onSave={(updated) => {
                            setEditingItem(updated);
                          }}
                          onCancel={() => {
                            setEditingItem(null);
                            setIsEditing(false);
                          }}
                        />
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-3 text-sm">
                            <span className="font-semibold text-gray-900">{item.actionDescription}</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                              {item.status === 'completed' ? '완료' : item.status === 'in-progress' ? '진행 중' : '미시작'}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <span className="text-gray-500">담당자:</span>
                              <span className="ml-2 font-medium">{item.assignedPerson}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">기한:</span>
                              <span className="ml-2 text-gray-700">{formatDate(item.deadline)}</span>
                            </div>
                          </div>

                          {item.status === 'completed' && (
                            <div className="mt-2 p-2 bg-green-50 rounded border border-green-200 text-sm text-green-800">
                              ✓ 개선 완료됨
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setIsEditing(true);
                      }}
                      className="p-2 text-gray-400 hover:text-gray-600"
                    >
                      ✏️
                    </button>

                    <button
                      onClick={() => deleteActionPlan(item.id)}
                      className="p-2 text-red-400 hover:text-red-600"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 진행률 표시 */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-semibold text-gray-800 mb-4">전체 진행률</h3>
          
          {actionPlanItems.length > 0 && (
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>진행状況</span>
              <span className="font-medium">
                {Math.round(
                  (actionPlanItems.filter(i => i.status === 'completed').length / actionPlanItems.length) * 100
                )}%
              </span>
            </div>
          )}

          <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
            <div
              className="bg-gradient-to-r from-blue-600 to-indigo-600 h-3 rounded-full transition-all duration-500"
              style={{
                width: actionPlanItems.length > 0 ? `${(actionPlanItems.filter(i => i.status === 'completed').length / actionPlanItems.length) * 100}%` : '0%',
              }}
            />
          </div>

          <p className="text-sm text-gray-600">
            {actionPlanItems.filter(i => i.status === 'completed').length}개 완료, 
            {actionPlanItems.length > 0 ? ` ${Math.round(100 - ((actionPlanItems.filter(i => i.status === 'completed').length / actionPlanItems.length) * 100))}개` : ''}개
          </p>
        </div>
      </div>
    </div>
  );
}

interface EditFormProps {
  item: ActionPlanItem;
  onSave: (item: ActionPlanItem) => void;
  onCancel: () => void;
}

function EditForm({ item, onSave, onCancel }: EditFormProps) {
  const [formData, setFormData] = useState<ActionPlanItem>(item);

  const handleChange = (field: keyof ActionPlanItem, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">조치 내용</label>
        <textarea
          value={formData.actionDescription}
          onChange={(e) => handleChange('actionDescription', e.target.value)}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">담당자</label>
        <input
          type="text"
          value={formData.assignedPerson}
          onChange={(e) => handleChange('assignedPerson', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">기한</label>
        <input
          type="date"
          value={formData.deadline}
          onChange={(e) => handleChange('deadline', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">진행 상태</label>
        <select
          value={formData.status}
          onChange={(e) => handleChange('status', e.target.value as 'pending' | 'in-progress' | 'completed')}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="pending">미시작</option>
          <option value="in-progress">진행 중</option>
          <option value="completed">완료</option>
        </select>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={(e) => onSave(formData)}
          className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          저장
        </button>
        <button
          onClick={onCancel}
          className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition-colors"
        >
          취소
        </button>
      </div>
    </div>
  );
}
