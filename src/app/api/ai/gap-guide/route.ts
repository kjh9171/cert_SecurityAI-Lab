import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { llmChat } from '@/lib/llm/gateway';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const body = await req.json();
  const { systemPrompt, userQuery } = body;

  if (!userQuery) {
    return NextResponse.json({ message: '질문 내용이 필요합니다.' }, { status: 400 });
  }

  // 1) LLM 게이트웨이 (Gemini → 로컬 모델, PII 자동 마스킹)
  const result = await llmChat({
    system: systemPrompt || 'You are a helpful security compliance consultant. Answer in Korean.',
    user: userQuery,
    temperature: 0.7,
    maxRetries: 3,
  });

  if (result.source !== 'none' && result.text) {
    return NextResponse.json({ text: result.text, source: result.source });
  }

  // 2) 정적 fallback
  return NextResponse.json({
    text: generateFallbackGuide(userQuery),
    source: 'fallback',
  });
}

function generateFallbackGuide(userQuery: string): string {
  const codeMatch = userQuery.match(/통제항목 번호:\s*(\S+)/);
  const titleMatch = userQuery.match(/항목 제목:\s*(.+)/);
  const code = codeMatch?.[1] || 'INFOSEC-000';
  const title = titleMatch?.[1] || '보안 통제 항목';

  return '## [AI 추천] ' + title + ' (' + code + ') 통제 실무 가이드\n\n'
    + '### 5W1H 프레임워크\n'
    + '- **누가:** 정보보호 책임부서 지정 실무자\n'
    + '- **언제:** 반기 1회 이상 혹은 조직 개편 직후 수시\n'
    + '- **어디서:** 사내 보안 관리 KMS 또는 정보자산 관리대장\n'
    + '- **무엇을:** ' + title + ' 관련 시스템 및 프로세스 점검\n'
    + '- **왜:** 법적 컴플라이언스 요구사항 충족 및 보안 수준 유지\n'
    + '- **어떻게:** 점검 체크리스트에 의거하여 이행 현황을 기록하고 경영진 승인 절차를 완료\n\n'
    + '### 바로 사용 가능한 5W1H 통합 문단\n'
    + '> 정보보호 담당자는 반기 1회 이상 사내 보안 관리 시스템에서 ' + title + '에 대한 점검을 수행한다. 이는 법적 컴플라이언스 요구사항 충족 및 보안 수준 유지를 위함이며, 점검 체크리스트에 의거하여 이행 현황을 기록하고 경영진 승인 절차를 완료한다.\n\n'
    + '### 필수 증적자료 파일 목록\n'
    + '1. `[증적]_' + code.replace(/\./g, '_') + '_상반기_정기점검_결과보고서.pdf`\n'
    + '2. `[증적]_' + code.replace(/\./g, '_') + '_운영현황_작성자료.pdf`\n'
    + '3. `[증적]_' + code.replace(/\./g, '_') + '_업무인수인계_자산이관_기안문서.pdf`\n\n'
    + '---\n'
    + '*참고: AI 서버에 연결할 수 없어 기본 가이드가 제공되었습니다. API 키 또는 로컬 모델 엔드포인트가 설정되면 더 정밀한 컨설팅을 받으실 수 있습니다.*';
}
