'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useSecurityStore } from '@/store/useSecurityStore';
import { fetchServerChecklist, saveServerChecklistItem } from '@/lib/security-server';
import type { ChecklistPatch, IsmsChecklistItem } from '@/types/security';

/**
 * 체크리스트(GapAnalysis/ISMSControl)를 서버 1차 소스로 읽는 훅.
 * 서버 조회가 실패하면(미로그인/게스트) 스토어 체크리스트로 폴백한다.
 * 서버 모드 수정은 POST /api/gap으로 저장하고 낙관적 갱신한다.
 * (자산 연결·위험 점수는 서버 Gap 모델에 해당 필드가 없어 서버 모드에서 제외된다.)
 */
export function useServerChecklist() {
  const store = useSecurityStore();
  const { state, actions } = store;
  const [serverItems, setServerItems] = useState<IsmsChecklistItem[] | null>(null);
  const itemsRef = useRef<IsmsChecklistItem[] | null>(null);
  const tenantId = state.tenant.tenantId;
  const organizationId = state.tenant.organizationId;

  useEffect(() => {
    if (tenantId === 'tenant_guest') return;
    let cancelled = false;
    fetchServerChecklist({ tenantId, organizationId })
      .then((rows) => {
        if (cancelled) return;
        itemsRef.current = rows;
        setServerItems(rows);
      })
      .catch(() => {
        if (!cancelled) setServerItems(null);
      });
    return () => {
      cancelled = true;
    };
  }, [tenantId, organizationId]);

  const serverMode = serverItems !== null;
  const items = serverItems ?? state.checklist;

  const reload = () => {
    fetchServerChecklist({ tenantId, organizationId })
      .then((rows) => {
        itemsRef.current = rows;
        setServerItems(rows);
      })
      .catch(() => setServerItems(null));
  };

  const updateChecklist = (id: string, patch: ChecklistPatch) => {
    if (!serverMode) {
      actions.updateChecklist(id, patch);
      return;
    }
    const current = itemsRef.current?.find((item) => item.id === id);
    if (!current) return;
    const next = { ...current, ...patch };
    itemsRef.current = (itemsRef.current ?? []).map((item) => (item.id === id ? next : item));
    setServerItems(itemsRef.current);
    saveServerChecklistItem(next).catch(() => {
      toast.error('서버 저장에 실패했습니다. 다시 불러옵니다.');
      reload();
    });
  };

  return { ...store, items, serverMode, updateChecklist };
}
