// ============================================================
// AssetCard 컴포넌트 (secuaudit_ux_20260518.jsx 참조)
// 자산 카드 + 자산 유형별 스크립트 인라인 안내
// ============================================================

'use client';

import { useState } from 'react';
import { Server, Download, CheckCircle, Copy } from 'lucide-react';

export interface Asset {
  id: number;
  name: string;
  type: 'linux' | 'windows' | 'network';
  os: string;
  ip: string;
  lastScan: string | null;
  score: number | null;
  status: 'done' | 'pending';
  critical?: number;
  high?: number;
}

const SCRIPTS = {
  linux: { file: 'certlab_linux_audit_v2.3.sh', scp: (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`, cmd: "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh", items: 647, output: 'certlab_audit_result.json' },
  windows: { file: 'certlab_windows_audit_v2.1.ps1', scp: (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`, cmd: "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1", items: 421, output: 'certlab_audit_result.json' },
  network: { file: 'certlab_network_audit_v1.5.sh', scp: (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`, cmd: "cd /tmp && bash certlab_network_audit_v1.5.sh", items: 203, output: 'certlab_audit_result.json' },
};

export default function AssetCard({ asset, onStart }: { asset: Asset; onStart: (asset: Asset) => void }) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const [copied, setCopied] = useState('');
  
  const script = SCRIPTS[asset.type];
  const typeStyle = { 
    linux: { bg: '#E1F5EE', color: '#0F6E56', label: 'Linux' }, 
    windows: { bg: '#E6F1FB', color: '#185FA5', label: 'Windows' }, 
    network: { bg: '#FAEEDA', color: '#854F0B', label: 'Network' } 
  }[asset.type];

  const handleCopy = (id: string) => { setCopied(id); setTimeout(() => setCopied(''), 1500); };
  const scoreColor = (score?: number): string => { if (!score) return '#888'; if (score < 60) return '#E24B4A'; if (score < 75) return '#EF9F27'; return '#639922'; };

  const SevBadges = ({ a }: { a: Asset }) => (
    <div style={{ display: 'flex', gap: '4px' }}>
      {a.critical > 0 && <span style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '3px', background: '#FCEBEB', color: '#A32D2D', fontWeight: 500 }}>C:{a.critical}</span>}
      {a.high > 0 && <span style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '3px', background: '#FAEEDA', color: '#854F0B', fontWeight: 500 }}>H:{a.high}</span>}
    </div>
  );

  const DarkCode = ({ color, cmd, id }: { color: string; cmd: string; id: string }) => (
    <div style={{ position: 'relative', fontFamily: '"Menlo", "Monaco", monospace', padding: '6px 28px 6px 8px', background: '#111827', color, borderRadius: '6px', fontSize: '11px' }}>
      {cmd}
      <button onClick={() => handleCopy(id)} style={{ position: 'absolute', right: '6px', top: '6px', border: 'none', background: 'none', cursor: 'pointer', color: copied === id ? '#34d399' : color, padding: 0 }}>
        {copied === id ? <CheckCircle size={12} /> : <Copy size={12} />}
      </button>
    </div>
  );

  return (
    <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: typeStyle.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Server size={16} style={{ color: typeStyle.color }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontWeight: 500, fontSize: '13px' }}>{asset.name}</span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '10px', background: typeStyle.bg, color: typeStyle.color, fontWeight: 500 }}>{typeStyle.label}</span>
          </div>
          <div style={{ fontSize: '10px', color: '#6B7280' }}>{asset.os} · {asset.ip}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {asset.status === 'done' && <div style={{ fontWeight: 500, color: scoreColor(asset.score), fontSize: '14px' }}>{asset.score}점</div>}
          <button onClick={() => setScriptOpen(!scriptOpen)} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', padding: '3px 8px', border: `1px solid ${scriptOpen ? '#378ADD' : '#E5E7EB'}`, borderRadius: '6px', background: scriptOpen ? '#EFF6FF' : 'transparent', color: scriptOpen ? '#1E40AF' : '#6B7280', cursor: 'pointer' }}>
            <Download size={11} /> 스크립트
          </button>
          <button onClick={() => onStart(asset)} style={{ fontSize: '11px', padding: '3px 9px', border: `1px solid ${asset.status === 'pending' ? '#378ADD' : '#E5E7EB'}`, borderRadius: '6px', background: asset.status === 'pending' ? '#EFF6FF' : 'transparent', color: asset.status === 'pending' ? '#1E40AF' : '#6B7280', cursor: 'pointer', fontWeight: asset.status === 'pending' ? 500 : 400 }}>
            {asset.status === 'pending' ? '진단 시작' : '재진단'}
          </button>
        </div>
      </div>

      {scriptOpen && (
        <div style={{ marginTop: '12px', padding: '12px', background: '#F9FAFB', borderRadius: '6px', fontSize: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 8px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: '4px', fontFamily: '"Menlo", "Monaco", monospace', fontSize: '11px' }}>
            <span style={{ flex: 1 }}>{script.file}</span>
            <Download size={12} style={{ color: '#378ADD', cursor: 'pointer' }} />
          </div>
          <StepRow n="1" title="스크립트 다운로드">
            <DarkCode color="#34d399" cmd={script.file} id="file" />
          </StepRow>
          <StepRow n="2" title="서버에 전송">
            <DarkCode color="#34d399" cmd={script.scp(asset.ip)} id="scp" />
          </StepRow>
          <StepRow n="3" title="스크립트 실행 (관리자 권한)">
            <DarkCode color="#60a5fa" cmd={script.cmd} id="run" />
          </StepRow>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6B7280', fontSize: '10px' }}>
            <CheckCircle size={11} style={{ color: '#3B6D11', flexShrink: 0 }} />
            {script.items}개 항목 점검 후 <code style={{ fontFamily: '"Menlo", "Monaco", monospace', background: '#F3F4F6', padding: '1px 4px', borderRadius: '3px' }}>{script.output}</code> 생성
          </div>
        </div>
      )}

      {asset.status === 'done' && !scriptOpen && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #E5E7EB' }}>
          <SevBadges a={asset} />
          <span style={{ fontSize: '10px', color: '#9CA3AF', marginLeft: 'auto' }}>최근 진단：{asset.lastScan}</span>
        </div>
      )}
    </div>
  );
}

function StepRow({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
      <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#EFF6FF', color: '#1E40AF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 500, flexShrink: 0, marginTop: '1px' }}>{n}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '10px', color: '#6B7280', marginBottom: '4px' }}>{title}</div>
        {children}
      </div>
    </div>
  );
}
