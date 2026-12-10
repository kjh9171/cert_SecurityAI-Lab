import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { checkDiagnosticLimit } from '../lib/plan-guard.js';
import { logActivity } from '../lib/activity.js';
// ============================================================
// 통합 취약점 진단 결과 보고서 생성 서비스 임포트
// 진단 데이터를 기반으로 보안 점수, 취약점 분포, ISMS-P 매핑,
// 우선 조치 권고사항이 포함된 통합 보고서를 생성합니다.
// ============================================================
import { generateUnifiedReport } from '../lib/report-generator.js';
import { extractOSInfo } from '../lib/cve-analyzer.js';
import { analyzeScanContent } from '../lib/ai.js';
import { requireSession } from '../middleware/auth.js';

const diagnostics = new Hono();

diagnostics.use('*', requireSession);

diagnostics.get('/', async (c) => {
  const user = c.get('user');

  const id = c.req.query('id');
  const assetId = c.req.query('assetId');

  try {
    // SessionUser 에는 company 가 없어 DB 에서 조회 (MANAGER 범위 필터에만 사용)
    const userCompany = user.role === 'MANAGER'
      ? (await prisma.user.findUnique({
          where: { id: user.id },
          select: { company: true },
        }))?.company ?? null
      : null;

    if (id) {
      let diagnosticWhere: Prisma.DiagnosticWhereUniqueInput = { id, userId: user.id };

      if (user.role === 'ADMIN') {
        diagnosticWhere = { id };
      } else if (user.role === 'MANAGER' && userCompany) {
        const companyUsers = await prisma.user.findMany({
          where: { company: userCompany },
          select: { id: true },
        });
        diagnosticWhere = { id, userId: { in: companyUsers.map(u => u.id) } };
      }

      const diagnostic = await prisma.diagnostic.findUnique({
        where: diagnosticWhere,
        include: {
          asset: { select: { name: true, type: true, address: true, os: true } },
          evaluations: { orderBy: { createdAt: 'desc' } },
        },
      });
      if (!diagnostic) {
        return c.json({ message: '진단을 찾을 수 없습니다.' }, 404);
      }

      // ============================================================
      // 취약점 진단 결과 데이터 파싱
      // DB에 JSON 문자열로 저장된 vulnerabilities 필드를 파싱합니다.
      // ============================================================
      const parsedVulns = diagnostic.vulnerabilities
        ? JSON.parse(diagnostic.vulnerabilities)
        : [];

      // ============================================================
      // 통합 취약점 진단 결과(평가) 보고서 생성
      // generateUnifiedReport()를 통해 보안 점수, 취약점 분포,
      // ISMS-P 통제항목 매핑, 우선 조치 권고사항을 자동 생성합니다.
      // ============================================================
      const unifiedReport = await generateUnifiedReport({
        diagnosticId: id,
        targetName: diagnostic.asset?.name || diagnostic.hostname || diagnostic.ipAddress,
        assetType: diagnostic.asset?.type || 'SERVER',
        assetAddress: diagnostic.asset?.address || diagnostic.ipAddress,
      });

      // Parse JSON fields for the response
      return c.json({
        diagnostic: {
          ...diagnostic,
          osInfo: diagnostic.osInfo ? JSON.parse(diagnostic.osInfo) : null,
          openPorts: diagnostic.openPorts ? JSON.parse(diagnostic.openPorts) : null,
          services: diagnostic.services ? JSON.parse(diagnostic.services) : null,
          vulnerabilities: parsedVulns,
        },
        // ============================================================
        // 통합 보고서 응답에 포함
        // 프론트엔드에서 별도 API 호출 없이 바로 사용 가능
        // ============================================================
        unifiedReport,
      });
    }

    let userIdFilter: Prisma.DiagnosticWhereInput = { userId: user.id };

    if (user.role === 'ADMIN') {
      userIdFilter = {};
    } else if (user.role === 'MANAGER' && userCompany) {
      const companyUsers = await prisma.user.findMany({
        where: { company: userCompany },
        select: { id: true },
      });
      userIdFilter = { userId: { in: companyUsers.map(u => u.id) } };
    }

    const where: Prisma.DiagnosticWhereInput = userIdFilter;
    if (assetId) where.assetId = assetId;

    const diagnosticList = await prisma.diagnostic.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        asset: { select: { name: true, type: true, address: true } },
        _count: { select: { evaluations: true } },
      },
    });

    return c.json({ diagnostics: diagnosticList });
  } catch (error) {
    return c.json({
      message: '조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

diagnostics.post('/', async (c) => {
  const user = c.get('user');

  const limitCheck = await checkDiagnosticLimit(user.id);
  if (!limitCheck.allowed) {
    return c.json({
      message: limitCheck.reason || '이용 가능한 진단 횟수를 초과했습니다.',
      upgrade: true,
    }, 403);
  }

  try {
    const body = await c.req.json();
    const {
      assetId, ipAddress, hostname, osInfo, openPorts, services,
      vulnerabilities, status, startedAt, completedAt,
    } = body;

    if (!ipAddress) {
      return c.json({ message: 'IP 주소는 필수입니다.' }, 400);
    }

    const diagnostic = await prisma.diagnostic.create({
      data: {
        userId: user.id,
        assetId: assetId || null,
        ipAddress,
        hostname: hostname || null,
        osInfo: osInfo || null,
        openPorts: openPorts ? JSON.stringify(openPorts) : null,
        services: services ? JSON.stringify(services) : null,
        vulnerabilities: vulnerabilities ? JSON.stringify(vulnerabilities) : null,
        status: status || 'PENDING',
        startedAt: startedAt ? new Date(startedAt) : null,
        completedAt: completedAt ? new Date(completedAt) : null,
      },
    });

    // 활동 로그 기록
    await logActivity({
      userId: user.id,
      type: 'SCAN_ANALYZE',
      action: '서버 진단 생성',
      target: `IP: ${ipAddress}${hostname ? ` (${hostname})` : ''}`,
    });

    return c.json({ diagnostic }, 201);
  } catch (error) {
    return c.json({
      message: '진단 생성 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

diagnostics.patch('/', async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return c.json({ message: 'ID가 필요합니다.' }, 400);
    }

    // Stringify JSON fields
    const data: Prisma.DiagnosticUpdateInput = {};
    if (updateData.ipAddress) data.ipAddress = updateData.ipAddress;
    if (updateData.hostname) data.hostname = updateData.hostname;
    if (updateData.osInfo) data.osInfo = updateData.osInfo;
    if (updateData.openPorts) data.openPorts = JSON.stringify(updateData.openPorts);
    if (updateData.services) data.services = JSON.stringify(updateData.services);
    if (updateData.vulnerabilities) data.vulnerabilities = JSON.stringify(updateData.vulnerabilities);
    if (updateData.status) data.status = updateData.status;
    if (updateData.startedAt) data.startedAt = new Date(updateData.startedAt);
    if (updateData.completedAt) data.completedAt = new Date(updateData.completedAt);

    const diagnostic = await prisma.diagnostic.update({
      where: { id, userId: user.id },
      data,
    });

    return c.json({ diagnostic });
  } catch (error) {
    return c.json({
      message: '수정 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

diagnostics.delete('/', async (c) => {
  const user = c.get('user');

  const id = c.req.query('id');
  if (!id) {
    return c.json({ message: 'ID가 필요합니다.' }, 400);
  }

  try {
    await prisma.diagnostic.delete({ where: { id, userId: user.id } });
    return c.json({ success: true });
  } catch (error) {
    return c.json({
      message: '삭제 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

diagnostics.get('/:id/status', async (c) => {
  const user = c.get('user');

  const id = c.req.param('id');

  try {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id, userId: user.id },
      select: {
        id: true,
        status: true,
        startedAt: true,
        completedAt: true,
        createdAt: true,
        _count: { select: { evaluations: true } },
      },
    });

    if (!diagnostic) {
      return c.json({ message: '진단을 찾을 수 없습니다.' }, 404);
    }

    return c.json({
      id: diagnostic.id,
      status: diagnostic.status,
      createdAt: diagnostic.createdAt,
      startedAt: diagnostic.startedAt,
      completedAt: diagnostic.completedAt,
      evaluationCount: diagnostic._count.evaluations,
    });
  } catch (error) {
    console.error('[Diagnostic Status Error]', error);
    return c.json({
      message: '상태 조회 중 오류가 발생했습니다.',
    }, 500);
  }
});

diagnostics.post('/:id/analyze', async (c) => {
  const user = c.get('user');

  const id = c.req.param('id');

  try {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id, userId: user.id },
      select: { id: true, status: true, vulnerabilities: true, ipAddress: true },
    });
    if (!diagnostic) {
      return c.json({ message: '진단을 찾을 수 없습니다.' }, 404);
    }

    // Update status to analyzing
    await prisma.diagnostic.update({
      where: { id },
      data: { status: 'RUNNING' },
    });

    // Run AI analysis
    // Wrap the stored vulnerabilities array in a diagnostic-result envelope
    // so basicAnalyze() can digest it even without Gemini (array starts with [,
    // not {, so it would otherwise fall through to TXT parsing and fail)
    const vulnArray = diagnostic.vulnerabilities || '[]';
    let analysisInput: string;
    try {
      const parsed = JSON.parse(vulnArray);
      analysisInput = JSON.stringify({ findings: Array.isArray(parsed) ? parsed : [] });
    } catch {
      analysisInput = vulnArray;
    }
    const analysisResult = await analyzeScanContent(analysisInput, `diagnostic_${id}.json`);

    // Update diagnostic with analysis results
    await prisma.diagnostic.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    // Auto-trigger gap analysis
    try {
      await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3001'}/api/gap-analysis/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnosticId: id }),
      });
    } catch {
      console.warn('[Analyze] Gap analysis trigger failed (non-blocking)');
    }

    return c.json({
      success: true,
      analysis: analysisResult,
      message: 'AI 분석이 완료되었습니다.',
    });
  } catch (error) {
    console.error('[Diagnostic Analyze Error]', error);
    // Mark as failed
    await prisma.diagnostic.update({
      where: { id },
      data: { status: 'FAILED' },
    }).catch(() => {});
    return c.json({
      message: 'AI 분석 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

diagnostics.post('/:id/upload', async (c) => {
  const user = c.get('user');

  const id = c.req.param('id');

  try {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id, userId: user.id },
    });
    if (!diagnostic) {
      return c.json({ message: '진단을 찾을 수 없습니다.' }, 404);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return c.json({ message: '파일이 필요합니다.' }, 400);
    }

    // Validate file type
    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt') && !file.name.endsWith('.log')) {
      return c.json({ message: 'JSON, TXT, LOG 파일만 업로드 가능합니다.' }, 415);
    }

    // Read file content (원본 파일은 저장하지 않는다 — Vercel 서버리스는 쓰기 가능한
    // 영구 파일 시스템이 없고, 파싱 결과는 Diagnostic 레코드에 저장된다.)
    const fileContent = await file.text();

    // Extract OS info from file content
    const osInfo = extractOSInfo(fileContent);

    // Try to parse JSON to extract vulnerabilities
    let vulnerabilities: Array<Record<string, unknown>> = [];
    let vulnCount = 0;
    let criticalCount = 0;
    const highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;

    // Extract hostname from file content for diagnostic record
    let hostname = '';
    const hnMatch = fileContent.match(/hostname[\s:]+([^\s]+)/i) ||
                    fileContent.match(/호스트명[\s:]+(.+)/);
    if (hnMatch) hostname = hnMatch[1].trim();

    try {
      const parsed = JSON.parse(fileContent);
      const checks = parsed.checks || parsed.findings || [];
      if (Array.isArray(checks)) {
        vulnerabilities = checks.map((chk: Record<string, unknown>) => ({
          id: chk.id || chk.check_id || '',
          title: chk.title || chk.name || '',
          category: chk.category || '',
          description: chk.description || chk.evidence || '',
          result: chk.result || chk.status || 'WARNING',
          severity: chk.severity || 'MEDIUM',
          current_value: chk.current_value || '',
          expected_value: chk.expected_value || '',
          evidence: chk.evidence || '',
          recommendation: chk.recommendation || '',
          isms_p_mapping: chk.isms_p_mapping || chk.isms_controls || [],
        }));
        vulnCount = vulnerabilities.length;

        for (const v of vulnerabilities) {
          const sev = (v.severity as string)?.toUpperCase() || 'MEDIUM';
          if (sev === 'CRITICAL' || sev === 'HIGH') criticalCount++;
          else if (sev === 'MEDIUM') mediumCount++;
          else lowCount++;
        }
      }
    } catch {
      // If not valid JSON, treat file content as raw text
      vulnerabilities = [];
    }

    // Update diagnostic record with osInfo and hostname
    const updateData: Prisma.DiagnosticUpdateInput = {
      status: 'COMPLETED',
      vulnerabilities: JSON.stringify(vulnerabilities),
      osInfo: JSON.stringify(osInfo),
      completedAt: new Date(),
    };
    if (hostname) updateData.hostname = hostname;

    await prisma.diagnostic.update({
      where: { id },
      data: updateData,
    });

    return c.json({
      success: true,
      diagnosticId: id,
      vulnCount,
      critical: criticalCount,
      high: highCount,
      medium: mediumCount,
      low: lowCount,
      osInfo,
      message: `${file.name} 업로드 완료 (${vulnCount}개 취약점 발견)`,
    });
  } catch (error) {
    console.error('[Diagnostic Upload Error]', error);
    return c.json({
      message: '업로드 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

export default diagnostics;
