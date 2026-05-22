'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 회원가입 API 호출
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      if (res.ok) {
        router.push('/auth/login?registered=true');
      } else {
        const data = await res.json();
        setError(data.message || '회원가입에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-bg px-4">
      <div className="max-w-md w-full bg-surface border border-white/10 p-8 rounded-xl shadow-soft">
        {/* 로고 + 제목 */}
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-cyan-400 inline-block mb-2">
            🔒 CERT SecuAudit
          </Link>
          <h1 className="text-xl font-bold text-white mt-2">무료 회원가입</h1>
          <p className="text-slate-400 text-sm mt-1">지금 가입하고 보안을 무료로 점검하세요.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            label="이름 또는 회사명" 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            placeholder="홍길동 / (주)보안회사"
            required 
          />
          <Input 
            label="업무용 이메일" 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            placeholder="example@company.com"
            required 
          />
          <Input 
            label="비밀번호" 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="8자 이상 입력"
            minLength={8}
            required 
          />
          
          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20">
              ❌ {error}
            </div>
          )}
          
          <Button type="submit" className="w-full" isLoading={loading}>
            회원가입 완료
          </Button>
        </form>
        
        <p className="text-xs text-slate-500 text-center mt-4">
          가입 시 <Link href="/terms" className="underline hover:text-cyan-400">이용약관</Link> 및 <Link href="/privacy" className="underline hover:text-cyan-400">개인정보처리방침</Link>에 동의합니다.
        </p>

        <div className="mt-4 text-center text-sm text-slate-400">
          이미 계정이 있으신가요?{' '}
          <Link href="/auth/login" className="text-indigo-400 font-medium hover:underline">
            로그인
          </Link>
        </div>
      </div>
    </div>
  );
}
