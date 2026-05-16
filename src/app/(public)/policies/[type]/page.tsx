import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';

export const dynamic = 'force-dynamic';

export default async function PublicPolicyPage({
  params,
}: {
  params: { type: string };
}) {
  const type = params.type.toUpperCase();
  if (type !== 'TERMS' && type !== 'PRIVACY_POLICY') {
    notFound();
  }

  const policy = await prisma.policy.findFirst({
    where: { 
      type,
      isActive: true,
      OR: [
        { publishStartAt: null },
        { publishStartAt: { lte: new Date() } }
      ],
      AND: [
        {
          OR: [
            { publishEndAt: null },
            { publishEndAt: { gte: new Date() } }
          ]
        }
      ]
    },
    orderBy: { version: 'desc' },
  });

  if (!policy) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-slate-500">해당 정책이 아직 준비되지 않았습니다.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 py-20 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">{policy.title}</h1>
        <div className="flex items-center gap-4 text-sm text-slate-500 mb-8 pb-4 border-b border-slate-800">
          <span>버전: v{policy.version}</span>
          <span>시행일자: {new Date(policy.publishStartAt || policy.createdAt).toLocaleDateString()}</span>
        </div>
        
        <div className="prose prose-invert max-w-none prose-slate">
          <ReactMarkdown>{policy.content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
