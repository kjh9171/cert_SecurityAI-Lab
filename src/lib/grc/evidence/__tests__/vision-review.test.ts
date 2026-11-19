import { parseVisionResponse } from '@/lib/grc/evidence/vision-review';

describe('parseVisionResponse', () => {
  test('마크다운 코드펜스 없는 JSON 응답을 파싱한다', () => {
    const raw = '{"extractedText":"접근권한 재검토 결과 이상 없음","summary":"점검 증적","controlHints":["2.5.1","2.9.2"]}';
    const r = parseVisionResponse(raw);
    expect(r.extractedText).toBe('접근권한 재검토 결과 이상 없음');
    expect(r.summary).toBe('점검 증적');
    expect(r.controlHints).toEqual(['2.5.1', '2.9.2']);
  });

  test('코드펜스로 감싼 응답도 파싱한다', () => {
    const raw = '```json\n{"extractedText":"로그","summary":"s","controlHints":[]}\n```';
    const r = parseVisionResponse(raw);
    expect(r.extractedText).toBe('로그');
  });

  test('잘못된 코드 힌트는 걸러낸다', () => {
    const raw = '{"extractedText":"x","summary":"","controlHints":["2.5.1","DROP TABLE","abc","2.5.1"]}';
    const r = parseVisionResponse(raw);
    expect(r.controlHints).toEqual(['2.5.1']);
  });

  test('JSON이 아니면 raw 텍스트를 추출 텍스트로 반환 (비파괴)', () => {
    const r = parseVisionResponse('그냥 텍스트 캡처');
    expect(r.extractedText).toBe('그냥 텍스트 캡처');
    expect(r.controlHints).toEqual([]);
  });
});
