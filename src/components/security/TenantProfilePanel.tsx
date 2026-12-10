'use client';

import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { BadgeCheck, Building2, KeyRound, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { useSecurityStore } from '@/store/useSecurityStore';
import { maskApiKey } from '@/lib/security-utils';
import {
  ConfirmDialog,
  CopyButton,
  Panel,
  SecondaryButton,
  SectionHeader,
} from './ui';

export function TenantProfilePanel() {
  const { data: session } = useSession();
  const { state, actions, syncStatus } = useSecurityStore();
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const user = session?.user;
  const activeKey = state.apiKeys[0];

  return (
    <>
      <Panel>
        <SectionHeader
          eyebrow="TENANT & PROFILE"
          title="테넌트 정보와 vCISO 프로필"
          description="고객사(테넌트) 경계, 담당자, API 키를 관리합니다. 모든 데이터 접근은 테넌트 ID로 격리됩니다."
        />
        <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-3">
          <div className="rounded-lg border border-[#e2e8f0] p-4">
            <div className="flex items-center gap-2 text-[#059669]">
              <Building2 className="h-4 w-4" />
              <h3 className="text-[13px] font-semibold text-[#0f172a]">테넌트(기업) 정보</h3>
            </div>
            <dl className="mt-3 space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#64748b]">기업명</dt>
                <dd className="truncate font-medium text-[#0f172a]">{state.tenant.organizationName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#64748b]">요금제</dt>
                <dd>
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                    {state.tenant.plan} PLAN
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[#64748b]">워크스페이스 테넌트 ID</dt>
                <dd className="mt-0.5 break-all font-mono text-[10px] text-[#334155]">{state.tenant.tenantId}</dd>
              </div>
              <div>
                <dt className="text-[#64748b]">고객사 조직 ID</dt>
                <dd className="mt-0.5 break-all font-mono text-[10px] text-[#334155]">{state.tenant.organizationId}</dd>
              </div>
              <div>
                <dt className="text-[#64748b]">데이터 저장소</dt>
                <dd className="mt-0.5 text-[#334155]">localStorage + 서버 워크스페이스 동기화</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#64748b]">서버 동기화</dt>
                <dd>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                      syncStatus === 'synced'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : syncStatus === 'error'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {syncStatus}
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-[#e2e8f0] p-4">
            <div className="flex items-center gap-2 text-[#059669]">
              <UserRound className="h-4 w-4" />
              <h3 className="text-[13px] font-semibold text-[#0f172a]">vCISO 담당자</h3>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-[15px] font-semibold text-emerald-700">
                {(user?.name || 'U').charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#0f172a]">{user?.name || '-'}</p>
                <p className="truncate text-[11px] text-[#64748b]">{user?.email || '-'}</p>
              </div>
            </div>
            <dl className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <dt className="text-[#64748b]">역할</dt>
                <dd className="font-mono text-[10px] text-[#334155]">{user?.role || 'USER'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748b]">회사</dt>
                <dd className="max-w-[60%] truncate text-[#334155]">{user?.company || state.tenant.organizationName}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748b]">인증 상태</dt>
                <dd className="inline-flex items-center gap-1 text-emerald-700">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {user?.emailVerified ? '이메일 인증' : '세션 인증'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-[#e2e8f0] p-4">
            <div className="flex items-center gap-2 text-[#059669]">
              <KeyRound className="h-4 w-4" />
              <h3 className="text-[13px] font-semibold text-[#0f172a]">API 키</h3>
            </div>
            <p className="mt-2 break-keep text-[11px] leading-5 text-[#64748b]">
              외부 스캐너·CI 파이프라인에서 진단 결과를 전송할 때 사용합니다. 키는 마스킹되어 표시됩니다.
            </p>
            <div className="mt-3 rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2">
              <p className="break-all font-mono text-[11px] text-[#334155]">
                {activeKey ? maskApiKey(activeKey.value) : '키가 없습니다'}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {activeKey && <CopyButton value={activeKey.value} label="전체 키 복사" />}
              <SecondaryButton onClick={() => setRegenerateOpen(true)}>
                <RefreshCw className="h-3.5 w-3.5" />
                재발급
              </SecondaryButton>
            </div>
            <p className="mt-3 flex items-center gap-1 text-[10px] text-[#94a3b8]">
              <ShieldCheck className="h-3 w-3" />
              키는 이 브라우저의 테넌트 저장소에만 보관됩니다.
            </p>
          </div>
        </div>
      </Panel>

      <ConfirmDialog
        open={regenerateOpen}
        title="API 키를 재발급할까요?"
        description="기존 키는 즉시 무효화됩니다. 외부 스캐너에서 사용 중이라면 새 키로 교체해야 합니다."
        confirmLabel="재발급"
        tone="primary"
        onConfirm={() => {
          actions.regenerateApiKey();
          toast.success('API 키를 재발급했습니다.');
        }}
        onClose={() => setRegenerateOpen(false)}
      />
    </>
  );
}
