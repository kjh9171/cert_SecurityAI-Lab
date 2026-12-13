import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import { prisma } from '../lib/prisma.js';
import { readNextAuthSession } from '../lib/nextauth-bridge.js';
import { SESSION_COOKIE, isPasswordStale, toSessionUser, verifySession } from '../lib/session.js';
import { requireSession } from '../middleware/auth.js';

const checklist = new Hono();

/**
 * Source `GET /api/checklist` reads the session but allows anonymous access
 * (returns real data with no user filter), so a session is optional here.
 */
const optionalSession = createMiddleware(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const claims = await verifySession(token);
    if (claims) {
      const current = await prisma.user.findUnique({ where: { id: claims.id }, select: { password: true } });
      if (current && !isPasswordStale(claims, current.password)) {
        c.set('user', toSessionUser(claims));
        return next();
      }
    }
  }

  const bridged = await readNextAuthSession(c);
  if (bridged) {
    c.set('user', bridged.user);
  }

  return next();
});

type ChecklistStep = {
  id: string;
  stepIndex: number;
  description: string;
  completed: boolean;
};

type ChecklistGroup = {
  vulnerabilityId: string;
  title: string;
  severity: string;
  steps: ChecklistStep[];
};

// GET /api/checklist
checklist.get('/', optionalSession, async (c) => {
  try {
    // 인증 사용자 기준으로 조회하되, 공개 접근 시에도 빈 실데이터 반환(목업 제거)
    const userId = c.get('user')?.id;

    const rows = await prisma.checklist.findMany({
      orderBy: [{ vulnerabilityId: 'asc' }, { stepIndex: 'asc' }],
    });

    if (rows.length === 0) {
      return c.json({ checklists: [] as ChecklistGroup[] });
    }

    const vulnIds = Array.from(new Set(rows.map((r) => r.vulnerabilityId)));
    let vulnerabilities: { id: string; title: string; severity: string }[] = [];
    if (userId) {
      const userScanUploads = await prisma.scanUpload.findMany({
        where: { userId },
        select: { id: true },
      });
      const scanUploadIds = userScanUploads.map((s) => s.id);
      vulnerabilities = scanUploadIds.length
        ? await prisma.vulnerability.findMany({
            where: { id: { in: vulnIds }, scanUploadId: { in: scanUploadIds } },
            select: { id: true, title: true, severity: true },
          })
        : [];
    } else {
      vulnerabilities = await prisma.vulnerability.findMany({
        where: { id: { in: vulnIds } },
        select: { id: true, title: true, severity: true },
      });
    }

    const vulnMap = new Map(vulnerabilities.map((v) => [v.id, v]));

    const grouped = new Map<string, ChecklistGroup>();
    for (const row of rows) {
      const vuln = vulnMap.get(row.vulnerabilityId);
      // 사용자 세션이 있는 경우 본인 스캔의 취약점 체크리스트만 노출
      if (userId && !vuln) continue;

      if (!grouped.has(row.vulnerabilityId)) {
        grouped.set(row.vulnerabilityId, {
          vulnerabilityId: row.vulnerabilityId,
          title: vuln?.title || `취약점 조치 체크리스트 (${row.vulnerabilityId})`,
          severity: (vuln?.severity || 'medium').toLowerCase(),
          steps: [],
        });
      }
      grouped.get(row.vulnerabilityId)!.steps.push({
        id: row.id,
        stepIndex: row.stepIndex,
        description: row.description,
        completed: row.completed,
      });
    }

    return c.json({ checklists: Array.from(grouped.values()) });
  } catch {
    return c.json({ message: '체크리스트 조회 중 오류가 발생했습니다.' }, 500);
  }
});

/**
 * 유효한 자산 유형 목록 (DB 시드 데이터와 일치)
 */
const VALID_ASSET_TYPES = ['SERVER', 'NETWORK', 'DATABASE', 'WEB', 'CLOUD', 'ENDPOINT', 'LINUX', 'WINDOWS'];

// GET /api/checklist/by-asset-type?assetType=SERVER
checklist.get('/by-asset-type', requireSession, async (c) => {
  let assetType = c.req.query('assetType') || 'SERVER';

  // 유효하지 않은 자산 유형은 기본값 SERVER로 대체
  if (!VALID_ASSET_TYPES.includes(assetType)) {
    assetType = 'SERVER';
  }

  try {
    // 해당 자산 유형의 ScanScript 조회 (isActive=true인 것만)
    const scripts = await prisma.scanScript.findMany({
      where: {
        assetType: assetType,
        isActive: true,
      },
      select: { id: true, fileName: true, description: true, version: true },
      orderBy: { createdAt: 'desc' },
    });

    if (scripts.length === 0) {
      return c.json({
        success: true,
        assetType,
        checklistItems: [],
        scripts: [],
      });
    }

    // 모든 ScriptCheckItem 조회 (스크립트 ID 기준)
    const scriptIds = scripts.map((s) => s.id);
    const checkItems = await prisma.scriptCheckItem.findMany({
      where: {
        scriptId: { in: scriptIds },
        isActive: true,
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

    // 카테고리별로 그룹화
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

    // Map을 정렬된 배열로 변환하여 반환
    const groupedItems = Array.from(categoryMap.entries())
      .map(([category, items]) => ({
        category,
        items,
      }))
      .sort((a, b) => a.category.localeCompare(b.category));

    return c.json({
      success: true,
      assetType,
      scripts: scripts.map((s) => ({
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
    return c.json({
      success: false,
      message: '점검 항목 조회 중 서버 오류가 발생했습니다.',
    }, 500);
  }
});

// POST /api/checklist/save-evaluations — 보안 점검 항목 평가 저장 (Upsert)
checklist.post('/save-evaluations', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const { assetType, items } = await c.req.json() as {
      assetType: string;
      items: Array<{ itemId: string; result: 'PASS' | 'FAIL' | 'NA' | null }>;
    };

    if (!items || !Array.isArray(items)) {
      return c.json({ message: 'items 배열이 필요합니다.' }, 400);
    }

    // Upsert each evaluation
    let savedCount = 0;
    for (const item of items) {
      const questionKey = `checkitem:${item.itemId}`;

      if (item.result === null) {
        // null이면 저장된 평가 삭제
        await prisma.checklistAnswer.deleteMany({
          where: {
            userId: user.id,
            question: questionKey,
          },
        });
      } else {
        // Upsert
        await prisma.checklistAnswer.upsert({
          where: {
            userId_question: {
              userId: user.id,
              question: questionKey,
            },
          },
          update: {
            answer: item.result,
            category: assetType || null,
          },
          create: {
            userId: user.id,
            question: questionKey,
            answer: item.result,
            category: assetType || null,
          },
        });
        savedCount++;
      }
    }

    return c.json({
      success: true,
      savedCount,
      message: `${savedCount}개 항목이 저장되었습니다.`,
    });
  } catch (error) {
    console.error('[SaveEvaluations Error]:', error);
    return c.json({
      success: false,
      message: '평가 저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// GET /api/checklist/save-evaluations?assetType=SERVER — 저장된 평가 조회
checklist.get('/save-evaluations', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const assetType = c.req.query('assetType');

    // Build where clause
    const where: Record<string, unknown> = {
      userId: user.id,
      question: { startsWith: 'checkitem:' },
    };
    if (assetType) {
      where.category = assetType;
    }

    const saved = await prisma.checklistAnswer.findMany({
      where,
      select: {
        question: true,
        answer: true,
        category: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Parse response: extract itemId from question key
    const items = saved.map((entry) => ({
      itemId: entry.question.replace('checkitem:', ''),
      result: entry.answer as 'PASS' | 'FAIL' | 'NA',
      category: entry.category,
    }));

    return c.json({
      success: true,
      items,
      count: items.length,
    });
  } catch (error) {
    console.error('[LoadEvaluations Error]:', error);
    return c.json({
      success: false,
      message: '평가 조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// POST /api/checklist/auto-populate — 진단 결과 기반 점검 항목 자동 생성
checklist.post('/auto-populate', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const { scanUploadId, assetType = 'SERVER' } = await c.req.json();
    if (!scanUploadId) {
      return c.json({ message: 'scanUploadId가 필요합니다.' }, 400);
    }

    // 1. ScanUpload + findings 조회
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: scanUploadId, userId: user.id },
    });
    if (!scanUpload) {
      return c.json({ message: '스캔 정보를 찾을 수 없습니다.' }, 404);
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
      return c.json({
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

    return c.json({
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
    return c.json({
      success: false,
      message: '자동 매핑 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// PATCH /api/checklist/:vulnId/:stepIndex
checklist.patch('/:vulnId/:stepIndex', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const vulnId = c.req.param('vulnId');
    const idx = Number.parseInt(c.req.param('stepIndex'), 10);
    if (!vulnId || Number.isNaN(idx)) {
      return c.json({ message: '잘못된 요청입니다.' }, 400);
    }

    const body = await c.req.json().catch(() => ({} as { completed?: boolean }));
    const completed = Boolean(body.completed);

    // 소유권 확인: 해당 취약점이 로그인 사용자 스캔 소속인지 검증
    const vuln = await prisma.vulnerability.findUnique({
      where: { id: vulnId },
      select: { id: true, scanUploadId: true },
    });
    if (!vuln) {
      return c.json({ message: '체크리스트 항목을 찾을 수 없습니다.' }, 404);
    }
    const ownedScan = await prisma.scanUpload.findFirst({
      where: { id: vuln.scanUploadId, userId: user.id },
      select: { id: true },
    });
    if (!ownedScan) {
      return c.json({ message: '체크리스트 항목을 찾을 수 없습니다.' }, 404);
    }

    const updated = await prisma.checklist.updateMany({
      where: { vulnerabilityId: vulnId, stepIndex: idx },
      data: {
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    if (updated.count === 0) {
      return c.json({ message: '업데이트할 체크리스트 단계가 없습니다.' }, 404);
    }

    return c.json({ success: true });
  } catch {
    return c.json({ message: '업데이트 중 오류가 발생했습니다.' }, 500);
  }
});

export default checklist;
