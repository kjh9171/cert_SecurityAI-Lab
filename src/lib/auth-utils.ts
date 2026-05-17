/**
 * 인증/인가 헬퍼 함수
 * 세션 기반 사용자 정보 조회 및 권한 확인
 */

import { auth } from './auth';
import { prisma } from './prisma';

/**
 * 현재 인증된 사용자 정보 조회
 */
export async function getCurrentUser() {
  const session = await auth();
  
  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      planType: true,
      isActive: true,
    }
  });

  return user;
}

/**
 * 관리자 권한 확인
 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  
  if (!user) {
    throw new Error('인증이 필요합니다.');
  }

  if (user.role !== 'ADMIN') {
    throw new Error('관리자 권한이 필요합니다.');
  }

  return user;
}

/**
 * 인증된 사용자 확인 (로그인 필요)
 */
export async function requireAuth() {
  const user = await getCurrentUser();
  
  if (!user) {
    throw new Error('인증이 필요합니다.');
  }

  if (!user.isActive) {
    throw new Error('비활성화된 계정입니다.');
  }

  return user;
}

/**
 * 역할 기반 접근 제어
 */
export function hasRole(userRole: string, requiredRoles: string[]): boolean {
  return requiredRoles.includes(userRole);
}

