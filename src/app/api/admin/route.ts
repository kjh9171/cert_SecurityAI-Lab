import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Plan } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendPaymentAlert } from '@/lib/telegram';
import { logActivity } from '@/lib/activity';
import { createNotification } from '@/lib/notifications';
import { adminRouteGuard } from '@/lib/permissions';
import bcrypt from 'bcryptjs';
import { PLAN_PRICES_USD } from '@/lib/pricing';

export async function GET(req: Request) {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const { searchParams } = new URL(req.url);
    const tab = searchParams.get('tab') || 'users';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '50')));
    const skip = (page - 1) * pageSize;

    const totalUsers = await prisma.user.count({
      where: {
        NOT: {
          email: {
            startsWith: 'guest_',
          },
        },
      },
    });
     const freeUsers = await prisma.user.count({
       where: {
         plan: 'FREE',
         NOT: { email: { startsWith: 'guest_' } },
       },
     });
     const proUsers = await prisma.user.count({
       where: {
         plan: 'PRO',
         NOT: { email: { startsWith: 'guest_' } },
       },
     });
     const enterpriseUsers = await prisma.user.count({
       where: {
         plan: 'ENTERPRISE',
         NOT: { email: { startsWith: 'guest_' } },
       },
     });
  const totalScans = await prisma.scanUpload.count();
  const totalChecklists = await prisma.checklistAnswer.count();
  const totalGapAnalyses = await prisma.gapAnalysis.count();
  const totalInquiries = await prisma.inquiry.count();
  const pendingInquiries = await prisma.inquiry.count({ where: { status: 'PENDING' } });
  const totalNotices = await prisma.notice.count();
  const totalManuals = await prisma.operationManual.count();
  const totalReports = await prisma.report.count();

  // MRR from completed subscriptions (USD, live pricing defaults)
  const completedSubs = await prisma.subscription.findMany({
    where: { paymentStatus: 'completed' },
    select: { amount: true, plan: true },
  });
  const mrr = completedSubs.reduce((sum, sub) => {
    const fallback = PLAN_PRICES_USD[(sub.plan as 'PRO' | 'ENTERPRISE')] ?? 0;
    return sum + (typeof sub.amount === 'number' ? sub.amount : fallback);
  }, 0);

  const stats = {
    totalUsers, freeUsers, proUsers, enterpriseUsers,
    totalScans, totalChecklists, totalGapAnalyses,
    totalInquiries, pendingInquiries, totalNotices, totalManuals, totalReports,
    mrr,
  };

    if (tab === 'training-videos') {
      const videoPage = Math.max(1, parseInt(searchParams.get('page') || '1'));
      const videoPageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '50')));
      const videoSkip = (videoPage - 1) * videoPageSize;

      const totalVideos = await prisma.trainingVideo.count();
      const videos = await prisma.trainingVideo.findMany({
        skip: videoSkip,
        take: videoPageSize,
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
      });

      return NextResponse.json({
        videos,
        pagination: {
          page: videoPage,
          pageSize: videoPageSize,
          total: totalVideos,
          totalPages: Math.ceil(totalVideos / videoPageSize),
        },
      });
    }

    if (tab === 'overview') {
      const [
        totalAssets,
        totalDiagnostics,
        totalGapAnalyses,
        totalManuals,
        totalReports,
        totalUsers,
        freeUsers,
        proUsers,
        enterpriseUsers,
        totalScans,
        totalInquiries,
        pendingInquiries,
        totalNotices,
        totalSubscriptions,
      ] = await Promise.all([
        prisma.asset.count(),
        prisma.diagnostic.count(),
        prisma.gapAnalysis.count(),
        prisma.operationManual.count(),
        prisma.report.count(),
        prisma.user.count({ where: { NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'FREE', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'PRO', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'ENTERPRISE', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.scanUpload.count(),
        prisma.inquiry.count(),
        prisma.inquiry.count({ where: { status: 'PENDING' } }),
        prisma.notice.count(),
        prisma.subscription.count({ where: { paymentStatus: 'completed' } }),
      ]);

      const [recentLogs, recentNotifications, adminLogs] = await Promise.all([
        prisma.activityLog.findMany({
          where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: { user: { select: { id: true, name: true, email: true, role: true } } },
        }),
        prisma.notification.findMany({
          where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: { user: { select: { id: true, name: true, email: true, role: true } } },
        }),
        prisma.activityLog.findMany({
          where: {
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
            OR: [
              { type: 'ADMIN_ACTION' },
              { user: { role: 'ADMIN' } },
            ],
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: { user: { select: { id: true, name: true, email: true, role: true } } },
        }),
      ]);

      // MRR: sum of actual completed subscriptions (amount field, or live plan default in USD)
      const completedSubscriptions = await prisma.subscription.findMany({
        where: { paymentStatus: 'completed' },
        select: { amount: true, plan: true },
      });
      const mrr = completedSubscriptions.reduce((sum, sub) => {
        const fallback = PLAN_PRICES_USD[(sub.plan as 'PRO' | 'ENTERPRISE')] ?? 0;
        return sum + (typeof sub.amount === 'number' ? sub.amount : fallback);
      }, 0);

      // Subscription analytics
      const subStatusDistribution = await prisma.subscription.groupBy({
        by: ['paymentStatus'],
        _count: { id: true },
      });
      const subscriptionStatusMap: Record<string, number> = {};
      subStatusDistribution.forEach((s) => { subscriptionStatusMap[s.paymentStatus] = s._count.id; });

      // Monthly subscription growth (last 12 months)
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      const monthlySubscriptions = await prisma.subscription.findMany({
        where: { createdAt: { gte: twelveMonthsAgo } },
        select: { createdAt: true, paymentStatus: true, plan: true, amount: true },
        orderBy: { createdAt: 'asc' },
      });
      const monthlyTrend: Record<string, { count: number; revenue: number }> = {};
      for (let i = 0; i < 12; i++) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthlyTrend[key] = { count: 0, revenue: 0 };
      }
      monthlySubscriptions.forEach((sub) => {
        const key = `${sub.createdAt.getFullYear()}-${String(sub.createdAt.getMonth() + 1).padStart(2, '0')}`;
        if (monthlyTrend[key]) {
          monthlyTrend[key].count += 1;
          if (sub.paymentStatus === 'completed' && sub.amount) {
            monthlyTrend[key].revenue += sub.amount;
          }
        }
      });

      // Churn rate calculation
      const totalCompleted = subscriptionStatusMap['completed'] || 0;
      const totalCancelled = (subscriptionStatusMap['cancelled'] || 0) + (subscriptionStatusMap['refunded'] || 0);
      const churnRate = totalCompleted + totalCancelled > 0
        ? Math.round((totalCancelled / (totalCompleted + totalCancelled)) * 100)
        : 0;

      // Monthly churn (cancelled in last 30 days vs active)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const cancelledLast30d = await prisma.subscription.count({
        where: {
          paymentStatus: { in: ['cancelled', 'refunded'] },
          cancelledAt: { gte: thirtyDaysAgo },
        },
      });

      return NextResponse.json({
        overview: {
          totalAssets,
          totalDiagnostics,
          totalGapAnalyses,
          totalManuals,
          totalReports,
          totalUsers,
          freeUsers,
          proUsers,
          enterpriseUsers,
          totalScans,
          totalInquiries,
          pendingInquiries,
          totalNotices,
          totalSubscriptions,
          mrr,
          subscriptionAnalytics: {
            statusDistribution: {
              pending: subscriptionStatusMap['pending'] || 0,
              completed: subscriptionStatusMap['completed'] || 0,
              cancelled: subscriptionStatusMap['cancelled'] || 0,
              refunded: subscriptionStatusMap['refunded'] || 0,
              rejected: subscriptionStatusMap['rejected'] || 0,
              total: await prisma.subscription.count(),
            },
            monthlyTrend: Object.entries(monthlyTrend)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([month, data]) => ({ month, ...data })),
            churnRate,
            cancelledLast30d,
          },
          recentActivity: recentLogs,
          recentNotifications,
          adminActivities: adminLogs,
        },
      });
    }

    if (tab === 'compliance-stats') {
      const controls = await prisma.iSMSControl.findMany({
        orderBy: [{ domain: 'asc' }, { order: 'asc' }],
      });

      const allGaps = await prisma.gapAnalysis.groupBy({
        by: ['complianceItemId', 'status'],
        _count: { id: true },
      });

      const gapMap = new Map<string, { Y: number; P: number; N: number; NA: number; total: number }>();
      allGaps.forEach((g) => {
        const entry = gapMap.get(g.complianceItemId) || { Y: 0, P: 0, N: 0, NA: 0, total: 0 };
        if (g.status === 'Y') entry.Y += g._count.id;
        else if (g.status === 'P') entry.P += g._count.id;
        else if (g.status === 'N') entry.N += g._count.id;
        else if (g.status === 'NA') entry.NA += g._count.id;
        entry.total += g._count.id;
        gapMap.set(g.complianceItemId, entry);
      });

      const items = controls.map((c) => ({
        id: c.id,
        code: c.code,
        domain: c.domain,
        area: c.area,
        title: c.title,
        assessments: gapMap.get(c.id) || { Y: 0, P: 0, N: 0, NA: 0, total: 0 },
      }));

      return NextResponse.json({ items });
    }

    if (tab === 'scan-stats') {
      const scanStatuses = await prisma.scanUpload.groupBy({
        by: ['status'],
        _count: { id: true },
      });
      const avgScore = await prisma.scanUpload.aggregate({ _avg: { score: true } });
      const vulnSums = await prisma.scanUpload.aggregate({
        _sum: { critical: true, high: true, medium: true, low: true },
      });

      return NextResponse.json({
        scanStats: {
          byStatus: scanStatuses,
          avgScore: avgScore._avg.score || 0,
          totalCritical: vulnSums._sum.critical || 0,
          totalHigh: vulnSums._sum.high || 0,
          totalMedium: vulnSums._sum.medium || 0,
          totalLow: vulnSums._sum.low || 0,
        },
      });
    }

    if (tab === 'users') {
      const page = parseInt(searchParams.get('page') || '1');
      const pageSize = parseInt(searchParams.get('pageSize') || '50');
      const users = await prisma.user.findMany({
        where: {
          NOT: {
            email: {
              startsWith: 'guest_',
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
         select: {
             id: true,
             name: true,
             email: true,
             role: true,
             plan: true,
             status: true,
             company: true,
             phone: true,
             createdAt: true,
             updatedAt: true,
             accounts: {
               select: { provider: true },
             },
            _count: {
              select: {
                assets: true,
                scanUploads: true,
                checklistAnswers: true,
                gapAnalyses: true,
                operationManuals: true,
                inquiries: true,
                reports: true
              }
            }
          },
       });
       
       const totalCount = await prisma.user.count({
         where: { NOT: { email: { startsWith: 'guest_' } } },
       });
       const usersWithProvider = users.map(({ accounts, ...rest }) => ({
         ...rest,
         provider: accounts.length > 0 ? accounts[0].provider : null,
       }));
       return NextResponse.json({ users: usersWithProvider, stats, totalCount, page, pageSize });

   } else if (tab === 'scans') {
    const [scans, totalCount] = await Promise.all([
      prisma.scanUpload.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        select: {
          id: true, fileName: true, originalName: true, status: true, score: true,
          critical: true, high: true, medium: true, low: true, createdAt: true, userId: true, assetId: true,
        },
      }),
      prisma.scanUpload.count(),
    ]);
    const userIds = Array.from(new Set(scans.map(s => s.userId).filter(Boolean))) as string[];
    const assetIds = Array.from(new Set(scans.map(s => s.assetId).filter(Boolean))) as string[];
    const [users, assets] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }),
      prisma.asset.findMany({ where: { id: { in: assetIds } }, select: { id: true, name: true, type: true } }),
    ]);
    const userMap = new Map(users.map(u => [u.id, u]));
    const assetMap = new Map(assets.map(a => [a.id, a]));
    const scansWithData = scans.map(s => ({
      ...s,
      user: userMap.get(s.userId) || { name: null, email: null },
      asset: s.assetId ? (assetMap.get(s.assetId) || null) : null,
    }));
    return NextResponse.json({ scans: scansWithData, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

    if (tab === 'inquiries') {
      const [inquiries, totalCount] = await Promise.all([
        prisma.inquiry.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
          select: {
            id: true,
            title: true,
            content: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            userId: true,
            guestName: true,
            guestEmail: true,
            user: { select: { name: true, email: true } },
          },
        }),
        prisma.inquiry.count(),
      ]);
      const formattedInquiries = inquiries.map((inq) => ({
        ...inq,
        displayName: inq.user?.name || inq.guestName || '알 수 없음',
        displayEmail: inq.user?.email || inq.guestEmail || '이메일 없음',
      }));
      return NextResponse.json({ inquiries: formattedInquiries, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
    }

  if (tab === 'notices') {
    const [notices, totalCount] = await Promise.all([
      prisma.notice.findMany({
        orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: pageSize,
        include: {
          attachments: {
            select: { id: true, fileName: true, fileSize: true, mimeType: true, fileUrl: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      prisma.notice.count(),
    ]);
    return NextResponse.json({ notices, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

  if (tab === 'manuals') {
    const [manuals, totalCount] = await Promise.all([
      prisma.operationManual.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
        skip,
        take: pageSize,
      }),
      prisma.operationManual.count(),
    ]);
    return NextResponse.json({ manuals, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

  if (tab === 'assets') {
    const [assets, totalCount] = await Promise.all([
      prisma.asset.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.asset.count(),
    ]);
    return NextResponse.json({ assets, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

  if (tab === 'scripts') {
    const [scripts, totalCount] = await Promise.all([
      prisma.scanScript.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
        skip,
        take: pageSize,
      }),
      prisma.scanScript.count(),
    ]);
    return NextResponse.json({ scripts, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

  if (tab === 'reports') {
    const [reports, totalCount] = await Promise.all([
      prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: { 
          user: { select: { name: true, email: true } },
          asset: { select: { name: true, type: true } },
        },
      }),
      prisma.report.count(),
    ]);
    return NextResponse.json({ reports, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

  if (tab === 'payments') {
    const [subscriptions, totalCount] = await Promise.all([
      prisma.subscription.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, company: true } },
        },
      }),
      prisma.subscription.count(),
    ]);
    return NextResponse.json({ subscriptions, stats, pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) } });
  }

  if (tab === 'cleanup-orphaned-reports') {
    const allReports = await prisma.report.findMany({ select: { id: true, title: true, content: true } });
    let deletedCount = 0;
    for (const report of allReports) {
      try {
        const parsed = JSON.parse(report.content);
        const suid = parsed?.scanUploadId;
        if (suid) {
          const exists = await prisma.scanUpload.findUnique({ where: { id: suid }, select: { id: true } });
          if (!exists) {
            await prisma.report.delete({ where: { id: report.id } });
            deletedCount++;
          }
        } else if (parsed?.findings && parsed?.summary && parsed?.target) {
          // Legacy orphaned reports from before scanUploadId was embedded
          const isScanReport = /진단\s*보고서|보안\s*점검\s*보고서/.test(report.title);
          if (isScanReport) {
            await prisma.report.delete({ where: { id: report.id } });
            deletedCount++;
          }
        }
      } catch { /* skip */ }
    }
    return NextResponse.json({ message: `${deletedCount}개의 고아 보고서를 정리했습니다.` });
  }

  return NextResponse.json({ stats });
  } catch (error) {
    console.error('Admin API GET error:', error);
    return NextResponse.json(
      { message: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const guard = await adminRouteGuard('PATCH');
  if (!guard.allowed) return guard.response!;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const body = await req.json();
  const { action } = body;

   if (action === 'updateUser') {
     const { userId, plan, role } = body;
     if (!userId) return NextResponse.json({ message: '사용자 ID 필요' }, { status: 400 });
     const updateData: Record<string, string> = {};
     if (plan && ['FREE', 'PRO', 'ENTERPRISE'].includes(plan)) updateData.plan = plan;
      if (role && ['USER', 'MANAGER', 'ADMIN'].includes(role)) updateData.role = role;
     if (Object.keys(updateData).length === 0) return NextResponse.json({ message: '변경 항목 없음' }, { status: 400 });
     const user = await prisma.user.update({ where: { id: userId }, data: updateData });
     // If plan changed to PRO/ENTERPRISE, create/update a completed subscription record
     if (plan && plan !== 'FREE') {
       const existingSub = await prisma.subscription.findFirst({
         where: { userId, paymentStatus: 'completed' },
       });
       if (!existingSub) {
         const fallbackAmount = PLAN_PRICES_USD[(plan as 'PRO' | 'ENTERPRISE')] ?? 0;
         await prisma.subscription.create({
           data: {
             userId,
             plan,
             paymentStatus: 'completed',
             amount: fallbackAmount || null,
             currency: 'USD',
             approvedAt: new Date(),
             approvedBy: session.user.id,
             startedAt: new Date(),
             expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
           },
         });
       }
     }
     return NextResponse.json({ user });
   }

   if (action === 'resetPassword') {
     const { userId, newPassword } = body;
     if (!userId) return NextResponse.json({ message: '사용자 ID 필요' }, { status: 400 });
     if (!newPassword || newPassword.length < 8) {
       return NextResponse.json({ message: '새 비밀번호는 8자 이상이어야 합니다.' }, { status: 400 });
     }
     
      const hashedPassword = await bcrypt.hash(newPassword, 10);
     
     const user = await prisma.user.update({
       where: { id: userId },
       data: { password: hashedPassword, mustChangePassword: true }
     });
     
      return NextResponse.json({ 
        message: '비밀번호가 성공적으로 초기화되었습니다. 다음 로그인 시 비밀번호를 변경해야 합니다.',
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name,
          role: user.role,
           plan: user.plan,
        }
      });
   }

   if (action === 'suspendUser') {
     const { userId, reason } = body;
     if (!userId) return NextResponse.json({ message: '사용자 ID 필요' }, { status: 400 });
     if (userId === session.user.id) return NextResponse.json({ message: '자기 자신은 정지할 수 없습니다.' }, { status: 400 });
     const user = await prisma.user.update({
       where: { id: userId },
       data: { status: 'SUSPENDED', suspendedAt: new Date(), suspendReason: reason || null },
       select: { id: true, name: true, email: true, status: true, suspendReason: true, suspendedAt: true },
     });
     await logActivity({ userId: session.user.id, type: 'ADMIN_ACTION', action: `사용자 정지: ${user.name || user.email}`, target: userId });
     return NextResponse.json({ user });
   }

   if (action === 'activateUser') {
     const { userId } = body;
     if (!userId) return NextResponse.json({ message: '사용자 ID 필요' }, { status: 400 });
     const user = await prisma.user.update({
       where: { id: userId },
       data: { status: 'ACTIVE', suspendedAt: null, suspendReason: null },
       select: { id: true, name: true, email: true, status: true },
     });
     await logActivity({ userId: session.user.id, type: 'ADMIN_ACTION', action: `사용자 활성화: ${user.name || user.email}`, target: userId });
     return NextResponse.json({ user });
   }

  if (action === 'updateInquiry') {
    const { id, answer, status } = body;
    if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });
    const inquiry = await prisma.inquiry.update({
      where: { id },
      data: {
        answer: answer ?? undefined,
        status: status ?? undefined,
        answeredBy: answer ? session.user.id : undefined,
        answeredAt: answer ? new Date() : undefined,
      },
    });
    return NextResponse.json({ inquiry });
  }

  if (action === 'updateNotice') {
    const { id, title, content, type, pinned, videoUrl, startDate, endDate, isPublished, attachments: attachmentData } = body;
    if (!id) return NextResponse.json({ message: 'ID 필요' }, { status: 400 });
    const notice = await prisma.notice.update({
      where: { id },
      data: {
        title: title ?? undefined,
        content: content ?? undefined,
        type: type ?? undefined,
        pinned: pinned ?? undefined,
        videoUrl: videoUrl !== undefined ? videoUrl : undefined,
        startDate: startDate !== undefined ? (startDate ? new Date(startDate) : null) : undefined,
        endDate: endDate !== undefined ? (endDate ? new Date(endDate) : null) : undefined,
        isPublished: isPublished ?? undefined,
      },
      include: {
        attachments: {
          select: { id: true, fileName: true, fileSize: true, mimeType: true, fileUrl: true, createdAt: true },
        },
      },
    });

    // Handle attachments if provided: replace existing with new list
    if (Array.isArray(attachmentData) && attachmentData.length > 0) {
      // Delete all existing attachments
      await prisma.noticeAttachment.deleteMany({ where: { noticeId: id } });
      // Create new attachments
      await prisma.noticeAttachment.createMany({
        data: attachmentData.map((a: { name: string; size: number; type: string; url: string }) => ({
          noticeId: id,
          fileName: a.name,
          fileSize: a.size,
          mimeType: a.type,
          fileUrl: a.url,
        })),
      });
    }

    return NextResponse.json({ notice });
  }

   if (action === 'createScript') {
     const { assetType, version, fileName, description } = body;
     if (!assetType || !fileName) {
       return NextResponse.json({ message: '필수 항목 누락: assetType, fileName' }, { status: 400 });
     }
     const script = await prisma.scanScript.create({
       data: {
         userId: session.user.id,
         assetType,
         version: version || '1.0',
         fileName,
         description: description || null,
         downloaded: false,
       },
     });
     return NextResponse.json({ script });
   }

   if (action === 'updateScript') {
     const { scriptId, assetType, version, fileName, description, isActive } = body;
     if (!scriptId) return NextResponse.json({ message: '스크립트 ID 필요' }, { status: 400 });
     
     const updateData: Record<string, unknown> = {};
     if (assetType) updateData.assetType = assetType;
     if (version !== undefined) updateData.version = version;
     if (fileName) updateData.fileName = fileName;
     if (description !== undefined) updateData.description = description;
     if (isActive !== undefined) updateData.isActive = isActive;
     
     if (Object.keys(updateData).length === 0) {
       return NextResponse.json({ message: '변경할 내용이 없습니다.' }, { status: 400 });
     }
     
     const script = await prisma.scanScript.update({
       where: { id: scriptId },
       data: updateData,
     });
     return NextResponse.json({ script });
   }

  if (action === 'updateAsset') {
    const { id, name, type, address, description, location, os, tags, status, managerName, responsiblePerson } = body;
    if (!id) return NextResponse.json({ message: '자산 ID 필요' }, { status: 400 });
    const existing = await prisma.asset.findUnique({ where: { id }, select: { name: true } });
    const updateData: Record<string, unknown> = {};
    const changedFields: string[] = [];
    if (name !== undefined) { updateData.name = name; changedFields.push('이름'); }
    if (type !== undefined) { updateData.type = type; changedFields.push('유형'); }
    if (address !== undefined) { updateData.address = address; changedFields.push('주소'); }
    if (description !== undefined) { updateData.description = description; changedFields.push('설명'); }
    if (location !== undefined) { updateData.location = location; changedFields.push('위치'); }
    if (os !== undefined) { updateData.os = os; changedFields.push('OS'); }
    if (tags !== undefined) { updateData.tags = tags; changedFields.push('태그'); }
    if (status !== undefined) { updateData.status = status; changedFields.push('상태'); }
    if (managerName !== undefined) { updateData.managerName = managerName; changedFields.push('관리자'); }
    if (responsiblePerson !== undefined) { updateData.responsiblePerson = responsiblePerson; changedFields.push('책임자'); }
    const asset = await prisma.asset.update({ where: { id }, data: updateData });
    await logActivity({
      userId: session.user.id,
      type: 'ASSET_UPDATE',
      action: `자산 수정: ${existing?.name || name || '알 수 없음'} (변경: ${changedFields.join(', ') || '기타'})`,
      target: id,
    });
    return NextResponse.json({ asset });
  }

  if (action === 'updateReport') {
    const { id, title, type, content, status, version } = body;
    if (!id) return NextResponse.json({ message: '보고서 ID 필요' }, { status: 400 });
    const existing = await prisma.report.findUnique({ where: { id }, select: { title: true } });
    const updateData: Record<string, unknown> = {};
    const changedFields: string[] = [];
    if (title !== undefined) { updateData.title = title; changedFields.push('제목'); }
    if (type !== undefined) { updateData.type = type; changedFields.push('유형'); }
    if (content !== undefined) { updateData.content = content; changedFields.push('내용'); }
    if (status !== undefined) { updateData.status = status; changedFields.push('상태'); }
    if (version !== undefined) { updateData.version = version; changedFields.push('버전'); }
    const report = await prisma.report.update({ where: { id }, data: updateData });
    await logActivity({
      userId: session.user.id,
      type: 'REPORT_UPDATE',
      action: `보고서 수정: ${existing?.title || report.title} (변경: ${changedFields.join(', ') || '기타'})`,
      target: id,
    });
    return NextResponse.json({ report });
  }

  if (action === 'updateScan') {
    const { scanId, score, status } = body;
    if (!scanId) return NextResponse.json({ message: '스캔 ID 필요' }, { status: 400 });
    const existingScan = await prisma.scanUpload.findUnique({ where: { id: scanId }, select: { fileName: true, score: true, status: true } });
    const updateData: Record<string, unknown> = {};
    const changedFields: string[] = [];
    if (score !== undefined) { updateData.score = score; changedFields.push(`점수: ${existingScan?.score}→${score}`); }
    if (status) { updateData.status = status; changedFields.push(`상태: ${existingScan?.status}→${status}`); }
    const scan = await prisma.scanUpload.update({
      where: { id: scanId },
      data: updateData,
    });
    await logActivity({
      userId: session.user.id,
      type: 'SCAN_UPDATE',
      action: `진단 수정: ${existingScan?.fileName || scanId} (변경: ${changedFields.join(', ') || '기타'})`,
      target: scanId,
    });
    return NextResponse.json({ scan });
  }

  if (action === 'updateUserPlan') {
    const { userId: planUserId, plan } = body;
    if (!planUserId || !plan) return NextResponse.json({ message: '사용자 ID와 플랜 필요' }, { status: 400 });
      const user = await prisma.user.update({
        where: { id: planUserId },
        data: { plan: plan },
      });
    return NextResponse.json({ user });
  }

  if (action === 'updateManualStatus') {
    const { manualId, status } = body;
    if (!manualId || !status) return NextResponse.json({ message: '명세서 ID와 상태 필요' }, { status: 400 });
    if (!['draft', 'submitted', 'published', 'archived'].includes(status)) {
      return NextResponse.json({ message: '유효하지 않은 상태입니다.' }, { status: 400 });
    }
    const manual = await prisma.operationManual.update({
      where: { id: manualId },
      data: {
        status,
        ...(status === 'published' ? {
          approvedBy: session.user.name || session.user.email,
          approvedAt: new Date(),
        } : {}),
      },
    });
    return NextResponse.json({ manual });
  }

  if (action === 'approvePayment') {
    const { subscriptionId } = body;
    if (!subscriptionId) return NextResponse.json({ message: '구독 ID 필요' }, { status: 400 });

    const existingSubscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      select: { id: true, paymentId: true, plan: true, amount: true, currency: true, paymentStatus: true, userId: true },
    });
    if (!existingSubscription) {
      return NextResponse.json({ message: '구독 요청을 찾을 수 없습니다.' }, { status: 404 });
    }
    if (existingSubscription.paymentStatus !== 'pending') {
      return NextResponse.json({ message: '대기 중(pending) 상태의 구독만 승인할 수 있습니다.' }, { status: 409 });
    }

    // PayPal 자격증명이 설정된 경우, 사용자가 제출한 거래ID를 서버에서 직접 검증한다.
    // (정적 결제 링크 + 수동 승인 방식에서 결제 위조를 막는 유일한 방어선)
    const paypalConfigured = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
    if (paypalConfigured) {
      if (!existingSubscription.paymentId) {
        return NextResponse.json({
          message: '사용자가 결제 거래ID를 제출하지 않아 자동 검증이 불가능합니다. 사용자에게 거래ID 제출을 요청한 후 승인하세요.',
        }, { status: 422 });
      }
      const { verifyCapture } = await import('@/lib/paypal');
      const result = await verifyCapture(existingSubscription.paymentId);
      if (!result.verified) {
        console.warn(`[Admin approvePayment] PayPal 검증 실패 (subscriptionId=${subscriptionId}, paymentId=${existingSubscription.paymentId}):`, result.reason);
        return NextResponse.json({
          message: 'PayPal에서 해당 거래를 확인/완료 처리할 수 없습니다. 거래ID와 결제 상태를 확인해주세요.',
          reason: result.reason,
        }, { status: 422 });
      }
      const expectedUsd = PLAN_PRICES_USD[(existingSubscription.plan as 'PRO' | 'ENTERPRISE')] ?? 0;
      if (result.currency === 'USD' && expectedUsd > 0 && result.amount + 0.01 < expectedUsd) {
        return NextResponse.json({
          message: `결제 금액이 요금제 가격($${expectedUsd})보다 적습니다. 부분 결제는 승인할 수 없습니다.`,
          reason: 'AMOUNT_MISMATCH',
        }, { status: 422 });
      }
    } else {
      console.warn('[Admin approvePayment] PAYPAL_CLIENT_ID/SECRET 미설정 — 거래 검증 없이 관리자 신뢰로 승인합니다. 프로덕션에서는 반드시 PayPal 자격증명을 설정하세요.');
    }

    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        paymentStatus: 'completed',
        approvedAt: new Date(),
        approvedBy: session.user.id,
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
      include: { user: { select: { id: true, name: true, email: true, company: true } } },
    });
    // Update user's plan
    await prisma.user.update({
      where: { id: subscription.userId },
      data: { plan: subscription.plan as 'FREE' | 'PRO' | 'ENTERPRISE' },
    });
    await createNotification({
      userId: subscription.userId,
      type: 'payment_success',
      title: '🎉 플랜 업그레이드 승인',
      message: `${subscription.plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 업그레이드가 승인되었습니다. 모든 프리미엄 기능을 이용하세요.`,
      link: '/dashboard',
    });
    // Log admin activity
    await logActivity({
      userId: session.user.id,
      type: 'ADMIN_ACTION',
      action: `결제 승인: ${subscription.plan} 플랜 - ${subscription.user.name || subscription.user.email}`,
      target: subscriptionId,
    });
    // Send Telegram alert
    sendPaymentAlert({
      action: 'approved',
      user: { name: subscription.user.name, email: subscription.user.email },
      plan: subscription.plan,
      amount: subscription.amount,
      adminName: session.user.name || undefined,
    }).catch(() => {});
    return NextResponse.json({ subscription });
  }

  if (action === 'rejectPayment') {
    const { subscriptionId } = body;
    if (!subscriptionId) return NextResponse.json({ message: '구독 ID 필요' }, { status: 400 });
    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { paymentStatus: 'rejected' },
      include: { user: { select: { id: true, name: true, email: true, company: true } } },
    });
    await createNotification({
      userId: subscription.userId,
      type: 'payment_success',
      title: '❌ 플랜 업그레이드 거절',
      message: `${subscription.plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 업그레이드 요청이 거절되었습니다. 문의사항이 있으면 관리자에게 연락해주세요.`,
      link: '/pricing',
    });
    // Log admin activity
    await logActivity({
      userId: session.user.id,
      type: 'ADMIN_ACTION',
      action: `결제 거절: ${subscription.plan} 플랜 - ${subscription.user.name || subscription.user.email}`,
      target: subscriptionId,
    });
    // Send Telegram alert
    sendPaymentAlert({
      action: 'rejected',
      user: { name: subscription.user.name, email: subscription.user.email },
      plan: subscription.plan,
      adminName: session.user.name || undefined,
    }).catch(() => {});
    return NextResponse.json({ subscription });
  }

  if (action === 'refundPayment') {
    const { subscriptionId, refundReason } = body;
    if (!subscriptionId) return NextResponse.json({ message: '구독 ID 필요' }, { status: 400 });
    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        paymentStatus: 'refunded',
        refundedAt: new Date(),
        refundReason: refundReason || '',
      },
      include: { user: { select: { id: true, name: true, email: true, company: true } } },
    });
    // Downgrade user to FREE
    await prisma.user.update({
      where: { id: subscription.userId },
      data: { plan: 'FREE' },
    });
    // Log admin activity
    await logActivity({
      userId: session.user.id,
      type: 'ADMIN_ACTION',
      action: `환불 처리: ${subscription.plan} 플랜 - ${subscription.user.name || subscription.user.email}`,
      target: subscriptionId,
    });
    // Send Telegram alert
    sendPaymentAlert({
      action: 'refunded',
      user: { name: subscription.user.name, email: subscription.user.email },
      plan: subscription.plan,
      adminName: session.user.name || undefined,
      reason: refundReason || undefined,
    }).catch(() => {});
    return NextResponse.json({ subscription });
  }

  if (action === 'updatePayment') {
    const { subscriptionId, plan, amount, paymentStatus, expiresAt } = body;
    if (!subscriptionId) return NextResponse.json({ message: '구독 ID 필요' }, { status: 400 });
    
    const updateData: Record<string, unknown> = {};
    if (plan && ['FREE', 'PRO', 'ENTERPRISE'].includes(plan)) updateData.plan = plan;
    if (amount !== undefined) updateData.amount = amount;
    if (paymentStatus && ['pending', 'completed', 'rejected', 'refunded', 'cancelled'].includes(paymentStatus)) {
      updateData.paymentStatus = paymentStatus;
    }
    if (expiresAt !== undefined) updateData.expiresAt = expiresAt ? new Date(expiresAt) : null;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ message: '변경 항목 없음' }, { status: 400 });
    }

    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: updateData,
      include: { user: { select: { id: true, name: true, email: true, company: true } } },
    });

    // If plan changed, update user's plan
    if (plan && subscription.paymentStatus === 'completed') {
      await prisma.user.update({
        where: { id: subscription.userId },
        data: { plan: plan as Plan },
      });
    }

    // Log admin activity
    await logActivity({
      userId: session.user.id,
      type: 'ADMIN_ACTION',
      action: `결제 수정: ${subscription.plan} 플랜 - ${subscription.user.name || subscription.user.email}`,
      target: subscriptionId,
    });

    return NextResponse.json({ subscription });
  }

  if (action === 'deletePayment') {
    const { subscriptionId } = body;
    if (!subscriptionId) return NextResponse.json({ message: '구독 ID 필요' }, { status: 400 });
    
    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!subscription) {
      return NextResponse.json({ message: '구독을 찾을 수 없습니다.' }, { status: 404 });
    }

    // If subscription was active, downgrade user to FREE
    if (subscription.paymentStatus === 'completed') {
      await prisma.user.update({
        where: { id: subscription.userId },
        data: { plan: 'FREE' },
      });
    }

    await prisma.subscription.delete({ where: { id: subscriptionId } });

    // Log admin activity
    await logActivity({
      userId: session.user.id,
      type: 'ADMIN_ACTION',
      action: `결제 삭제: ${subscription.plan} 플랜 - ${subscription.user.name || subscription.user.email}`,
      target: subscriptionId,
    });

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ message: '알 수 없는 액션' }, { status: 400 });
}

export async function POST(req: Request) {
  const guard = await adminRouteGuard('POST');
  if (!guard.allowed) return guard.response!;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const body = await req.json();
  const { action } = body;

  if (action === 'createNotice') {
    const { title, content, type, pinned, videoUrl, startDate, endDate, isPublished, attachments: attachmentData } = body;
    if (!title || !content) return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
    const notice = await prisma.notice.create({
      data: {
        title,
        content,
        type: type || 'GENERAL',
        pinned: pinned || false,
        createdBy: session.user.id,
        videoUrl: videoUrl || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        isPublished: isPublished !== undefined ? isPublished : true,
        ...(Array.isArray(attachmentData) && attachmentData.length > 0
          ? {
              attachments: {
                create: attachmentData.map((a: { name: string; size: number; type: string; url: string }) => ({
                  fileName: a.name,
                  fileSize: a.size,
                  mimeType: a.type,
                  fileUrl: a.url,
                })),
              },
            }
          : {}),
      },
      include: {
        attachments: {
          select: { id: true, fileName: true, fileSize: true, mimeType: true, fileUrl: true, createdAt: true },
        },
      },
    });
    return NextResponse.json({ notice });
  }

  if (action === 'createAsset') {
    const { name, type, address, description, location, os, tags, managerName, responsiblePerson } = body;
    if (!name || !type || !address) return NextResponse.json({ message: '필수 항목 누락 (name, type, address)' }, { status: 400 });
    const asset = await prisma.asset.create({
      data: { userId: session.user.id, name, type, address, description: description || null, location: location || null, os: os || null, tags: tags || null, managerName: managerName || null, responsiblePerson: responsiblePerson || null },
    });
    await logActivity({
      userId: session.user.id,
      type: 'ASSET_CREATE',
      action: `자산 생성: ${name} (${type}, ${address})`,
      target: asset.id,
    });
    return NextResponse.json({ asset });
  }

  if (action === 'createReport') {
    const { title, type, content, assetId } = body;
    if (!title || !content) return NextResponse.json({ message: '제목과 내용 필요' }, { status: 400 });
    const report = await prisma.report.create({
      data: { userId: session.user.id, title, type: type || 'summary', content, assetId: assetId || null },
    });
    const assetName = assetId ? (await prisma.asset.findUnique({ where: { id: assetId }, select: { name: true } }))?.name : null;
    await logActivity({
      userId: session.user.id,
      type: 'REPORT_CREATE',
      action: `보고서 생성: ${title}${assetName ? ` (자산: ${assetName})` : ''}`,
      target: report.id,
    });
    return NextResponse.json({ report });
  }

  return NextResponse.json({ message: '알 수 없는 액션' }, { status: 400 });
}

export async function DELETE(req: Request) {
  const guard = await adminRouteGuard('DELETE');
  if (!guard.allowed) return guard.response!;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: '인증 필요' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');
  const noticeId = searchParams.get('noticeId');
  const inquiryId = searchParams.get('inquiryId');
  const scanId = searchParams.get('scanId');
  const scriptId = searchParams.get('scriptId');
  const reportId = searchParams.get('reportId');
  const manualId = searchParams.get('manualId');
  const assetId = searchParams.get('assetId');

  if (userId) {
    if (userId === session.user.id) return NextResponse.json({ message: '자기 자신은 삭제할 수 없습니다.' }, { status: 400 });
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ success: true });
  }

  if (noticeId) {
    await prisma.notice.delete({ where: { id: noticeId } });
    return NextResponse.json({ success: true });
  }

  if (inquiryId) {
    await prisma.inquiry.delete({ where: { id: inquiryId } });
    return NextResponse.json({ success: true });
  }

  if (scanId) {
    const existingScan = await prisma.scanUpload.findUnique({ where: { id: scanId }, select: { fileName: true } });
    await prisma.$transaction(async (tx) => {
      await tx.serverCVEFinding.deleteMany({ where: { scanUploadId: scanId } });
      await tx.vulnerability.deleteMany({ where: { scanUploadId: scanId } });
      const scanUploadRec = await tx.scanUpload.findUnique({ where: { id: scanId }, select: { assetId: true } });
      await tx.report.deleteMany({
        where: {
          OR: [
            { content: { contains: scanId } },
            ...(scanUploadRec?.assetId ? [{ assetId: scanUploadRec.assetId }] : []),
          ],
        },
      });
      await tx.scanUpload.delete({ where: { id: scanId } });
    });
    await logActivity({
      userId: session.user.id,
      type: 'SCAN_DELETE',
      action: `진단 삭제: ${existingScan?.fileName || scanId}`,
      target: scanId,
    });
    return NextResponse.json({ success: true });
  }

  if (scriptId) {
    await prisma.scanScript.delete({ where: { id: scriptId } });
    return NextResponse.json({ success: true });
  }

  if (reportId) {
    const existing = await prisma.report.findUnique({ where: { id: reportId }, select: { title: true, assetId: true } });
    await prisma.report.delete({ where: { id: reportId } });
    await logActivity({
      userId: session.user.id,
      type: 'REPORT_DELETE',
      action: `보고서 삭제: ${existing?.title || '알 수 없음'}`,
      target: reportId,
    });
    return NextResponse.json({ success: true });
  }

  if (manualId) {
    await prisma.operationManual.delete({ where: { id: manualId } });
    return NextResponse.json({ success: true });
  }

  if (assetId) {
    const existingAsset = await prisma.asset.findUnique({ where: { id: assetId }, select: { name: true, type: true } });
    await prisma.$transaction(async (tx) => {
      const scanUploads = await tx.scanUpload.findMany({ where: { assetId }, select: { id: true } });
      const scanUploadIds = scanUploads.map(s => s.id);
      if (scanUploadIds.length > 0) {
        await tx.serverCVEFinding.deleteMany({ where: { scanUploadId: { in: scanUploadIds } } });
        await tx.vulnerability.deleteMany({ where: { scanUploadId: { in: scanUploadIds } } });
        for (const sid of scanUploadIds) {
          await tx.report.deleteMany({ where: { content: { contains: sid } } });
        }
        await tx.scanUpload.deleteMany({ where: { id: { in: scanUploadIds } } });
      }
      await tx.report.deleteMany({ where: { assetId } });
      const diagnostics = await tx.diagnostic.findMany({ where: { assetId }, select: { id: true } });
      const diagnosticIds = diagnostics.map(d => d.id);
      if (diagnosticIds.length > 0) {
        await tx.evaluation.deleteMany({ where: { diagnosticId: { in: diagnosticIds } } });
        await tx.diagnostic.deleteMany({ where: { id: { in: diagnosticIds } } });
      }
      await tx.scanScript.deleteMany({ where: { assetId } });
      await tx.asset.delete({ where: { id: assetId } });
    });
    await logActivity({
      userId: session.user.id,
      type: 'ASSET_DELETE',
      action: `자산 삭제: ${existingAsset?.name || '알 수 없음'} (${existingAsset?.type || ''})`,
      target: assetId,
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ message: '삭제 대상 필요' }, { status: 400 });
}
