// ============================================================
// 보안 점검 항목 자동 생성 API (진단 결과 기반 매핑)
//
// 서버 진단(ScanUpload)의 분석 결과(findings)를 ScriptCheckItem
// 점검 항목과 매핑하여 각 항목의 PASS/FAIL/NA 결과를 자동으로
// 생성합니다.
//
// POST /api/checklist/auto-populate
//   Body: { scanUploadId: string, assetType: string }
//   Returns: { success, items: CategoryGrouped[], mappingStats }
// ============================================================

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

/**
 * 자산 유형별 ScriptCheckItem을 조회하고,
 * ScanUpload의 findings와 매핑하여 결과를 반환합니다.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const { scanUploadId, assetType = 'SERVER' } = await req.json();
    if (!scanUploadId) {
      return NextResponse.json({ message: 'scanUploadId가 필요합니다.' }, { status: 400 });
    }

    // 1. ScanUpload + findings 조회
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: scanUploadId, userId: session.user.id },
    });
    if (!scanUpload) {
      return NextResponse.json({ message: '스캔 정보를 찾을 수 없습니다.' }, { status: 404 });
    }

    const findings: Array<{ title?: string; description?: string; severity?: string; recommendation?: string }> =
      scanUpload.findings ? JSON.parse(scanUpload.findings) : [];

    // 2. ScriptCheckItem 조회 (해당 자산 유형의 활성화된 항목)
    const scripts = await prisma.scanScript.findMany({
      where: { assetType, isActive: true },
      select: { id: true },
    });

    const scriptIds = scripts.map((s) => s.id);
    const checkItems = await prisma.scriptCheckItem.findMany({
      where: { scriptId: { in: scriptIds }, isActive: true },
      select: {
        id: true,
        category: true,
        checkName: true,
        description: true,
        severity: true,
        remediation: true,
        order: true,
      },
      orderBy: { order: 'asc' },
    });

    if (checkItems.length === 0) {
      return NextResponse.json({
        success: true,
        items: [],
        mappingStats: { total: 0, matched: 0, unmatched: 0, findingsCount: findings.length },
        message: `${assetType} 유형에 등록된 점검 항목이 없습니다.`,
      });
    }

    // 3. VulnISMSMapping 조회하여 구조적 매핑 정보 로드
    const vulnMappings = await prisma.vulnISMSMapping.findMany({
      select: { vulnType: true, checkId: true, impactLevel: true },
    });

    // checkId → 매핑 인덱스
    const mappingByCheckId = new Map<string, Array<{ vulnType: string; impactLevel: string }>>();
    for (const m of vulnMappings) {
      if (!mappingByCheckId.has(m.checkId)) mappingByCheckId.set(m.checkId, []);
      mappingByCheckId.get(m.checkId)!.push({ vulnType: m.vulnType, impactLevel: m.impactLevel });
    }

    // 4. 각 checkItem에 대해 finding 매칭 수행
    // 매칭 전략:
    //   a) VulnISMSMapping의 vulnType이 finding title/description에 포함
    //   b) finding title/description 키워드가 checkName에 포함
    //   c) finding title/description 키워드가 description에 포함

    interface AutoPopulatedItem {
      id: string;
      category: string;
      checkName: string;
      description: string | null;
      severity: string;
      remediation: string | null;
      order: number;
      result: 'PASS' | 'FAIL' | 'NA' | null;
      matchedFinding?: string;
    }

    const autoPopulated: AutoPopulatedItem[] = [];
    let matchedCount = 0;
    let naCount = 0;

    for (const item of checkItems) {
      const itemMappings = mappingByCheckId.get(item.id) || [];
      const itemKeywords = [
        item.checkName.toLowerCase(),
        ...(item.description || '').toLowerCase().split(/\s+/).filter((w) => w.length > 1),
        ...itemMappings.map((m) => m.vulnType.toLowerCase()),
      ];

      // finding 매칭: checkItem에 매핑된 vulnType이 finding title/desc에 포함되는지
      let matchedFinding: (typeof findings)[0] | null = null;

      // 우선: VulnISMSMapping의 vulnType으로 매칭
      for (const finding of findings) {
        const findingText = `${finding.title || ''} ${finding.description || ''}`.toLowerCase();
        for (const keyword of itemKeywords) {
          if (keyword.length > 2 && findingText.includes(keyword)) {
            matchedFinding = finding;
            break;
          }
        }
        if (matchedFinding) break;
      }

      // 차선: checkName의 주요 단어로 finding 검색
      if (!matchedFinding) {
        const nameWords = item.checkName
          .toLowerCase()
          .replace(/[^가-힣a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 1 && !['설정', '여부', '관리', '점검'].includes(w));

        for (const finding of findings) {
          const findingText = `${finding.title || ''} ${finding.description || ''}`.toLowerCase();
          const matchCount = nameWords.filter((w) => findingText.includes(w)).length;
          if (nameWords.length > 0 && matchCount >= Math.ceil(nameWords.length * 0.5)) {
            matchedFinding = finding;
            break;
          }
        }
      }

      if (matchedFinding) {
        // 매칭된 finding의 severity에 따라 FAIL or PASS
        // severity가 높을수록 FAIL 가능성 높음
        const findingSev = (matchedFinding.severity || 'medium').toLowerCase();
        // critical/high → FAIL, low → ambiguous (키워드 확인), medium → 상황에 따라
        if (findingSev === 'critical' || findingSev === 'high') {
          autoPopulated.push({ ...item, result: 'FAIL', matchedFinding: matchedFinding.title });
          matchedCount++;
        } else if (findingSev === 'medium') {
          // 중간 위험도는 item 자체 severity와 함께 판단
          const itemSev = item.severity?.toLowerCase() || 'medium';
          autoPopulated.push({
            ...item,
            result: itemSev === 'critical' || itemSev === 'high' ? 'FAIL' : 'PASS',
            matchedFinding: matchedFinding.title,
          });
          matchedCount++;
        } else {
          autoPopulated.push({ ...item, result: 'PASS', matchedFinding: matchedFinding.title });
          matchedCount++;
        }
      } else {
        // 매칭 실패 → 일단 미점검 (null)으로 처리
        autoPopulated.push({ ...item, result: null });
        naCount++;
      }
    }

    // 5. 카테고리별 그룹화
    const categoryMap = new Map<string, AutoPopulatedItem[]>();
    for (const item of autoPopulated) {
      const cat = item.category || '일반';
      if (!categoryMap.has(cat)) categoryMap.set(cat, []);
      categoryMap.get(cat)!.push(item);
    }

    const groupedItems = Array.from(categoryMap.entries())
      .map(([category, items]) => ({ category, items }))
      .sort((a, b) => a.category.localeCompare(b.category));

    return NextResponse.json({
      success: true,
      assetType,
      items: groupedItems,
      mappingStats: {
        total: checkItems.length,
        matched: matchedCount,
        unmatched: naCount,
        findingsCount: findings.length,
      },
      message: matchedCount > 0
        ? `${matchedCount}개 항목이 진단 결과와 매핑되었습니다.`
        : '진단 결과와 매핑된 점검 항목이 없습니다.',
    });
  } catch (error) {
    console.error('[AutoPopulate Error]:', error);
    return NextResponse.json({
      success: false,
      message: '자동 매핑 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
