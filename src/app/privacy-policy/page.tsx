'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface Policy {
  id: string;
  title: string;
  type: string;
  content: string;
  version: number;
  isActive: boolean;
  publishStartAt: string | null;
  publishEndAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function PrivacyPolicyPage() {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPolicy = async () => {
      try {
        const res = await fetch('/api/public/policies?type=PRIVACY_POLICY');
        if (res.ok) {
          const data = await res.json();
          setPolicy(data);
        } else {
          const err = await res.json();
          setError(err.error || '정책을 불러올 수 없습니다.');
        }
      } catch (err) {
        console.error('Failed to fetch policy:', err);
        setError('정책을 불러오는 중 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchPolicy();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  if (error || !policy) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300">
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-white mb-4">정책을 찾을 수 없습니다</h1>
          <p className="text-slate-400">{error || '현재 공개된 개인정보처리방침이 없습니다.'}</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">{policy.title}</h1>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <span>버전 {policy.version}</span>
            <span>최종 수정: {formatDate(policy.updatedAt)}</span>
          </div>
        </div>

        <div className="prose prose-invert max-w-none">
          {policy.content.split('\n').map((paragraph, index) => {
            if (!paragraph.trim()) return <br key={index} />;

            if (paragraph.startsWith('###')) {
              return (
                <h3 key={index} className="text-lg font-semibold text-white mt-6 mb-3">
                  {paragraph.replace('###', '').trim()}
                </h3>
              );
            }

            if (paragraph.startsWith('##')) {
              return (
                <h2 key={index} className="text-xl font-semibold text-white mt-8 mb-4">
                  {paragraph.replace('##', '').trim()}
                </h2>
              );
            }

            if (paragraph.startsWith('#')) {
              return (
                <h1 key={index} className="text-2xl font-bold text-white mt-8 mb-4">
                  {paragraph.replace('#', '').trim()}
                </h1>
              );
            }

            if (paragraph.startsWith('- ')) {
              return (
                <li key={index} className="ml-4 list-disc">
                  {paragraph.replace('- ', '')}
                </li>
              );
            }

            if (paragraph.match(/^\d+\./)) {
              return (
                <p key={index} className="font-medium text-white mt-4 mb-2">
                  {paragraph}
                </p>
              );
            }

            return (
              <p key={index} className="leading-relaxed mb-2">
                {paragraph}
              </p>
            );
          })}
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800">
          <p className="text-sm text-slate-500">
            문의: <a href="mailto:privacy@certlab.ai" className="text-cyan-400 hover:underline">privacy@certlab.ai</a>
          </p>
        </div>
      </div>
    </div>
  );
}
