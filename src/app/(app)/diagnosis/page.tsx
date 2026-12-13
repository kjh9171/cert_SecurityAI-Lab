'use client'; // 브라우저에서 동작하는 화면
// 통합 진단 센터: 자산목록 등록 → 자산별 점검(스크립트 업로드 또는 수동) → 서버 저장

import { useCallback, useEffect, useState } from 'react'; // 상태와 부수효과
import toast from 'react-hot-toast'; // 처리 결과 알림
import { Button } from '@/components/ui/Button'; // 공용 버튼
import { decodeText, toAssetRows } from '@/lib/csv'; // 파일 해석

type Status = 'SAFE' | 'VULNERABLE' | 'MANUAL' | 'NA'; // 판정값
interface Item { code: string; severity: string; category: string; title: string; check: string; fix: string; auto: boolean } // 서버 카탈로그 항목
interface Entry { label: string; script: string | null; usage: string; items: Item[] } // 유형별 정의
interface AssetState { id: string; name: string; address: string; kind: string; last: { score: number; createdAt: string; critical: number; high: number } | null } // 자산 현황
interface ImportPreview { accepted: Array<{ line: number }>; errors: Array<{ line: number; reason: string }>; overLimit: number } // 일괄 등록 미리보기
type Answers = Record<string, { status: Status; evidence: string }>; // 코드별 입력값

const LABEL: Record<Status, string> = { SAFE: '양호', VULNERABLE: '취약', MANUAL: '미점검', NA: '해당없음' }; // 화면 표기(색 없이도 구분)
const TEMPLATE = '\uFEFF자산명,유형,주소,OS,담당자,위치\n업무DB01,DB,10.0.0.5,MySQL 8,홍길동,IDC\n'; // 엑셀에서 한글이 깨지지 않도록 BOM 포함

async function call<T>(url: string, init?: RequestInit): Promise<T> { // 공통 API 호출
  const res = await fetch(url, { credentials: 'include', ...init }); // 세션 쿠키 포함
  const body = await res.json().catch(() => ({})); // JSON이 아니어도 중단하지 않음
  if (!res.ok) throw new Error(body.message || `요청 실패 (${res.status})`); // 서버 사유를 그대로 안내
  return body as T; // 성공 본문
} // 호출 끝
const post = <T,>(url: string, data: unknown) => call<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); // JSON 전송 단축
const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : '처리에 실패했습니다.'); // 오류 알림 공통화

export default function DiagnosisPage() { // 화면 본체
  const [catalog, setCatalog] = useState<Record<string, Entry>>({}); // 점검 항목
  const [assets, setAssets] = useState<AssetState[]>([]); // 자산 현황
  const [loading, setLoading] = useState(true); // 첫 로딩 표시
  const [selected, setSelected] = useState<AssetState | null>(null); // 점검 중인 자산
  const [answers, setAnswers] = useState<Answers>({}); // 판정 입력
  const [source, setSource] = useState<'script' | 'manual'>('manual'); // 결과 출처
  const [rows, setRows] = useState<ReturnType<typeof toAssetRows>>([]); // CSV 행
  const [preview, setPreview] = useState<ImportPreview | null>(null); // 등록 미리보기
  const [busy, setBusy] = useState(false); // 중복 클릭 방지

  const reload = useCallback(async () => { // 현황 새로고침
    const data = await call<{ assets: AssetState[] }>('/api/diagnosis/assets'); // 서버 원본 조회
    setAssets(data.assets); // 반영
  }, []); // 고정 함수

  useEffect(() => { // 최초 로딩
    Promise.all([call<{ catalog: Record<string, Entry> }>('/api/diagnosis/catalog').then((d) => setCatalog(d.catalog)), reload()]) // 동시 조회
      .catch(fail) // 실패 안내
      .finally(() => setLoading(false)); // 로딩 종료
  }, [reload]); // 한 번 실행

  const chooseCsv = async (file?: File) => { // CSV 선택 시 미리보기
    if (!file) return; // 선택 취소
    const parsed = toAssetRows(decodeText(await file.arrayBuffer())); // 인코딩 판별 후 해석
    if (parsed.length === 0) return void toast.error('자산명·주소 열이 있는 CSV 파일이 필요합니다.'); // 형식 안내
    setRows(parsed); // 확정 때 다시 보낼 데이터
    post<ImportPreview>('/api/diagnosis/assets/import', { rows: parsed, dryRun: true }).then(setPreview).catch(fail); // 저장 없이 검증
  }; // 선택 끝

  const confirmImport = async () => { // 등록 확정
    setBusy(true); // 잠금
    try { // 저장 시도
      const done = await post<ImportPreview>('/api/diagnosis/assets/import', { rows, dryRun: false }); // 실제 등록
      toast.success(`${done.accepted.length}건을 등록했습니다.`); // 결과 안내
      setPreview(null); // 미리보기 닫기
      await reload(); // 현황 갱신
    } catch (e) { fail(e); } finally { setBusy(false); } // 오류 안내와 잠금 해제
  }; // 확정 끝

  const open = (asset: AssetState) => { // 점검 시작
    setSelected(asset); // 대상 지정
    setAnswers({}); // 이전 자산의 입력 초기화
    setSource('manual'); // 기본 출처
  }; // 시작 끝

  const loadResult = async (file?: File) => { // 스크립트 결과 파일 불러오기(저장 전 확인 단계)
    if (!file || !selected) return; // 대상 없음
    try { // 해석 시도
      const json = JSON.parse(decodeText(await file.arrayBuffer()).replace(/^\uFEFF/, '')); // BOM 제거 후 JSON 해석
      const codes = new Set(catalog[selected.kind]?.items.map((it) => it.code)); // 이 유형의 코드
      const list: Array<{ code: string; status: Status; evidence?: string }> = Array.isArray(json.results) ? json.results : []; // 결과 배열
      if (list.length === 0 || list.some((r) => !codes.has(r.code) || !(r.status in LABEL))) return void toast.error(`${catalog[selected.kind]?.label} 점검 결과 파일이 아닙니다.`); // 유형 불일치 차단
      setAnswers(Object.fromEntries(list.map((r) => [r.code, { status: r.status, evidence: String(r.evidence ?? '') }]))); // 체크리스트에 채움
      setSource('script'); // 출처 기록
      toast.success('결과를 불러왔습니다. 확인 후 저장하세요.'); // 다음 행동 안내
    } catch { toast.error('JSON 파일을 읽을 수 없습니다.'); } // 손상 파일
  }; // 불러오기 끝

  const save = async () => { // 진단 저장
    if (!selected) return; // 대상 없음
    setBusy(true); // 잠금
    try { // 저장 시도
      const results = Object.entries(answers).map(([code, a]) => ({ code, status: a.status, evidence: a.evidence })); // 요청 형식
      const done = await post<{ score: number; coverage: number; vulnerable: number }>('/api/diagnosis/runs', { assetId: selected.id, source, results }); // 서버 저장
      toast.success(`저장 완료: ${done.score}점 (점검률 ${done.coverage}%, 취약 ${done.vulnerable}건)`); // 점수와 점검률 함께 표시
      setSelected(null); // 닫기
      await reload(); // 현황 갱신
    } catch (e) { fail(e); } finally { setBusy(false); } // 오류 안내와 잠금 해제
  }; // 저장 끝

  const entry = selected ? catalog[selected.kind] : undefined; // 선택 자산의 점검 정의
  const judged = Object.values(answers).filter((a) => a.status === 'SAFE' || a.status === 'VULNERABLE').length; // 저장 가능 여부 판단
  const undiagnosed = assets.filter((a) => !a.last).length; // 미진단 수

  return ( // 화면 구성
    <div className="mx-auto max-w-5xl space-y-6 p-4 text-[14px] text-[#0f172a]">{/* 본문 폭 제한 */}
      <header>{/* 제목 */}
        <h1 className="text-2xl font-semibold">통합 진단</h1>{/* 화면 제목 */}
        <p className="mt-1 text-[#475569]">전체 {assets.length}개 자산 중 미진단 {undiagnosed}개</p>{/* 남은 일 */}
      </header>

      <section className="rounded-lg border border-[#e2e8f0] bg-white p-4">{/* 자산목록 일괄 등록 */}
        <h2 className="text-lg font-semibold">1. 자산목록 등록</h2>{/* 단계 제목 */}
        <p className="mt-1 text-[12px] text-[#475569]">유형: 서버(unix·windows), 네트워크, DB, 보안시스템, 클라우드, PC, 웹. 분류되지 않으면 기타로 점검합니다.</p>{/* 입력 안내 */}
        <div className="mt-3 flex flex-wrap items-center gap-3">{/* 도구 줄 */}
          <a className="underline" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="asset_template.csv">CSV 양식 받기</a>{/* 양식 */}
          <input type="file" accept=".csv,text/csv" aria-label="자산 CSV 파일" onChange={(e) => { chooseCsv(e.target.files?.[0]); e.target.value = ''; }} />{/* 파일 선택 */}
        </div>
        {preview && ( // 확정 전 미리보기
          <div className="mt-3 rounded-md bg-[#f1f5f9] p-3">{/* 결과 상자 */}
            <p>등록 가능 {preview.accepted.length}건 · 오류 {preview.errors.length}건 · 한도 초과 {preview.overLimit}건</p>{/* 요약 */}
            <ul className="mt-1 max-h-32 overflow-y-auto text-[12px] text-[#b45309]">{preview.errors.map((err) => <li key={err.line}>{err.line}행: {err.reason}</li>)}</ul>{/* 고칠 위치 */}
            <div className="mt-2 flex gap-2"><Button size="sm" onClick={confirmImport} disabled={busy || preview.accepted.length === 0}>등록하기</Button><Button size="sm" variant="outline" onClick={() => setPreview(null)}>닫기</Button></div>{/* 확정·취소 */}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-[#e2e8f0] bg-white p-4">{/* 자산 현황 */}
        <h2 className="text-lg font-semibold">2. 자산별 점검 현황</h2>{/* 단계 제목 */}
        {loading ? <p className="mt-3">불러오는 중…</p> : assets.length === 0 ? <p className="mt-3 text-[#475569]">등록된 자산이 없습니다. CSV로 먼저 등록하세요.</p> : ( // 로딩·빈 상태
          <ul className="mt-3 divide-y divide-[#f1f5f9]">{/* 좁은 화면에서도 가로 넘침이 없는 목록 */}
            {assets.map((a) => ( // 자산 1건씩
              <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">{/* 모바일은 세로, 넓은 화면은 가로 */}
                <div className="min-w-0 flex-1">{/* 긴 이름이 줄바꿈되도록 최소 폭 해제 */}
                  <p className="break-all font-medium">{a.name}<span className="ml-2 text-[12px] text-[#64748b]">{a.address}</span></p>{/* 식별 정보 */}
                  <p className="text-[12px] text-[#475569]">{catalog[a.kind]?.label ?? a.kind} · {a.last ? `${a.last.score}점 · 치명 ${a.last.critical} · 높음 ${a.last.high}` : '미진단'}</p>{/* 미진단은 점수를 만들지 않음 */}
                </div>
                <Button size="sm" variant="outline" onClick={() => open(a)}>점검</Button>{/* 점검 시작 */}
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && entry && ( // 선택한 자산의 점검 영역
        <section className="rounded-lg border border-[#047857] bg-white p-4">{/* 강조 테두리 */}
          <h2 className="text-lg font-semibold">3. {selected.name} · {entry.label}</h2>{/* 대상 */}
          <p className="mt-1 break-all rounded-md bg-[#f1f5f9] p-2 font-mono text-[12px]">{entry.usage}</p>{/* 실행 방법 */}
          <div className="mt-3 flex flex-wrap items-center gap-3">{/* 스크립트 도구 */}
            {entry.script && <a className="underline" href={`/audit/${entry.script}`} download>{entry.script} 받기</a>}{/* 읽기 전용 스크립트 */}
            {entry.script && <input type="file" accept=".json,application/json" aria-label="점검 결과 JSON" onChange={(e) => { loadResult(e.target.files?.[0]); e.target.value = ''; }} />}{/* 결과 업로드 */}
          </div>
          <ul className="mt-4 space-y-3">{entry.items.map((it) => { // 체크리스트
            const a = answers[it.code] ?? { status: 'MANUAL' as Status, evidence: '' }; // 현재 입력
            return (
              <li key={it.code} className="rounded-md border border-[#e2e8f0] p-3">{/* 항목 카드 */}
                <p className="font-medium">[{it.code}] {it.title} <span className="text-[12px] text-[#475569]">{it.category} · {it.severity} · {it.auto && entry.script ? '자동' : '수동'}</span></p>{/* 항목 정보 */}
                <p className="mt-1 text-[12px] text-[#475569]">확인: {it.check}</p>{/* 확인 방법 */}
                {a.status === 'VULNERABLE' && <p className="mt-1 text-[12px] text-[#dc2626]">조치: {it.fix}</p>}{/* 취약할 때 조치 안내 */}
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">{/* 입력 줄 */}
                  <select className="h-11 rounded-md border border-[#cbd5e1] px-2" aria-label={`${it.code} 판정`} value={a.status} onChange={(e) => setAnswers((prev) => ({ ...prev, [it.code]: { ...a, status: e.target.value as Status } }))}>{/* 판정 선택 */}
                    {(Object.keys(LABEL) as Status[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}{/* 선택지 */}
                  </select>
                  <input className="h-11 flex-1 rounded-md border border-[#cbd5e1] px-2" aria-label={`${it.code} 근거`} placeholder="근거(비밀번호·키는 입력하지 마세요)" maxLength={4000} value={a.evidence} onChange={(e) => setAnswers((prev) => ({ ...prev, [it.code]: { ...a, evidence: e.target.value } }))} />{/* 근거 */}
                </div>
              </li>
            ); // 카드 끝
          })}</ul>
          <div className="mt-4 flex gap-2"><Button onClick={save} disabled={busy || judged === 0}>진단 결과 저장</Button><Button variant="outline" onClick={() => setSelected(null)}>닫기</Button></div>{/* 저장·취소 */}
        </section>
      )}
    </div>
  ); // 화면 끝
} // 컴포넌트 끝
