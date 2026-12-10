'use client';

import Link from '@/lib/router-link';
import { ArrowRight, ExternalLink, ShieldAlert } from 'lucide-react';
import type { Severity } from '@/types/security';
import { Panel, SectionHeader, SeverityPill } from './ui';

interface Advisory {
  cve: string;
  title: string;
  severity: Severity;
  affected: string;
  action: string;
}

const ADVISORIES: Advisory[] = [
  {
    cve: 'CVE-2024-6387',
    title: 'OpenSSH regreSSHion 원격 코드 실행',
    severity: 'CRITICAL',
    affected: 'OpenSSH 8.5p1 ~ 9.7p1 일부 버전',
    action: 'OpenSSH 최신 보안 패치 적용 · 접근 IP 제한 · LoginGraceTime 임시 축소',
  },
  {
    cve: 'CVE-2024-3094',
    title: 'XZ Utils 공급망 백도어',
    severity: 'CRITICAL',
    affected: 'xz/liblzma 5.6.0, 5.6.1',
    action: '영향 버전 제거 · 서버 이미지 재빌드 · 공급망 무결성 점검',
  },
  {
    cve: 'CVE-2023-44487',
    title: 'HTTP/2 Rapid Reset 서비스 거부',
    severity: 'HIGH',
    affected: 'HTTP/2를 지원하는 웹 서버·프록시',
    action: '서버/프록시 패치 · 동시 스트림 제한 · 레이트리밋 적용',
  },
  {
    cve: 'CVE-2021-44228',
    title: 'Log4Shell 원격 코드 실행',
    severity: 'CRITICAL',
    affected: 'Log4j 2.0-beta9 ~ 2.14.1',
    action: 'Log4j 2.17.1 이상으로 업그레이드 · JNDI lookup 비활성화',
  },
];

export function SecurityAdvisoriesPanel() {
  return (
    <Panel className="mb-8">
      <SectionHeader
        eyebrow="SECURITY ADVISORY"
        title="긴급 CVE · KISA 보안 권고"
        description="고객사 인프라에서 상시 확인해야 하는 주요 취약점입니다. 최신 공지는 KISA 보호나라와 NVD에서 확인하세요."
        actions={
          <a
            href="https://nvd.nist.gov/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-[#e2e8f0] px-2.5 py-1.5 text-[10px] font-medium text-[#475569] hover:border-emerald-300 hover:text-emerald-700"
          >
            NVD 열기 <ExternalLink className="h-3 w-3" />
          </a>
        }
      />
      <div className="grid grid-cols-1 gap-2 p-4 md:grid-cols-2">
        {ADVISORIES.map((advisory) => (
          <article key={advisory.cve} className="rounded-lg border border-[#e2e8f0] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded bg-red-50 text-red-600">
                <ShieldAlert className="h-3.5 w-3.5" />
              </span>
              <span className="font-mono text-[10px] font-semibold text-[#0f172a]">{advisory.cve}</span>
              <SeverityPill severity={advisory.severity} />
            </div>
            <h3 className="mt-2 text-[12px] font-semibold text-[#0f172a]">{advisory.title}</h3>
            <p className="mt-1 text-[10px] leading-4 text-[#64748b]">영향: {advisory.affected}</p>
            <p className="mt-1 break-keep text-[10px] leading-4 text-[#475569]">조치: {advisory.action}</p>
          </article>
        ))}
      </div>
      <div className="border-t border-[#eef2f6] px-4 py-3">
        <Link href="/scan" className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline">
          우리 자산 취약점 점검하기 <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </Panel>
  );
}
