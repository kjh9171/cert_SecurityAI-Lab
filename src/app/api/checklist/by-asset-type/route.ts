// ============================================================
// 자산 유형별 보안 점검 항목 조회 API
//
// 특정 자산 유형(OS, DB, WEB/WAS 등)에 해당하는 보안 점검 항목
// 목록을 DB(ScanScript → ScriptCheckItem)에서 조회하여 반환합니다.
// 점검 항목은 카테고리별로 그룹화되어 프론트엔드에서 바로 사용 가능합니다.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

/**
 * 유효한 자산 유형 목록 (DB 시드 데이터와 일치)
 */
const VALID_ASSET_TYPES = ['SERVER', 'NETWORK', 'DATABASE', 'WEB', 'CLOUD', 'ENDPOINT', 'LINUX', 'WINDOWS'];

/**
 * GET /api/checklist/by-asset-type?assetType=SERVER
 *
 * 특정 자산 유형의 보안 점검 항목을 조회합니다.
 * 
 * @param assetType - 자산 유형 (기본값: SERVER)
 * @returns 카테고리별로 그룹화된 점검 항목 목록
 */
export async function GET(request: NextRequest) {
  // 1. 사용자 인증 확인
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  let assetType = searchParams.get('assetType') || 'SERVER';

  // 2. 유효하지 않은 자산 유형은 기본값 SERVER로 대체
  if (!VALID_ASSET_TYPES.includes(assetType)) {
    assetType = 'SERVER';
  }

  try {
    // 3. 해당 자산 유형의 ScanScript 조회 (isActive=true인 것만)
    const scripts = await prisma.scanScript.findMany({
      where: { 
        assetType: assetType,
        isActive: true 
      },
      select: { id: true, fileName: true, description: true, version: true },
      orderBy: { createdAt: 'desc' },
    });

    if (scripts.length === 0) {
      return NextResponse.json({ 
        success: true, 
        assetType, 
        checklistItems: [],
        scripts: [],
      });
    }

    // 4. 모든 ScriptCheckItem 조회 (스크립트 ID 기준)
    const scriptIds = scripts.map(s => s.id);
    const checkItems = await prisma.scriptCheckItem.findMany({
      where: { 
        scriptId: { in: scriptIds },
        isActive: true 
      },
      select: {
        id: true,
        category: true,
        checkName: true,
        description: true,
        command: true,
        expectedResult: true,
        severity: true,
        remediation: true,
        order: true,
      },
      orderBy: { order: 'asc' },
    });

    // 5. 카테고리별로 그룹화
    const categoryMap = new Map<string, Array<{
      id: string;
      checkName: string;
      description: string | null;
      command: string | null;
      expectedResult: string | null;
      severity: string;
      remediation: string | null;
      order: number;
    }>>();

    for (const item of checkItems) {
      const category = item.category || '일반';
      if (!categoryMap.has(category)) {
        categoryMap.set(category, []);
      }
      categoryMap.get(category)!.push({
        id: item.id,
        checkName: item.checkName,
        description: item.description,
        command: item.command,
        expectedResult: item.expectedResult,
        severity: item.severity,
        remediation: item.remediation,
        order: item.order,
      });
    }

    // 6. Map을 정렬된 배열로 변환하여 반환
    const groupedItems = Array.from(categoryMap.entries())
      .map(([category, items]) => ({
        category,
        items,
      }))
      .sort((a, b) => a.category.localeCompare(b.category));

    return NextResponse.json({
      success: true,
      assetType,
      scripts: scripts.map(s => ({
        id: s.id,
        fileName: s.fileName,
        description: s.description,
        version: s.version,
      })),
      checklistItems: groupedItems,
      totalItems: checkItems.length,
    });

  } catch (error) {
    console.error('[Checklist By AssetType Error]:', error);
    return NextResponse.json({ 
      success: false, 
      message: '점검 항목 조회 중 서버 오류가 발생했습니다.' 
    }, { status: 500 });
  }
}
