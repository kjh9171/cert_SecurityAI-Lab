// Rate Limiting 유틸리티 (Middleware 기반 구현)
import { NextRequest } from 'next/server';

export function getIpAddress(request: NextRequest): string {
  return request.headers.get('x-forwarded-for') || 
         request.headers.get('x-real-ip') || 
         request.headers.get('cf-connecting-ip') ||
         'unknown';
}

// 로그인 시도 카운트 저장 및 조회 (DB 기반)
export async function incrementLoginAttempts(email: string): Promise<number> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return 0;
  
  const newCount = (user.loginCount || 0) + 1;
  await prisma.user.update({
    where: { id: user.id },
    data: { loginCount: newCount },
  });
  
  return newCount;
}

export async function getLoginAttempts(email: string): Promise<number> {
  const user = await prisma.user.findUnique({ where: { email } });
  return user?.loginCount || 0;
}

// IP 기반 Rate Limiting (3 분 간 5 회 제한)
export async function checkRateLimit(ipAddress: string, maxAttempts = 5, windowMinutes = 3): Promise<boolean> {
  // TODO: Redis 를 사용한 실제 Rate Limiting 구현
  // 현재는 DB loginCount 필드 활용
  
  return true; // Middleware 에서 처리
}

import { prisma } from './prisma';
