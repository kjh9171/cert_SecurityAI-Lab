import React from 'react';
import Link from 'next/link';

interface ScanRecord {
  id: string;
  timestamp: string;
  assetName: string;
  assetType: string;
  status: 'completed' | 'failed' | 'running';
  score: number;
  issues: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

interface ScheduledScan {
  id: string;
  name: string;
  assetGroup: string[];
  scanType: string; // network, web, database, etc.
  scheduledTime: string; // ISO string or cron expression
  nextRun: string; // formatted next run time
}

export function ScanTimeline({ 
  recentScans, 
  scheduledScans 
}: { 
  recentScans: ScanRecord[]; 
  scheduledScans: ScheduledScan[]; 
}) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-400';
      case 'failed': return 'text-red-400';
      case 'running': return 'text-brand-accent';
      default: return 'text-slate-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return '완료';
      case 'failed': return '실패';
      case 'running': return '진행중';
      default: return '알 수 없음';
    }
  };

  if ((!recentScans || recentScans.length === 0) && 
      (!scheduledScans || scheduledScans.length === 0)) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">스캔 활동</h3>
        <p className="text-slate-400">스캔 기록이 없습니다. 첫 스캔을 시작해보세요.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
        <span>스캔 활동</span>
        <div className="flex gap-2">
          <Link href="/scan/new" className="text-xs text-brand-accent hover:text-brand-accent/80">
            + 새 스캔
          </Link>
          <Link href="/schedule" className="text-xs text-brand-accent hover:text-brand-accent/80">
            일정 관리
          </Link>
        </div>
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 최근 스캔 타임라인 */}
        <div>
          <h4 className="font-semibold text-white mb-2">최근 스캔</h4>
          {recentScans && recentScans.length > 0 ? (
            <div className="space-y-3">
              {recentScans.map((scan, index) => (
                <div key={scan.id} className="bg-slate-950/50 border border-slate-800 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono">{scan.timestamp.substring(0, 10)}</span>
                      <span className={getStatusColor(scan.status)}>{getStatusLabel(scan.status)}</span>
                    </div>
                    <Link 
                      href={`/reports/${scan.id}`} 
                      className="text-xs text-slate-400 hover:text-white ml-2"
                    >
                      보기
                    </Link>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{scan.assetName}</span>
                    <span className="text-xs text-slate-400 ml-2">({scan.assetType})</span>
                  </div>
                  <div className="flex gap-4 text-xs mt-1">
                    <span>점수: <span className="font-bold">{scan.score}</span></span>
                    <span className="flex-1"></span>
                    <span>위험: <span className="text-red-400 font-bold">{scan.issues.critical}</span></span>
                    <span>높음: <span className="text-orange-400 font-bold">{scan.issues.high}</span></span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-4">최근 스캔 기록이 없습니다.</p>
          )}
        </div>
        
        {/* 예정된 스캔 */}
        <div>
          <h4 className="font-semibold text-white mb-2">예정된 스캔</h4>
          {scheduledScans && scheduledScans.length > 0 ? (
            <div className="space-y-3">
              {scheduledScans.map((scan, index) => (
                <div key={scan.id} className="bg-slate-950/50 border border-slate-800 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium text-white">{scan.name}</h4>
                    <button 
                      onClick={() => {/* TODO: 일정 수정 */}}
                      className="text-xs text-brand-accent hover:text-brand-accent/80"
                    >
                      수정
                    </button>
                  </div>
                  <div className="text-sm text-slate-400 mb-1">
                    대상: {scan.assetGroup.join(', ')}
                  </div>
                  <div className="text-sm text-slate-400 mb-1">
                    유형: {scan.scanType} • 다음 실행: {scan.nextRun}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-4">예정된 스캔이 없습니다.</p>
          )}
        </div>
      </div>
    </div>
  );
}