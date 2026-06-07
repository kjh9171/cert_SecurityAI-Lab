import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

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

  // Gemini API 키가 없으면 fallback 응답 반환
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return NextResponse.json({
      text: generateFallbackGuide(userQuery),
      source: 'fallback',
    });
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: userQuery }] }],
      systemInstruction: systemPrompt
        ? { role: 'system', parts: [{ text: systemPrompt }] }
        : undefined,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    });

    const text = result.response.text();

    return NextResponse.json({ text, source: 'ai' });
  } catch (error) {
    console.error('Gemini AI gap-guide error:', error);
    return NextResponse.json({
      text: generateFallbackGuide(userQuery),
      source: 'fallback',
    });
  }
}

function generateFallbackGuide(userQuery: string): string {
  // userQuery에서 통제항목 코드 추출 시도
  const codeMatch = userQuery.match(/통제항목 번호:\s*(\S+)/);
  const titleMatch = userQuery.match(/항목 제목:\s*(.+)/);
  const code = codeMatch?.[1] || 'INFOSEC-000';
  const title = titleMatch?.[1] || '보안 통제 항목';

  return `### [AI 추천] ${title} (${code}) 통제 실무 가이드

**1. 추천 5W1H 프레임워크:**
- **누가:** 정보보호 책임부서 지정 실무자
- **언제:** 반기 1회 이상 혹은 조직 개편 직후 수시
- **어디서:** 사내 보안 관리 KMS 또는 정보자산 관리대장
- **무엇을:** ${title} 관련 시스템 및 프로세스 점검
- **왜:** 법적 컴플라이언스 요구사항 충족 및 보안 수준 유지
- **어떻게:** 점검 체크리스트에 의거하여 이행 현황을 기록하고 경영진 승인 절차를 완료

**2. 추천 필수 증적자료 파일 목록:**
1. \`[증적]_${code.replace(/\./g, '_')}_상반기_정기점검_결과보고서.pdf\`
2. \`[증적]_${code.replace(/\./g, '_')}_운영현황_작성자료.pdf\`
3. \`[증적]_업무인수인계_자산이관_기안문서.pdf\`

> 참고: Gemini AI 서버에 연결할 수 없어 기본 가이드가 제공되었습니다. AI 키가 설정되면 더 정밀한 컨설팅을 받으실 수 있습니다.`;
}
