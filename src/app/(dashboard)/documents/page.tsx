'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  FileText, 
  Shield, 
  Database, 
  ClipboardList,
  Lock,
  Download,
  Plus,
  ArrowRight,
  ChevronRight
} from 'lucide-react';

interface Document {
  id: string;
  docType: string;
  title: string;
  createdAt: string;
  status: string;
}

const documentTypes = [
  {
    type: 'ASSET_INV',
    title: '정보자산 명세서',
    description: '서버 진단 결과가 자산 명세서에 자동 등록됩니다.',
    icon: Database,
    requiredPlan: 'PREMIUM',
    features: ['자산 유형 분류', '담당자 배정', '중요도 평가', 'Excel 호환 출력'],
  },
  {
    type: 'GAP_ANALYSIS',
    title: '갭 분석 보고서',
    description: 'ISMS-P 102개 통제항목 대비 현황을 분석합니다.',
    icon: ClipboardList,
    requiredPlan: 'PREMIUM',
    features: ['통제항목 현황', '준수/미준수 판정', '개선 권고사항'],
  },
  {
    type: 'OP_STATEMENT',
    title: '운영명세서',
    description: '기술적 보안 영역 운영 현황 문서를 작성합니다.',
    icon: Shield,
    requiredPlan: 'PREMIUM',
    features: ['보안 정책 문서', '취약점 조치 이력', '운영 절차서'],
  },
  {
    type: 'ISMS_APP',
    title: 'ISMS-P 신청서 양식',
    description: 'ISMS-P 인증 신청에 필요한 서식 양식을 제공합니다.',
    icon: FileText,
    requiredPlan: 'PREMIUM',
    features: ['신청서 양식', '검토 체크리스트', 'PDF/DOCX 다운로드'],
  },
];

export default function DocumentsPage() {
  const { data: session } = useSession();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremium = userPlan === 'PREMIUM';
  const isStandard = userPlan === 'STANDARD';

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const res = await fetch('/api/documents');
        if (res.ok) {
          const data = await res.json();
          setDocuments(data.documents || []);
        }
      } catch (err) {
        console.error('Failed to fetch documents:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDocuments();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">인증 문서</h1>
        <p className="mt-1 text-slate-400">ISMS-P 인증을 위한 문서를 작성하고 관리하세요</p>
      </div>

      {/* Access Notice */}
      {isStandard && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-4">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 text-yellow-400" />
            <div>
              <p className="text-sm text-yellow-400 font-medium">PREMIUM 전용 기능</p>
              <p className="text-xs text-yellow-300/70">ISMS-P 문서 자동화 기능은 PREMIUM 플랜에서만 사용 가능합니다.</p>
            </div>
            <Link 
              href="/billing" 
              className="ml-auto text-sm text-yellow-400 hover:text-yellow-300"
            >
              업그레이드 →
            </Link>
          </div>
        </div>
      )}

      {/* Document Types */}
      <div className="grid gap-6 md:grid-cols-2">
        {documentTypes.map((docType) => {
          const isLocked = docType.requiredPlan === 'PREMIUM' && !isPremium;
          const Icon = docType.icon;
          
          return (
            <div
              key={docType.type}
              className={`relative rounded-xl border bg-slate-900/50 p-6 ${
                isLocked 
                  ? 'border-slate-800 opacity-60' 
                  : 'border-slate-800 hover:border-cyan-500 cursor-pointer'
              }`}
            >
              {isLocked && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/50">
                  <div className="flex items-center gap-2 rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-400">
                    <Lock className="h-4 w-4" />
                    PREMIUM 전용
                  </div>
                </div>
              )}
              
              <div className="flex items-start gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                  isLocked ? 'bg-slate-800' : 'bg-cyan-900/30'
                }`}>
                  <Icon className={`h-6 w-6 ${isLocked ? 'text-slate-500' : 'text-cyan-400'}`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">{docType.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{docType.description}</p>
                </div>
              </div>

              <ul className="mt-4 space-y-2">
                {docType.features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm text-slate-500">
                    <ChevronRight className="h-4 w-4 text-cyan-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              {!isLocked && (
                <button className="mt-4 flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300">
                  문서 작성
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* My Documents */}
      {documents.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">내 문서</h2>
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30">
                    <FileText className="h-5 w-5 text-cyan-400" />
                  </div>
                  <div>
                    <p className="font-medium text-white">{doc.title}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(doc.createdAt).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    doc.status === 'COMPLETED' ? 'bg-green-900/30 text-green-400' :
                    'bg-yellow-900/30 text-yellow-400'
                  }`}>
                    {doc.status === 'COMPLETED' ? '완료' : '작성중'}
                  </span>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-800">
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State for Premium */}
      {isPremium && documents.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <FileText className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="mt-4 text-lg font-medium text-white">문서가 없습니다</h3>
          <p className="mt-2 text-slate-400">위에서 문서 유형을 선택하여 새로운 문서를 작성하세요.</p>
        </div>
      )}
    </div>
  );
}