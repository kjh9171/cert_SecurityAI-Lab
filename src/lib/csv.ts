// 파일 해석 유틸: 엑셀(CP949)·PowerShell(UTF-16)·UTF-8 파일을 모두 읽고 자산 CSV를 행 객체로 변환한다

export function decodeText(buffer: ArrayBuffer): string { // 인코딩을 판별해 문자열로 변환
  const b = new Uint8Array(buffer); // 바이트 접근
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(buffer); // Windows PowerShell 5의 '>' 출력
  try { // UTF-8 우선 시도
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer); // 잘못된 바이트가 있으면 예외
  } catch { // UTF-8이 아닌 경우
    return new TextDecoder('euc-kr').decode(buffer); // 한국어 엑셀 CSV
  } // 판별 끝
} // 디코딩 끝

export function parseCsv(text: string): string[][] { // 따옴표 안의 쉼표·줄바꿈을 지원하는 CSV 파서
  const rows: string[][] = []; // 결과 행
  let row: string[] = []; // 작성 중인 행
  let cell = ''; // 작성 중인 칸
  let quoted = false; // 따옴표 내부 여부
  const src = text.replace(/^\uFEFF/, ''); // BOM 제거(첫 헤더 오인 방지)
  for (let n = 0; n < src.length; n++) { // 문자 단위 순회
    const ch = src[n]; // 현재 문자
    if (quoted) { // 따옴표 내부 처리
      if (ch === '"' && src[n + 1] === '"') { cell += '"'; n++; } // 연속 따옴표는 글자 1개
      else if (ch === '"') quoted = false; // 닫는 따옴표
      else cell += ch; // 내용 그대로 추가
    } else if (ch === '"') quoted = true; // 여는 따옴표
    else if (ch === ',') { row.push(cell); cell = ''; } // 칸 구분
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } // 행 구분
    else if (ch !== '\r') cell += ch; // CR은 버림
  } // 순회 끝
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row); } // 마지막 행 처리
  return rows.filter((r) => r.some((c) => c.trim() !== '')); // 빈 줄 제거
} // 파서 끝

const HEADERS: Record<string, string> = { name: 'name', 자산명: 'name', type: 'type', 유형: 'type', address: 'address', 주소: 'address', ip: 'address', os: 'os', owner: 'owner', 담당자: 'owner', location: 'location', 위치: 'location' }; // 한글·영문 헤더 대응표

export function toAssetRows(text: string) { // CSV 문자열을 서버 요청 행으로 변환
  const [head, ...body] = parseCsv(text); // 첫 줄은 헤더
  if (!head) return []; // 빈 파일
  const keys = head.map((h) => HEADERS[h.trim().toLowerCase()] ?? ''); // 열 이름 표준화
  if (!keys.includes('name') || !keys.includes('address')) return []; // 필수 열이 없으면 해석 불가
  return body.map((cells) => { // 행 변환
    const record: Record<string, string> = { name: '', type: '', address: '' }; // 필수 속성 기본값
    keys.forEach((key, n) => { if (key) record[key] = (cells[n] ?? '').trim(); }); // 알려진 열만 담기
    return record as { name: string; type: string; address: string; os?: string; owner?: string; location?: string }; // 타입 지정
  }); // 변환 끝
} // 행 변환 끝
