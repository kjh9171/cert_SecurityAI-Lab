'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';
import { Suspense } from 'react';

// 실제 로그인 폼 컴포넌트
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // NextAuth 자격증명 로그인 시도
    const res = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (res?.error) {
      setError('이메일 또는 비밀번호가 올바르지 않습니다.');
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-bg px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        {/* 로고 + 제목 */}
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-brand-primary inline-block mb-2">
            🔒 CERT SecuAudit
          </Link>
          <h1 className="text-xl font-bold text-neutral-textPrimary mt-2">로그인</h1>
          {registered && (
            <p className="text-status-low mt-2 text-sm font-medium bg-green-50 p-2 rounded-lg">
              ✅ 회원가입 완료! 로그인해주세요.
            </p>
          )}
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            label="이메일" 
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
            placeholder="비밀번호 입력"
            required 
          />
          
          {error && (
            <div className="text-sm text-status-critical bg-red-50 p-3 rounded-lg border border-red-200">
              ❌ {error}
            </div>
          )}
          
          <Button type="submit" className="w-full" isLoading={loading}>
            로그인
          </Button>
        </form>
        
        <div className="mt-6 text-center text-sm text-neutral-textSecondary">
          계정이 없으신가요?{' '}
          <Link href="/auth/register" className="text-brand-accent font-medium hover:underline">
            무료 회원가입
          </Link>
        </div>
      </div>
    </div>
  );
}

// useSearchParams는 Suspense 경계 내에서 사용해야 함
export default function Login() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
