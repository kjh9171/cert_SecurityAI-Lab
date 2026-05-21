'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const questions = [
  { id: 1, category: '접근통제', text: "모든 시스템 접근에 대해 고유 사용자 계정이 부여됩니까?", hint: "공용 계정 미사용, 계정 lifecycle 관리" },
  { id: 2, category: '접근통제', text: "비밀번호는 8자 이상이며 복잡성 요구사항을 충족합니까?", hint: "영문, 숫자, 특수문자 조합" },
  { id: 3, category: '접근통제', text: "2단계 인증(2FA/MFA)이 적용되어 있습니까?", hint: "중요 시스템 접근 시 다중 인증" },
  { id: 4, category: '접근통제', text: "정기적으로 접근권한이 검토되고 있습니까?", hint: "분기별 권한 검토, 불필요 권한 제거" },
  { id: 5, category: '접근통제', text: "관리자 계정이 최소화되고 별도로 관리됩니까?", hint: "admin/root 계정 최소화, 사용 이력 기록" },
  { id: 6, category: '망분리', text: "사내 업무망과 인터넷망이 분리되어 있습니까?", hint: "물리적/논리적 망분리" },
  { id: 7, category: '망분리', text: "중요 서버는 보안구역에 배치되어 있습니까?", hint: "DMZ, 내부망 분리" },
  { id: 8, category: '암호화', text: "고객 개인정보는 암호화되어 저장됩니까?", hint: "AES-256 등 표준 암호화 알고리즘" },
  { id: 9, category: '암호화', text: "중요 데이터 전송 시 TLS/SSL이 적용됩니까?", hint: "HTTPS, TLS 1.2 이상" },
  { id: 10, category: '암호화', text: "암호키가 안전하게 관리되고 있습니까?", hint: "키 저장소, 주기적 교체" },
  { id: 11, category: '로그관리', text: "모든 접근 및 변경 이력이 로그로 기록됩니까?", hint: "접근로그, 변경로그, 오류로그" },
  { id: 12, category: '로그관리', text: "로그가 1년 이상 보관되고 있습니까?", hint: "로그 저장소 용량, 보관 정책" },
  { id: 13, category: '로그관리', text: "로그를 정기적으로 모니터링하고 있습니까?", hint: "이상 징후 탐지, 실시간 알림" },
  { id: 14, category: '백업', text: "중요 데이터가 정기적으로 백업되고 있습니까?", hint: "일일/주간 백업, 자동화" },
  { id: 15, category: '백업', text: "백업 데이터의 복구 테스트를 실시하고 있습니까?", hint: "분기별 복구 테스트, 결과 기록" },
  { id: 16, category: '백업', text: "백업 데이터가 암호화되어 보관됩니까?", hint: "백업 미디어 암호화, 오프사이트 보관" },
  { id: 17, category: '네트워크보안', text: "방화벽이 설치되고 적절히 설정되어 있습니까?", hint: "불필요 포트 차단, 접근 규칙 관리" },
  { id: 18, category: '네트워크보안', text: "침입탐지/방지시스템(IDS/IPS)이 운영되고 있습니까?", hint: "실시간 침입 탐지, 차단" },
  { id: 19, category: '네트워크보안', text: "무선 네트워크에 접근통제가 적용되어 있습니까?", hint: "WPA3, MAC 필터링, SSID 숨김" },
  { id: 20, category: '물리적보안', text: "서버실에 물리적 접근통제가 적용되어 있습니까?", hint: "출입카드, 지문인식, CCTV" },
  { id: 21, category: '물리적보안', text: "화재/홍수/정전 대비 시설이 갖추어져 있습니까?", hint: "소방설비, UPS, 발전기" },
  { id: 22, category: '물리적보안', text: "중요 장비에 대한 반입/반출 관리가 되고 있습니까?", hint: "장비 등록, 승인 절차" },
  { id: 23, category: '침해대응', text: "침해사고 대응 계획이 수립되어 있습니까?", hint: "대응 매뉴얼, 역할 분담" },
  { id: 24, category: '침해대응', text: "정기적으로 침해사고 대응 훈련을 실시하고 있습니까?", hint: "연 1회 이상 모의훈련" },
  { id: 25, category: '침해대응', text: "보안 사고 발생 시 보고 체계가 구축되어 있습니까?", hint: "내부 보고, 외부 보고(관할기관, 이용자)" },
  { id: 26, category: '개인정보보호', text: "개인정보 처리방침이 수립·공개되어 있습니까?", hint: "수집목적, 항목, 보유기간 명시" },
  { id: 27, category: '개인정보보호', text: "개인정보 수집 시 정보주체 동의를 받고 있습니까?", hint: "별도 동의, 고지" },
  { id: 28, category: '개인정보보호', text: "개인정보 파기 절차가 마련되어 있습니까?", hint: "보유기간 경과 시 파기, 기록" },
  { id: 29, category: '개인정보보호', text: "개인정보 영향평가를 실시하고 있습니까?", hint: "신규 시스템 구축 시 평가" },
  { id: 30, category: '공급망보안', text: "외부 위탁업체의 보안 수준을 관리하고 있습니까?", hint: "계약서 보안조항, 정기 점검" },
  { id: 31, category: '공급망보안', text: "공급업체의 보안 요구사항을 계약에 명시하고 있습니까?", hint: "NDA, 보안준수 약정" },
  { id: 32, category: '보안정책', text: "정보보호 방침이 문서화되어 있습니까?", hint: "최고경영층 승인, 전사 공유" },
  { id: 33, category: '보안정책', text: "정보보호 전담조직 또는 책임자가 지정되어 있습니까?", hint: "CISO, 보안담당자" },
  { id: 34, category: '보안정책', text: "연 1회 이상 정보보호 교육을 실시하고 있습니까?", hint: "전 직원 대상, 기록 보관" },
  { id: 35, category: '보안정책', text: "정보보호 위험평가를 정기적으로 실시하고 있습니까?", hint: "연 1회 이상, 위험 식별·평가·처리" },
];

export default function Checklist() {
  const { data: session } = useSession();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    const loadAnswers = async () => {
      try {
        const res = await fetch('/api/checklist');
        if (res.ok) {
          const data = await res.json();
          const answerMap: Record<number, string> = {};
          data.answers.forEach((a: { question: string; answer: string }) => {
            const q = questions.find(q => q.text === a.question);
            if (q) {
              answerMap[q.id] = a.answer;
            }
          });
          setAnswers(answerMap);
        }
      } catch {
        // silently fail
      }
    };
    loadAnswers();
  }, []);

  const answeredCount = Object.keys(answers).length;
  const progress = Math.round((answeredCount / questions.length) * 100);

  const handleAnswer = (qId: number, answer: string) => {
    setAnswers(prev => ({ ...prev, [qId]: answer }));
    setSavedMessage('');
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMessage('');
    try {
      const payload = questions
        .filter(q => answers[q.id])
        .map(q => ({
          question: q.text,
          answer: answers[q.id],
          category: q.category,
        }));

      const res = await fetch('/api/checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload }),
      });

      if (res.ok) {
        setSavedMessage('✅ 체크리스트가 저장되었습니다!');
      } else {
        setSavedMessage('❌ 저장에 실패했습니다.');
      }
    } catch {
      setSavedMessage('❌ 서버 오류가 발생했습니다.');
    }
    setSaving(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-brand-primary">보안 자가진단 체크리스트</h1>
        {session?.user?.plan === 'FREE' && (
          <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
            Free: {questions.length}개 항목 중 {answeredCount}개 응답
          </span>
        )}
      </div>
      
      <Card className="bg-brand-primary text-white">
        <h3 className="font-medium mb-4">진단 진행률</h3>
        <div className="w-full bg-white/20 rounded-full h-2.5 mb-2">
          <div className="bg-brand-accent h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
        </div>
        <p className="text-right text-sm">{progress}% 완료</p>
      </Card>

      <div className="space-y-4">
        {questions.map((q, index) => (
          <Card key={q.id}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1">
                <h4 className="font-medium text-lg text-neutral-textPrimary">
                  <span className="text-brand-accent mr-2">Q{index + 1}.</span> 
                  {q.text}
                </h4>
                <p className="text-sm text-neutral-textSecondary mt-1">{q.hint}</p>
                {q.category && (
                  <span className="inline-block mt-2 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    {q.category}
                  </span>
                )}
              </div>
              <div className="flex space-x-2 shrink-0">
                <Button 
                  variant={answers[q.id] === 'yes' ? 'primary' : 'outline'}
                  onClick={() => handleAnswer(q.id, 'yes')}
                  className="w-20"
                >Yes</Button>
                <Button 
                  variant={answers[q.id] === 'no' ? 'danger' : 'outline'}
                  onClick={() => handleAnswer(q.id, 'no')}
                  className="w-20"
                >No</Button>
                <Button 
                  variant={answers[q.id] === 'na' ? 'secondary' : 'outline'}
                  onClick={() => handleAnswer(q.id, 'na')}
                  className="w-20"
                >N/A</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      
      <div className="flex justify-between items-center pt-4">
        {savedMessage && (
          <span className={`text-sm font-medium ${savedMessage.startsWith('✅') ? 'text-green-600' : 'text-red-600'}`}>
            {savedMessage}
          </span>
        )}
        <Button variant="primary" className="w-48 ml-auto" disabled={progress < 100 || saving} isLoading={saving} onClick={handleSave}>
          진단 결과 저장하기
        </Button>
      </div>
    </div>
  );
}
