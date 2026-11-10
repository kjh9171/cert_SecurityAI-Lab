import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { localModelChat, cleanJson } from '@/lib/ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '');

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function generateWithRetry(
  model: ReturnType<typeof genAI.getGenerativeModel>,
  contents: { role: string; parts: { text: string }[] }[],
  systemInstruction: { role: string; parts: { text: string }[] } | undefined,
  config: Record<string, unknown>,
  maxRetries = 3
) {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const result = await model.generateContent({
        contents,
        ...(systemInstruction ? { systemInstruction } : {}),
        generationConfig: config,
      });
      return result;
    } catch (error) {
      if (attempt < maxRetries) {
        const backoffMs = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 8000);
        console.warn('Gemini API retry ' + (attempt + 1) + '/' + maxRetries + ' after ' + backoffMs + 'ms:', error);
        await delay(backoffMs);
      } else {
        throw error;
      }
    }
  }
  throw new Error('All retry attempts exhausted');
}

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

  // 1) Try Gemini AI first
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      const result = await generateWithRetry(
        model,
        [{ role: 'user', parts: [{ text: userQuery }] }],
        systemPrompt
          ? { role: 'system', parts: [{ text: systemPrompt }] }
          : undefined,
        {
          temperature: 0.7,
          maxOutputTokens: 4096,
          topP: 0.95,
        },
        3
      );

      const text = result.response.text();

      return NextResponse.json({ text, source: 'ai' });
    } catch (error) {
      console.error('Gemini AI gap-guide error after retries:', error);
    }
  }

  // 2) Fallback: local model (bionic/OMODEPS)
  if (process.env.OMODEPS_URL) {
    try {
      const system = systemPrompt || 'You are a helpful security compliance consultant. Answer in Korean.';
      const text = await localModelChat({ system, user: userQuery, temperature: 0.7 });
      return NextResponse.json({ text, source: 'local-model' });
    } catch (error) {
      console.error('Local model gap-guide error:', error);
    }
  }

  // 3) Fallback: static guide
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
