'use client';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@zerotrust-AI-Lab';

const trainingTopics = [
  {
    title: 'ISMS-P 인증 이해',
    description: 'ISMS-P 인증 체계의 개요와 주요 통제항목, 인증 프로세스를 학습합니다.',
    icon: (
      <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    title: '취약점 분석 실무',
    description: '실제 취약점 스캐닝 도구 활용법과 분석 결과 해석 방법을 배웁니다.',
    icon: (
      <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
  },
  {
    title: '네트워크 보안 기초',
    description: '네트워크 보안 아키텍처와 방화벽, IPS/IDS 등 핵심 개념을 익힙니다.',
    icon: (
      <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    title: '정보보호 정책 수립',
    description: '조직의 정보보호 정책 및 절차 수립 방법론에 대해 알아봅니다.',
    icon: (
      <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: '모의침투 테스트',
    description: '실전 모의침투 테스트 방법론과 도구 활용, 보고서 작성까지 학습합니다.',
    icon: (
      <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
  },
  {
    title: '클라우드 보안',
    description: '클라우드 환경에서의 보안 위협과 대응 방안, CSPM 활용법을 배웁니다.',
    icon: (
      <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
      </svg>
    ),
  },
];

export default function TrainingPage() {
  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 border border-cyan-500/10 p-8 md:p-12">
        <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">온라인 보안 교육</h1>
              <p className="text-sm text-gray-400 mt-1">ZeroTrust AI Lab과 함께하는 보안 역량 강화</p>
            </div>
          </div>
          <p className="text-gray-300 max-w-2xl leading-relaxed">
            CERT SecurityAI Lab과 ZeroTrust AI Lab이 함께 제공하는 온라인 보안 교육 콘텐츠입니다.
            ISMS-P 인증 대비부터 실무 취약점 분석까지 다양한 보안 주제의 영상을 무료로 시청하세요.
          </p>
        </div>
      </div>

      {/* YouTube Channel Section */}
      <Card variant="elevated" className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
              <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-white">ZeroTrust AI Lab</h2>
            <p className="text-sm text-gray-400 mt-1">
              보안 교육 전문 YouTube 채널. ISMS-P, 취약점 분석, 네트워크 보안 등 다양한 보안 주제의 영상을 제공합니다.
            </p>
          </div>
          <div className="flex-shrink-0 w-full md:w-auto">
            <Button
              variant="primary"
              className="w-full md:w-auto gap-2"
              onClick={() => window.open(YOUTUBE_CHANNEL_URL, '_blank')}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              채널 방문하기
            </Button>
          </div>
        </div>
        {/* Embedded YouTube Channel - latest uploads */}
        <div className="mt-6 aspect-video rounded-xl overflow-hidden bg-slate-800/50 border border-gray-800">
          <iframe
            src={`${YOUTUBE_CHANNEL_URL}/videos`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="ZeroTrust AI Lab YouTube Channel"
          />
        </div>
      </Card>

      {/* Training Topics Grid */}
      <div>
        <h2 className="text-xl font-bold text-white mb-6">교육 카테고리</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trainingTopics.map((topic) => (
            <Card
              key={topic.title}
              variant="elevated"
              className="p-6 hover:border-cyan-500/30 transition-all duration-300 group cursor-pointer"
              onClick={() => window.open(YOUTUBE_CHANNEL_URL, '_blank')}
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-cyan-500/20 transition-colors">
                  {topic.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">
                    {topic.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                    {topic.description}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
