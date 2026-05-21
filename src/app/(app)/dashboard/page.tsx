'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { ComparisonFlowCard } from '@/components/dashboard/ComparisonFlowCard';
import { GapAnalysisGadget } from '@/components/dashboard/GapAnalysisGadget';
import MfaModal from '@/components/dashboard/MfaModal';
import { ComparisonReport, GapAnalysis, DashboardStats, AssetTimeline } from '@/types/dashboard';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assets, setAssets] = useState<AssetTimeline[]>([]);
  const [gaps, setGaps] = useState<GapAnalysis[]>([]);
  const [dangerousOverconfidence, setDangerousOverconfidence] = useState<GapAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (session?.user) {
        try {
          const [statsRes, assetsRes, gapsRes] = await Promise.all([
            fetch('/api/dashboard/stats'),
            fetch('/api/dashboard/assets'),
            fetch('/api/dashboard/gap-analysis'),
          ]);

          const statsData = await statsRes.json();
          const assetsData = await assetsRes.json();
          const gapsData = await gapsRes.json();

          setStats(statsData.stats);
          setAssets(assetsData.assets);
          setGaps(gapsData.gaps);
          setDangerousOverconfidence(gapsData.dangerous_overconfidence);
        } catch (error) {
          console.error('Failed to fetch dashboard data:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchData();
  }, [session]);

  if (status === 'loading') {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-slate-400">로딩 중...</div>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    // Not authenticated, redirect to login
    window.location.href = '/auth/login';
    return null;
  }

  const mockComparisonReport: ComparisonReport = {
    asset_id: "ASSET-7791",
    asset_name: "Core_Payment_API",
    masked_ip: "192.168.10.*",
    flow: {
      initial_baseline: {
        timestamp: "2026-05-17T10:00:00",
        self_score: 90.0,
        server_score: 15.0,
        high_vulns: 4,
        mid_vulns: 5,
        gap_status: "DANGEROUS_OVERCONFIDENCE"
      },
      latest_re_audit: {
        timestamp: "2026-05-21T14:30:00",
        self_score: 95.0,
        server_score: 95.0,
        high_vulns: 0,
        mid_vulns: 1,
        gap_status: "BALANCED"
      }
    },
    improvement_summary: {
      score_improved: 80.0,
      high_risk_resolved: 4,
      status: "IMPROVED"
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b border-slate-900 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">보안 대시보드</h1>
            <p className="text-sm text-slate-400 mt-1">자산별 진단 이력 대조 및 갭 분석</p>
          </div>
          <span className="text-xs font-mono bg-slate-900 px-3 py-1.5 rounded border border-slate-800 text-slate-400">
            Engine v2.0.0 Connected
          </span>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">총 자산 수</div>
              <div className="text-2xl font-bold text-white">{stats.total_assets}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">총 스캔 수</div>
              <div className="text-2xl font-bold text-white">{stats.total_scans}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">평균 점수</div>
              <div className="text-2xl font-bold text-emerald-400">{stats.average_score}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">위험 취약점</div>
              <div className="text-2xl font-bold text-red-400">
                {stats.critical_issues + stats.high_issues}
              </div>
            </div>
          </div>
        )}

        <ComparisonFlowCard report={mockComparisonReport} />
        
        <MfaModal />

        <GapAnalysisGadget gaps={gaps} dangerousOverconfidence={dangerousOverconfidence} />
      </div>
    </div>
  );
}
      }
    };

    fetchData();
  }, [session]);

  // Handle script creation
  const handleCreateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scriptForm.assetType || !scriptForm.fileName) return;

    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createScript',
          userId: session?.user?.id,
          assetType: scriptForm.assetType,
          fileName: scriptForm.fileName,
          version: scriptForm.version || '1.0'
        })
      });

      if (res.ok) {
        setScriptForm({ assetType: '', fileName: '', version: '' });
        setShowScriptForm(false);
        // Refresh data
        const assetsRes = await fetch('/api/dashboard/assets');
        const assetsData = await assetsRes.json();
        setAssets(assetsData.assets);
      }
    } catch (error) {
      console.error('Failed to create script:', error);
    }
  };

  // Handle script update
  const handleUpdateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScript || !editScriptForm) return;

    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updateScript',
          scriptId: editingScript,
          assetType: editScriptForm.assetType,
          fileName: editScriptForm.fileName,
          version: editScriptForm.version
        })
      });

      if (res.ok) {
        setEditingScript(null);
        setEditScriptForm(null);
        // Refresh data
        const assetsRes = await fetch('/api/dashboard/assets');
        const assetsData = await assetsRes.json();
        setAssets(assetsData.assets);
      }
    } catch (error) {
      console.error('Failed to update script:', error);
    }
  };

  // Handle script deletion
  const handleDeleteScript = async (scriptId: string) => {
    if (!confirm('정말 이 스크립트를 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`/api/admin?scriptId=${scriptId}`, { method: 'DELETE' });
      if (res.ok) {
        // Refresh data
        const assetsRes = await fetch('/api/dashboard/assets');
        const assetsData = await assetsRes.json();
        setAssets(assetsData.assets);
      }
    } catch (error) {
      console.error('Failed to delete script:', error);
    }
  };

  if (status === 'loading') {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-slate-400">로딩 중...</div>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    // Not authenticated, redirect to login
    window.location.href = '/auth/login';
    return null;
  }

  const mockComparisonReport: ComparisonReport = {
    asset_id: "ASSET-7791",
    asset_name: "Core_Payment_API",
    masked_ip: "192.168.10.*",
    flow: {
      initial_baseline: {
        timestamp: "2026-05-17T10:00:00",
        self_score: 90.0,
        server_score: 15.0,
        high_vulns: 4,
        mid_vulns: 5,
        gap_status: "DANGEROUS_OVERCONFIDENCE"
      },
      latest_re_audit: {
        timestamp: "2026-05-21T14:30:00",
        self_score: 95.0,
        server_score: 95.0,
        high_vulns: 0,
        mid_vulns: 1,
        gap_status: "BALANCED"
      }
    },
    improvement_summary: {
      score_improved: 80.0,
      high_risk_resolved: 4,
      status: "IMPROVED"
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b border-slate-900 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">보안 대시보드</h1>
            <p className="text-sm text-slate-400 mt-1">자산별 진단 이력 대조 및 갭 분석</p>
          </div>
          <span className="text-xs font-mono bg-slate-900 px-3 py-1.5 rounded border border-slate-800 text-slate-400">
            Engine v2.0.0 Connected
          </span>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">총 자산 수</div>
              <div className="text-2xl font-bold text-white">{stats.total_assets}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">총 스캔 수</div>
              <div className="text-2xl font-bold text-white">{stats.total_scans}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">평균 점수</div>
              <div className="text-2xl font-bold text-emerald-400">{stats.average_score}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">위험 취약점</div>
              <div className="text-2xl font-bold text-red-400">
                {stats.critical_issues + stats.high_issues}
              </div>
            </div>
          </div>
        )}

        <ComparisonFlowCard report={mockComparisonReport} />
        
        <MfaModal />

        <GapAnalysisGadget gaps={gaps} dangerousOverconfidence={dangerousOverconfidence} />
        
        {/* Script Management Section */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl">
          <div className="bg-slate-950/60 px-6 py-4 border-b border-slate-800/60">
            <h2 className="text-lg font-semibold text-white">스크립트 관리</h2>
          </div>
          
          <div className="p-6">
            {/* Script Creation Form */}
            {showScriptForm && (
              <div className="bg-slate-950/40 p-4 rounded-lg border border-slate-800/50 mb-4">
                <h3 className="text-sm font-semibold text-white mb-3">새 진단 스크립트 추가</h3>
                <form onSubmit={handleCreateScript} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium block text-slate-300">자산 유형</label>
                    <select
                      value={scriptForm.assetType}
                      onChange={(e) => setScriptForm({...scriptForm, assetType: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                      required
                    >
                      <option value="">선택하세요</option>
                      <option value="SERVER">서버</option>
                      <option value="NETWORK">네트워크</option>
                      <option value="DATABASE">데이터베이스</option>
                      <option value="WEB">웹 애플리케이션</option>
                      <option value="CLOUD">클라우드</option>
                      <option value="ENDPOINT">엔드포인트</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium block text-slate-300">스크립트 파일명</label>
                    <input
                      type="text"
                      value={scriptForm.fileName}
                      onChange={(e) => setScriptForm({...scriptForm, fileName: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                      placeholder="예: linux_security_check.sh"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium block text-slate-300">버전</label>
                    <input
                      type="text"
                      value={scriptForm.version}
                      onChange={(e) => setScriptForm({...scriptForm, version: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                      placeholder="예: 1.0.0"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button 
                      type="submit"
                      className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold rounded text-white transition-colors"
                    >
                      스크립트 추가
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowScriptForm(false)}
                      className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded text-slate-300 transition-colors"
                    >
                      취소
                    </button>
                  </div>
                </form>
              </div>
            )}
            
            {/* Script List and Actions */}
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold text-white">스크립트 목록 ({assets.length}건)</h3>
                <button 
                  onClick={() => setShowScriptForm(true)}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded text-slate-300 transition-colors"
                >
                  + 스크립트 추가
                </button>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="text-[10px] text-neutral-textSecondary uppercase bg-gray-50 border-b">
                    <tr>
                      <th className="px-3 py-2">유형</th>
                      <th className="px-3 py-2">파일명</th>
                      <th className="px-3 py-2">버전</th>
                      <th className="px-3 py-2">생성일</th>
                      <th className="px-3 py-2">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((asset) => {
                      // Find corresponding script data if available
                      // For now, we'll display basic asset info with script actions
                      return (
                        <tr key={asset.id} className="bg-white border-b hover:bg-gray-50">
                          <td className="px-3 py-2"><Badge level="neutral">{asset.type}</Badge></td>
                          <td className="px-3 py-2 font-mono text-[10px]">{asset.name}</td>
                          <td className="px-3 py-2">v1.0.0</td>
                          <td className="px-3 py-2">{new Date(asset.createdAt).toLocaleDateString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <button 
                                onClick={() => {
                                  setEditingScript(asset.id);
                                  setEditScriptForm({ assetType: asset.type, fileName: asset.name, version: '1.0.0' });
                                }}
                                className="text-[10px] py-0.5 px-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded"
                              >
                                수정
                              </button>
                              <button 
                                onClick={() => handleDeleteScript(asset.id)}
                                className="text-[10px] py-0.5 px-1 bg-red-500 hover:bg-red-600 text-xs font-semibold rounded"
                              >
                                삭제
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    
                    {assets.length === 0 && (
                      <tr>
                        <td colSpan="5" className="px-3 py-4 text-center text-slate-400">
                          스크립트가 없습니다. 위의 버튼을 클릭하여 스크립트를 추가해주세요.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              
              {/* Script Editing Form */}
              {editingScript && editScriptForm && (
                <div className="bg-slate-950/40 p-4 rounded-lg border border-slate-800/50 mt-4">
                  <h3 className="text-sm font-semibold text-white mb-3">스크립트 수정</h3>
                  <form onSubmit={handleUpdateScript} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium block text-slate-300">자산 유형</label>
                      <select
                        value={editScriptForm.assetType}
                        onChange={(e) => setEditScriptForm({...editScriptForm, assetType: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                        required
                      >
                        <option value="">선택하세요</option>
                        <option value="SERVER">서버</option>
                        <option value="NETWORK">네트워크</option>
                        <option value="DATABASE">데이터베이스</option>
                        <option value="WEB">웹 애플리케이션</option>
                        <option value="CLOUD">클라우드</option>
                        <option value="ENDPOINT">엔드포인트</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium block text-slate-300">스크립트 파일명</label>
                      <input
                        type="text"
                        value={editScriptForm.fileName}
                        onChange={(e) => setEditScriptForm({...editScriptForm, fileName: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium block text-slate-300">버전</label>
                      <input
                        type="text"
                        value={editScriptForm.version}
                        onChange={(e) => setEditScriptForm({...editScriptForm, version: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-indigo-500 text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button 
                        type="submit"
                        className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold rounded text-white transition-colors"
                      >
                        변경 저장
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setEditingScript(null);
                          setEditScriptForm(null);
                        }}
                        className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded text-slate-300 transition-colors"
                      >
                        취소
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}