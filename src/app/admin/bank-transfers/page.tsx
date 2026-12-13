'use client'; // 브라우저 화면
// 관리자 입금 확인: 통장 입금액을 입력해야 승인할 수 있다

import { useCallback, useEffect, useState } from 'react'; // 상태 관리
import toast from 'react-hot-toast'; // 알림
import { Button } from '@/components/ui/Button'; // 공용 버튼

interface Row { id: string; amount: number | null; paymentId: string | null; createdAt: string; user: { name: string | null; email: string | null; company: string | null } } // 대기 건

export default function AdminBankTransfersPage() { // 화면 본체
  const [rows, setRows] = useState<Row[] | null>(null); // 목록(null은 로딩)
  const [received, setReceived] = useState<Record<string, string>>({}); // 건별 확인 금액

  const load = useCallback(async () => { // 목록 조회
    const res = await fetch('/api/bank-transfer/admin/pending', { credentials: 'include' }); // 관리자 API
    if (!res.ok) { setRows([]); return void toast.error('목록을 불러오지 못했습니다.'); } // 권한·오류
    setRows((await res.json()).requests); // 반영
  }, []); // 고정
  useEffect(() => { load(); }, [load]); // 최초 1회

  const act = async (id: string, action: 'approve' | 'reject') => { // 승인·반려
    const res = await fetch(`/api/bank-transfer/admin/${id}/${action}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receivedAmount: Number(received[id]) }) }); // 처리 요청
    const body = await res.json().catch(() => ({})); // 응답
    if (res.ok) toast.success(action === 'approve' ? '승인했습니다.' : '반려했습니다.'); else toast.error(body.message || '처리에 실패했습니다.'); // 결과
    await load(); // 갱신
  }; // 처리 끝

  return ( // 화면 구성
    <div className="mx-auto max-w-3xl space-y-3 p-4 text-[14px] text-[#0f172a]">{/* 본문 */}
      <h1 className="text-2xl font-semibold">계좌이체 입금 확인</h1>{/* 제목 */}
      {rows === null ? <p>불러오는 중…</p> : rows.length === 0 ? <p className="text-[#475569]">대기 중인 신청이 없습니다.</p> : rows.map((r) => ( // 상태별 표시
        <div key={r.id} className="rounded-lg border border-[#e2e8f0] bg-white p-3">{/* 1건 */}
          <p className="font-medium">{r.paymentId?.split(':')[2]} (신청번호 {r.paymentId?.split(':')[1]}) · ₩{(r.amount ?? 0).toLocaleString('ko-KR')}</p>{/* 통장 대조 정보 */}
          <p className="text-[12px] text-[#475569]">{r.user.company ?? '-'} · {r.user.name ?? '-'} · {r.user.email} · {new Date(r.createdAt).toLocaleString('ko-KR')}</p>{/* 신청자 */}
          <div className="mt-2 flex flex-wrap gap-2">{/* 처리 줄 */}
            <input className="h-10 w-40 rounded-md border border-[#cbd5e1] px-2" type="number" min={1} aria-label="확인한 입금액" placeholder="확인한 입금액" value={received[r.id] ?? ''} onChange={(e) => setReceived((p) => ({ ...p, [r.id]: e.target.value }))} />{/* 실제 입금액 */}
            <Button size="sm" disabled={!received[r.id]} onClick={() => act(r.id, 'approve')}>승인하기</Button>{/* 금액 입력 후 활성 */}
            <Button size="sm" variant="outline" onClick={() => act(r.id, 'reject')}>반려</Button>{/* 미입금 */}
          </div>
        </div>
      ))}
    </div>
  ); // 화면 끝
} // 컴포넌트 끝
