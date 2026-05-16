'use client';

import { FileCode, Info, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export default function WebLogGuide() {
  const [copied, setCopied] = useState(false);

  const logFormat = `log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                  '$status $body_bytes_sent "$http_referer" '
                  '"$http_user_agent" "$http_x_forwarded_for"';`;

  const handleCopy = () => {
    navigator.clipboard.writeText(logFormat);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
      <div className="flex items-center gap-2 text-cyan-400 font-semibold">
        <FileCode className="h-5 w-5" />
        <h3>웹 로그 분석 가이드 (Zero Trust)</h3>
      </div>
      
      <p className="text-sm text-slate-400 leading-relaxed">
        웹 서버(Nginx, Apache)의 액세스 로그를 업로드하여 실시간 공격 징후를 분석합니다. 
        최적의 분석을 위해 아래 표준 로그 형식을 권장합니다.
      </p>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Nginx Configuration Example</span>
          <button 
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-cyan-500 hover:text-cyan-400 transition-colors"
          >
            {copied ? <><Check className="h-3 w-3" /> 복사됨</> : <><Copy className="h-3 w-3" /> 코드 복사</>}
          </button>
        </div>
        <pre className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-xs text-slate-300 font-mono overflow-x-auto">
          {logFormat}
        </pre>
      </div>

      <div className="bg-cyan-950/20 border border-cyan-800/30 rounded-lg p-4 flex gap-3">
        <Info className="h-5 w-5 text-cyan-400 shrink-0" />
        <div className="text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-300">분석 가능 항목:</p>
          <ul className="list-disc list-inside space-y-0.5">
            <li>SQL Injection (Union Select, OR 1=1 등)</li>
            <li>Cross-Site Scripting (XSS) 페이로드</li>
            <li>Path Traversal (../../ 시도)</li>
            <li>비정상적인 User-Agent 및 봇 탐지</li>
            <li>무차별 대입 공격 (Brute Force) 징후</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
