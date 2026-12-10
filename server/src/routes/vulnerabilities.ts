import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { meetsPlan } from '../lib/plan-guard.js';
import { logActivity } from '../lib/activity.js';
import { sanitizeObject, sanitizeText } from '../lib/sanitize.js';
import { requireSession } from '../middleware/auth.js';

const vulnerabilities = new Hono();

vulnerabilities.use('*', requireSession);

// PATCH /api/vulnerabilities/remediation
vulnerabilities.patch('/remediation', async (c) => {
  try {
    const user = c.get('user');

    if (!meetsPlan(user.plan, 'PRO')) {
      return c.json({ message: 'Pro 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
    }

    const body = await c.req.json();
    const sanitizedBody = sanitizeObject(body);
    const { vulnerabilityId, remediationStatus, remediationNote } = sanitizedBody;

    if (!vulnerabilityId || !remediationStatus) {
      return c.json({ message: '필수 항목이 누락되었습니다.' }, 400);
    }

    const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'ACCEPTED_RISK', 'MITIGATED'];
    if (!validStatuses.includes(remediationStatus)) {
      return c.json({ message: '유효하지 않은 조치 상태입니다.' }, 400);
    }

    // Verify vulnerability exists and user has access
    const vulnerability = await prisma.vulnerability.findUnique({
      where: { id: vulnerabilityId },
    });

    if (!vulnerability) {
      return c.json({ message: '취약점을 찾을 수 없습니다.' }, 404);
    }

    // Check if user owns this vulnerability (through scan upload)
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: vulnerability.scanUploadId },
      select: { userId: true },
    });

    if (!scanUpload || (scanUpload.userId !== user.id && user.role !== 'ADMIN')) {
      return c.json({ message: '권한이 없습니다.' }, 403);
    }

    const updateData: Record<string, unknown> = {
      remediationStatus,
      remediationNote: sanitizeText(remediationNote) || null,
    };

    // Set remediatedAt and remediatedBy when status changes to COMPLETED
    if (remediationStatus === 'COMPLETED') {
      updateData.remediatedAt = new Date();
      updateData.remediatedBy = user.name || user.email;
    }

    const updatedVulnerability = await prisma.vulnerability.update({
      where: { id: vulnerabilityId },
      data: updateData,
    });

    await logActivity({
      userId: user.id,
      type: 'ADMIN_ACTION',
      action: '취약점 조치 상태 변경',
      target: `${vulnerability.title} (${vulnerabilityId}) -> ${remediationStatus}`,
    });

    return c.json({ vulnerability: updatedVulnerability });
  } catch (error) {
    console.error('[Vulnerability Remediation Error]', error);
    return c.json({ message: '조치 상태 업데이트 중 오류가 발생했습니다.' }, 500);
  }
});

// GET /api/vulnerabilities/remediation
vulnerabilities.get('/remediation', async (c) => {
  try {
    const user = c.get('user');

    if (!meetsPlan(user.plan, 'PRO')) {
      return c.json({ message: 'Pro 플랜 이상에서만 이용 가능한 기능입니다.' }, 403);
    }

    const scanUploadId = c.req.query('scanUploadId');
    const remediationStatus = c.req.query('remediationStatus');

    if (!scanUploadId) {
      return c.json({ message: 'scanUploadId가 필요합니다.' }, 400);
    }

    // Verify user owns the scan upload
    const scanUpload = await prisma.scanUpload.findUnique({
      where: { id: scanUploadId },
      select: { userId: true },
    });

    if (!scanUpload || (scanUpload.userId !== user.id && user.role !== 'ADMIN')) {
      return c.json({ message: '권한이 없습니다.' }, 403);
    }

    const where: Record<string, unknown> = { scanUploadId };
    if (remediationStatus) {
      where.remediationStatus = remediationStatus;
    }

    const vulnerabilities = await prisma.vulnerability.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return c.json({ vulnerabilities });
  } catch (error) {
    console.error('[Vulnerability Remediation GET Error]', error);
    return c.json({ message: '조치 상태 조회 중 오류가 발생했습니다.' }, 500);
  }
});

export default vulnerabilities;
