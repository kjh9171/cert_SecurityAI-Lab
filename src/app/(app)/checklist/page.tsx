'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const questions = [
  { id: 1, category: '망분리', text: "사내 망과 외부 망이 분리되어 있습니까?", hint: "방화벽 및 물리적/논리적 망분리 여부" },
  { id: 2, category: '접근제어', text: "모든 임직원은 2단계 인증(2FA)을 사용합니까?", hint: "사내 시스템 접근 시 다중 인증 적용 여부" },
  { id: 3, category: '암호화', text: "고객의 개인정보는 암호화되어 저장됩니까?", hint: "DB 저장 시 AES-256 등 표준 암호화 알고리즘 적용 여부" },
  { id: 4, category: '백업', text: "정기적인 데이터 백업이 수행되고 있습니까?", hint: "일일/주간 백업 정책 및 복구 테스트 여부" },
  { id: 5, category: '보안정책', text: "사내 보안 정책이 문서화되어 있습니까?", hint: "정보보호 기본정책, 세부시행방침 등" },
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
