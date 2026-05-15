// 기존 문의용 더미 사용자 정리 스크립트
// 실행: npx tsx scripts/cleanup-inquiry-users.ts

import { prisma } from '../src/lib/prisma';

async function cleanupInquiryUsers() {
  console.log('=== 문의용 더미 사용자 정리 시작 ===\n');

  // 1. hashedPassword가 null인 사용자 조회 (문의용 더미)
  const dummyUsers = await prisma.user.findMany({
    where: {
      hashedPassword: null,
      email: { not: 'inquiry@anonymous.local' },
    },
    include: {
      boards: true,
    },
  });

  console.log(`찾은 더미 사용자: ${dummyUsers.length}명`);

  if (dummyUsers.length === 0) {
    console.log('정리할 더미 사용자가 없습니다.');
    return;
  }

  // 2. 익명 사용자 확인/생성
  let anonymousUser = await prisma.user.findUnique({
    where: { email: 'inquiry@anonymous.local' },
  });

  if (!anonymousUser) {
    anonymousUser = await prisma.user.create({
      data: {
        name: '문의 사용자',
        email: 'inquiry@anonymous.local',
        status: 'INACTIVE',
        isActive: false,
        hashedPassword: null,
      },
    });
    console.log('익명 사용자 생성 완료');
  }

  // 3. 더미 사용자의 Board를 익명 사용자로 이전
  let boardsMoved = 0;
  for (const user of dummyUsers) {
    if (user.boards.length > 0) {
      await prisma.board.updateMany({
        where: { userId: user.id },
        data: { userId: anonymousUser.id },
      });
      boardsMoved += user.boards.length;
      console.log(`  ${user.email} (${user.name})의 문의 ${user.boards.length}건 이전`);
    }
  }

  console.log(`\n총 ${boardsMoved}건의 문의 이전 완료`);

  // 4. 더미 사용자 삭제 (Board 이전 후)
  let deletedCount = 0;
  for (const user of dummyUsers) {
    try {
      await prisma.user.delete({ where: { id: user.id } });
      deletedCount++;
    } catch (error) {
      console.error(`  ${user.email} 삭제 실패:`, error);
    }
  }

  console.log(`\n${deletedCount}명의 더미 사용자 삭제 완료`);
  console.log('\n=== 정리 완료 ===');
}

cleanupInquiryUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
