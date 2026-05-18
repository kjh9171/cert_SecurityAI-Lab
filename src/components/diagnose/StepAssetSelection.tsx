'use client';

import { Server, ChevronRight, Loader2 } from 'lucide-react';
import { scoreColor } from '@/data/mock-data';

interface Asset {
  id: string;
  name: string;
  type: string;
  os: string;
  ip: string;
  lastScan: string;
  score: number;
  status: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

interface StepAssetSelectionProps {
  assets: Asset[];
  loading: boolean;
  onSelect: (assetId: string) => void;
}

export default function StepAssetSelection({ assets, loading, onSelect }: StepAssetSelectionProps) {
  if (loading) {
    return (
      <div style={{
        background: 'var(--color-background-primary, #0f172a)',
        border: '0.5px solid var(--color-border-tertiary, #1e293b)',
        borderRadius: 'var(--border-radius-lg, 12px)',
        padding: '40px 20px', textAlign: 'center',
      }}>
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary, #94a3b8)' }}>자산 목록을 불러오는 중...</p>
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div style={{
        background: 'var(--color-background-primary, #0f172a)',
        border: '0.5px solid var(--color-border-tertiary, #1e293b)',
        borderRadius: 'var(--border-radius-lg, 12px)',
        padding: '40px 20px', textAlign: 'center',
      }}>
        <Server size={40} style={{ color: 'var(--color-text-tertiary, #475569)', margin: '0 auto 16px', display: 'block' }} />
        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary, #94a3b8)', marginBottom: '8px' }}>등록된 자산이 없습니다.</p>
        <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary, #64748b)' }}>서버 진단을 먼저 실행하면 자산이 자동으로 등록됩니다.</p>
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--color-background-primary, #0f172a)',
      border: '0.5px solid var(--color-border-tertiary, #1e293b)',
      borderRadius: 'var(--border-radius-lg, 12px)',
      padding: '18px',
    }}>
      <div style={{ fontWeight: 500, marginBottom: '4px', color: '#fff', fontSize: '13px' }}>진단 대상 자산 선택</div>
      <p style={{ fontSize: '11px', color: 'var(--color-text-secondary, #94a3b8)', marginBottom: '14px' }}>
        진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
      </p>
      {assets.map((a) => (
        <button
          key={a.id}
          onClick={() => onSelect(a.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '10px 12px',
            border: '0.5px solid var(--color-border-tertiary, #334155)',
            borderRadius: '6px', background: 'transparent',
            cursor: 'pointer', width: '100%', marginBottom: '6px',
            textAlign: 'left', transition: 'border-color 0.2s',
          }}
        >
          <Server size={14} style={{ color: 'var(--color-text-secondary, #94a3b8)', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 500, fontSize: '12px', color: '#fff' }}>{a.name}</div>
            <div style={{ fontSize: '10px', color: 'var(--color-text-secondary, #94a3b8)' }}>{a.os} · {a.ip}</div>
          </div>
          {a.status === 'done' && a.score > 0 ? (
            <>
              <div style={{ fontWeight: 500, fontSize: '13px', minWidth: '34px', textAlign: 'right', color: scoreColor(a.score) }}>
                {a.score}
              </div>
              <span style={{ fontSize: '10px', color: 'var(--color-text-tertiary, #64748b)' }}>최근: {a.lastScan}</span>
            </>
          ) : (
            <span style={{
              fontSize: '10px', padding: '1px 6px',
              background: 'var(--color-background-warning, rgba(234,179,8,0.1))',
              color: 'var(--color-text-warning, #eab308)', borderRadius: '3px',
            }}>
              미진단
            </span>
          )}
          <ChevronRight size={13} style={{ color: 'var(--color-text-tertiary, #64748b)' }} />
        </button>
      ))}
    </div>
  );
}
