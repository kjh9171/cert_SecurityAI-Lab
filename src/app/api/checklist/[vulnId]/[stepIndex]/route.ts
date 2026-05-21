import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const mockStore = new Map();
mockStore.set('default', [
  {
    vulnerabilityId: 'vuln-001',
    title: 'SQL Injection 취약점 조치 가이드',
    severity: 'critical',
    steps: [
      { id: 'step-1', stepIndex: 0, description: '사용자 입력값을 모두 이스케이프 처리하세요.', completed: false },
      { id: 'step-2', stepIndex: 1, description: 'ORM 을 사용하거나 매개변수 쿼리를 사용하세요.', completed: false },
      { id: 'step-3', stepIndex: 2, description: '권한 분리 원칙을 적용하세요 (최소 권한).', completed: false },
    ]
  },
  {
    vulnerabilityId: 'vuln-002',
    title: 'XSS 취약점 조치 가이드',
    severity: 'high',
    steps: [
      { id: 'step-1', stepIndex: 0, description: '모든 사용자 입력을 HTML 엔티티로 이스케이프하세요.', completed: false },
      { id: 'step-2', stepIndex: 1, description: 'Content Security Policy (CSP) 헤더를 설정하세요.', completed: false },
      { id: 'step-3', stepIndex: 2, description: 'iframe src 속성을 올바른 값만 허용하도록 제한하세요.', completed: false },
    ]
  }
]);

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const completed = body.completed;
    
    // Update checklist in mock store based on vulnerabilityId and stepIndex
    const checklists = mockStore.get('default') as any[];
    const stepIdxStr = (req.url as any).pathname.split('/').pop();
    for (const c of checklists) {
      for (const s of c.steps) {
        if (s.stepIndex === parseInt(stepIdxStr || '0')) {
          // In production, this would update based on vulnerabilityId too
          s.completed = completed;
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { message: '업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
