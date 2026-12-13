'use client'; // 브라우저 화면
// 계좌이체 결제: 신청 → 입금 안내 → 확인 상태 조회

import { useCallback, useEffect, useState } from 'react'; // 상태 관리
import toast from 'react-hot-toast'; // 알림
import { Button } from '@/components/ui/Button'; // 공용 버튼

interface Info { configured: boolean; bank: string; account: string; holder: string; priceKrw: number; days: number; methods: string[] } // 결제 설정
interface Row { id: string; paymentStatus: string; amount: number | null; paymentId: string | null; createdAt: string; expiresAt: string | null } // 신청 내역

const STATUS: Record<string, string> = { pending: '입금 확인 대기', completed: '활성화됨', rejected: '반려', cancelled: '취소됨', refunded: '환불됨' }; // 상태 표기
const refOf = (id: string | null) => id?.split(':')[1] ?? ''; // BANK:번호:입금자 에서 신청번호 추출

export default function BillingPage() { // 화면 본체
  const [info, setInfo] = useState<Info | null>(null); // 계좌 정보
  const [requests, setRequests] = useState<Row[]>([]); // 내역
  const [name, setName] = useState(''); // 입금자명
  const [busy, setBusy] = useState(false); // 중복 제출 방지

  const load = useCallback(async () => { // 정보 조회
    const [a, b] = await Promise.all(['info', 'requests'].map((p) => fetch(`/api/bank-transfer/${p}`, { credentials: 'include' }))); // 동시 요청
    if (!a.ok || !b.ok) return void toast.error('결제 정보를 불러오지 못했습니다.'); // 실패 안내
    setInfo(await a.json()); // 설정 반영
    setRequests((await b.json()).requests); // 내역 반영
  }, []); // 고정
  useEffect(() => { load(); }, [load]); // 최초 1회

  const send = async (url: string, init: RequestInit, ok: string) => { // 변경 요청 공통 처리
    setBusy(true); // 잠금
    const res = await fetch(url, { credentials: 'include', ...init }); // 요청
    const body = await res.json().catch(() => ({})); // 응답 해석
    if (res.ok) toast.success(ok); else toast.error(body.message || '처리에 실패했습니다.'); // 결과 안내
    await load(); // 최신 상태
    setBusy(false); // 해제
  }; // 공통 처리 끝

  const pending = requests.find((r) => r.paymentStatus === 'pending'); // 대기 중 신청

  return ( // 화면 구성
    <div className="mx-auto max-w-2xl space-y-5 p-4 text-[14px] text-[#0f172a]">{/* 본문 */}
      <h1 className="text-2xl font-semibold">Pro 플랜 결제(계좌이체)</h1>{/* 제목 */}
      {!info ? <p>불러오는 중…</p> : !info.configured ? <p className="rounded-md bg-[#f1f5f9] p-3">계좌 정보가 아직 설정되지 않았습니다. 문의해 주세요.</p> : ( // 로딩·미설정 상태
        <section className="rounded-lg border border-[#e2e8f0] bg-white p-4">{/* 계좌 안내 */}
          <p className="text-lg font-semibold">₩{info.priceKrw.toLocaleString('ko-KR')} / {info.days}일</p>{/* 가격 */}
          <p className="mt-2">{info.bank} {info.account} (예금주 {info.holder})</p>{/* 입금처 */}
          <p className="mt-1 text-[12px] text-[#475569]">관리자가 입금을 확인하면 활성화됩니다. 자동 갱신은 없으며 만료 후 다시 신청합니다.</p>{/* 조건 고지 */}
          {pending ? ( // 대기 중이면 새 신청 대신 안내
            <p className="mt-3 rounded-md bg-[#fffbeb] p-3">신청번호 <b>{refOf(pending.paymentId)}</b> · 입금 확인을 기다리는 중입니다.</p>
          ) : ( // 신규 신청
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">{/* 입력 줄 */}
              <input className="h-11 flex-1 rounded-md border border-[#cbd5e1] px-2" aria-label="입금자명" placeholder="입금자명" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />{/* 대조용 이름 */}
              <Button disabled={busy || name.trim().length < 2} onClick={() => send('/api/bank-transfer/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ depositorName: name }) }, '신청했습니다. 위 계좌로 입금해 주세요.')}>입금 신청</Button>{/* 제출 */}
            </div>
          )}
        </section>
      )}
      <section>{/* 내역 */}
        <h2 className="text-lg font-semibold">신청 내역</h2>{/* 제목 */}
        {requests.length === 0 ? <p className="mt-2 text-[#475569]">신청 내역이 없습니다.</p> : requests.map((r) => ( // 빈 상태 또는 목록
          <div key={r.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e2e8f0] bg-white p-3">{/* 1건 */}
            <span>{new Date(r.createdAt).toLocaleDateString('ko-KR')} · ₩{(r.amount ?? 0).toLocaleString('ko-KR')} · {STATUS[r.paymentStatus] ?? r.paymentStatus}{r.expiresAt ? ` · 만료 ${new Date(r.expiresAt).toLocaleDateString('ko-KR')}` : ''}</span>{/* 요약 */}
            {r.paymentStatus === 'pending' && <Button size="sm" variant="outline" disabled={busy} onClick={() => send(`/api/bank-transfer/requests/${r.id}`, { method: 'DELETE' }, '신청을 취소했습니다.')}>신청 취소</Button>}{/* 대기 건만 취소 */}
          </div>
        ))}
      </section>
    </div>
  ); // 화면 끝
} // 컴포넌트 끝
