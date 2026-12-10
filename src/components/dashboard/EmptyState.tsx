import React from 'react';
import Link from '@/lib/router-link';

interface EmptyStateProps {
  onAction: 'scan' | 'asset' | 'guide';
}

export function EmptyState({ onAction }: EmptyStateProps) {
  const getEmptyMessage = () => {
    switch (onAction) {
      case 'scan':
        return {
          title: '아직 스캔 결과가 없습니다.',
          subtitle: '첫 진단을 시작하면 자동으로 분석되어 표시됩니다.',
          ctaText: '이제 첫 스캔을 시작하세요 →',
          icon: '🔍',
          steps: [
            { text: '자산 등록하기', link: '/assets' },
            { text: '스크립트 다운로드하기', link: '/scan' },
            { text: '결과 업로드하기', link: '/reports' },
          ],
        };
      case 'asset':
        return {
          title: '등록된 자산이 없습니다.',
          subtitle: '보안 진단을 시작하려면 서버/IP/도메인을 등록해주세요.',
          ctaText: '새로운 자산을 등록하기 →',
          icon: '🖥️',
          steps: [
            { text: '자산 유형 선택 (서버/네트워크/클라우드 등)', link: '/assets/new' },
            { text: '이름/IP 주소/위치 입력', link: '/assets/new' },
            { text: '태그로 그룹화하기', link: '/assets' },
          ],
        };
      case 'guide':
        return {
          title: '보안 진단 시작 가이드',
          subtitle: '5 분 만에 회사의 보안 상태를 확인하세요.',
          ctaText: '가이드로 시작하기 →',
          icon: '📚',
          steps: [
            { text: '1 단계: 자산 선택', link: '/assets' },
            { text: '2 단계: 진단 스크립트 다운로드', link: '/scan' },
            { text: '3 단계: 서버에서 실행 및 결과 업로드', link: '/reports' },
          ],
        };
      default:
        return {
          title: '사용자 정보 없음',
          subtitle: '개인 설정은 다음 메뉴에서 확인해주세요.',
          ctaText: '설정으로 가기 →',
          icon: '⚙️',
          steps: [
            { text: '프로필 설정', link: '/profile' },
            { text: '이메일 알림 관리', link: '/settings/notifications' },
          ],
        };
    }
  };

  const message = getEmptyMessage();

  return (
    <div className="break-keep border border-[#e5e7eb] bg-white p-12 text-center">
      {/* 큰 아이콘 */}
      <div className="mb-6 text-4xl opacity-50 grayscale" title={message.icon}>
        {message.icon}
      </div>

      {/* 제목 */}
      <h2 className="mb-3 text-xl font-medium tracking-[-0.02em] text-[#1a1a1a]">{message.title}</h2>

      {/* 서브제목 */}
      <p className="mx-auto mb-8 max-w-md text-sm leading-relaxed text-[#737373]">{message.subtitle}</p>

      {/* CTA 버튼 */}
      <Link 
        href={onAction === 'scan' ? '/assets/new' : onAction === 'asset' ? '/assets/new' : '/manual'}
        className="inline-flex items-center border border-[#03c75a] bg-[#03c75a] px-8 py-3 text-sm font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#03c75a]"
      >
        {message.ctaText}
      </Link>

      {/* 단계 가이드 */}
      <div className="mx-auto mt-12 max-w-lg space-y-4 text-left">
        <div className="flex items-start space-x-3">
          <span className="pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#888888]">STEP</span>
          <div className="flex-1 space-y-2 border border-[#e5e7eb] p-4">
            {message.steps.map((step, index) => (
              <Link
                key={index}
                href={step.link}
                className="flex items-center space-x-2 text-sm text-[#666666] transition-colors duration-300 hover:text-[#03c75a]"
              >
                <span className="font-mono text-xs text-[#929292]">→</span>
                <span>{step.text}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
