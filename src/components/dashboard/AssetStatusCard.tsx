'use client';

import { useState, useEffect } from 'react';
import { Server } from 'lucide-react';
import { SCRIPTS, SEV, scoreColor } from '@/data/mock-data';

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

interface AssetStatusCardProps {
  onStartDiagnosis: (assetId: string) => void;
}

export default function AssetStatusCard({ onStartDiagnosis }: AssetStatusCardProps) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (err) {
      console.error('Failed to fetch assets:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        borderRadius: 'var(--border-radius-lg)',
        border: '0.5px solid var(--color-border-tertiary)',
        background: 'var(--color-background-secondary)',
        padding: '16px'
      }}>
        <h3 style={{
          fontSize: 'lg',
          fontWeight: 'semibold',
          color: 'var(--color-text-primary)',
          marginBottom: '16px'
        }}>자산 진단 현황</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[1, 2].map((i) => (
            <div key={i} style={{
              height: '16px',
              borderRadius: 'var(--border-radius-md)',
              background: 'var(--color-border-tertiary)',
              animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
            }} />
          ))}
        </div>
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div style={{
        borderRadius: 'var(--border-radius-lg)',
        border: '0.5px solid var(--color-border-tertiary)',
        background: 'var(--color-background-secondary)',
        padding: '16px'
      }}>
        <h3 style={{
          fontSize: 'lg',
          fontWeight: 'semibold',
          color: 'var(--color-text-primary)',
          marginBottom: '16px'
        }}>자산 진단 현황</h3>
        <p style={{
          textAlign: 'center',
          color: 'var(--color-text-tertiary)',
          paddingTop: '32px',
          paddingBottom: '32px'
        }}>등록된 자산이 없습니다</p>
      </div>
    );
  }

  return (
    <div style={{
      borderRadius: 'var(--border-radius-lg)',
      border: '0.5px solid var(--color-border-tertiary)',
      background: 'var(--color-background-secondary)',
      padding: '16px'
    }}>
      <h3 style={{
        fontSize: 'lg',
        fontWeight: 'semibold',
        color: 'var(--color-text-primary)',
        marginBottom: '16px'
      }}>자산 진단 현황</h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {assets.map((a) => {
          const script = SCRIPTS[a.type as keyof typeof SCRIPTS];
          return (
            <div key={a.id} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 'var(--border-radius-lg)',
              border: '0.5px solid var(--color-border-tertiary)',
              background: 'var(--color-background-primary)',
              padding: '14px 16px',
              transition: 'border-color 0.2s'
            }} onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border-info)';
            }} onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border-tertiary)';
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  backgroundColor: a.type === 'linux' ? 'var(--color-background-info)' :
                                 a.type === 'windows' ? 'var(--color-background-info)' :
                                                        'var(--color-background-info)'
                }}>
                  <Server size={16} style={{ 
                    color: a.type === 'linux' ? 'var(--color-text-info)' :
                                 a.type === 'windows' ? 'var(--color-text-info)' :
                                                        'var(--color-text-info)' 
                  }} />
                </div>
                <div>
                  <p style={{ fontWeight: 500, fontSize: '13px', marginBottom: '4px' }}>{a.name}</p>
                  <p style={{ fontSize: '10px', color: 'var(--color-text-secondary)', margin: 0 }}>
                    {a.os} · {a.ip}
                    {a.status === 'done' && a.lastScan && (
                      <span style={{ marginLeft: '8px', fontSize: '10px', color: 'var(--color-text-tertiary)' }}>
                        · 최근: {a.lastScan}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {a.status === 'done' && a.score > 0 ? (
                  <>
                    <span style={{ 
                      fontSize: 'lg', 
          fontWeight: 'bold',
          color: scoreColor(a.score)
                    }}>
                      {a.score}점
                    </span>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {a.critical > 0 && (
                        <span style={{ 
          fontSize: '10px',
          padding: '1px 5px',
          borderRadius: '3px',
          background: '#FCEBEB',
          color: '#A32D2D',
          fontWeight: 500
        }}>
                          C:{a.critical}
                        </span>
                      )}
                      {a.high > 0 && (
                        <span style={{ 
          fontSize: '10px',
          padding: '1px 5px',
          borderRadius: '3px',
          background: '#FAEEDA',
          color: '#854F0B',
          fontWeight: 500
        }}>
                          H:{a.high}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => onStartDiagnosis(a.id)}
                      style={{
          fontSize: '11px',
          padding: '3px 9px',
          border: '0.5px solid var(--color-border-tertiary)',
          borderRadius: 'var(--border-radius-md)',
          background: 'transparent',
          color: 'var(--color-text-secondary)',
          cursor: 'pointer'
        }}
                    >
                      재진단
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onStartDiagnosis(a.id)}
                    style={{
          fontSize: '11px',
          padding: '3px 9px',
          border: '0.5px solid var(--color-border-info)',
          borderRadius: 'var(--border-radius-md)',
          background: 'var(--color-background-info)',
          color: 'var(--color-text-info)',
          cursor: 'pointer',
          fontWeight: 500
        }}
                    >
                      진단 시작
                    </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
