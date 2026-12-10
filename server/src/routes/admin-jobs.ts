import { Hono, type Context } from 'hono';
import { Prisma } from '@prisma/client';
import { google } from 'googleapis';
import { prisma } from '../lib/prisma.js';
import { logActivity } from '../lib/activity.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

export const adminFinalize = new Hono();
export const adminBulkDeleteScans = new Hono();
export const adminYoutubeSearch = new Hono();

adminFinalize.use('*', requireSession);
adminBulkDeleteScans.use('*', requireSession);
adminYoutubeSearch.use('*', requireSession);

function requireAdmin(c: Context): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

// GET /api/admin/finalize
adminFinalize.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const year = c.req.query('year');
    const userId = c.req.query('userId');

    const where: Prisma.YearAssessmentFinalizationWhereInput = {};
    if (year) where.year = parseInt(year);
    if (userId) where.userId = userId;

    // 원본의 MANAGER 분기는 adminRouteGuard(canAccessApi)가 ADMIN만 허용하므로
    // 실제로는 도달할 수 없는 코드였다 (SessionUser에는 company 필드도 없음).

    const finalizations = await prisma.yearAssessmentFinalization.findMany({
      where,
      orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    return c.json({ finalizations });
  } catch (error) {
    console.error('Admin Finalize GET error:', error);
    return c.json({ message: '데이터를 불러오는 중 오류가 발생했습니다.' }, 500);
  }
});

// PATCH /api/admin/finalize
adminFinalize.patch('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const body = await c.req.json();
    const { id, status, approvedBy, approverComment } = body;

    if (!id) {
      return c.json({ message: 'ID는 필수입니다.' }, 400);
    }

    if (status && !['in_progress', 'completed', 'approved'].includes(status)) {
      return c.json({ message: '유효하지 않은 상태값입니다.' }, 400);
    }

    const updateData: Prisma.YearAssessmentFinalizationUncheckedUpdateInput = {};
    if (status) updateData.status = status;
    if (approvedBy) updateData.approvedBy = approvedBy;
    if (approverComment !== undefined) updateData.approverComment = approverComment;
    if (status === 'approved') {
      updateData.approvedAt = new Date();
    }

    const finalization = await prisma.yearAssessmentFinalization.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, email: true, company: true },
        },
      },
    });

    await logActivity({
      userId: guard.id,
      type: 'ADMIN_ACTION',
      action: `최종결제 수정: ${finalization.user.name || finalization.user.email} - ${finalization.year}년`,
      target: id,
    });

    return c.json({ finalization });
  } catch (error) {
    console.error('Admin Finalize PATCH error:', error);
    return c.json({ message: '수정 중 오류가 발생했습니다.' }, 500);
  }
});

// DELETE /api/admin/finalize?id=
adminFinalize.delete('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const id = c.req.query('id');

    if (!id) {
      return c.json({ message: 'ID는 필수입니다.' }, 400);
    }

    const finalization = await prisma.yearAssessmentFinalization.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!finalization) {
      return c.json({ message: '최종결제 기록을 찾을 수 없습니다.' }, 404);
    }

    await prisma.yearAssessmentFinalization.delete({ where: { id } });

    await logActivity({
      userId: guard.id,
      type: 'ADMIN_ACTION',
      action: `최종결제 삭제: ${finalization.user.name || finalization.user.email} - ${finalization.year}년`,
      target: id,
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Admin Finalize DELETE error:', error);
    return c.json({ message: '삭제 중 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/admin/bulk-delete-scans
adminBulkDeleteScans.post('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const body = await c.req.json();
  const { ids, dateRange, status } = body;

  const where: Prisma.ScanUploadWhereInput = {};

  if (ids && Array.isArray(ids) && ids.length > 0) {
    where.id = { in: ids };
  } else {
    if (dateRange) {
      const { startDate, endDate } = dateRange;
      if (startDate || endDate) {
        where.createdAt = {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(endDate) } : {}),
        };
      }
    }

    if (status) {
      where.status = status;
    }
  }

  try {
    const totalCount = await prisma.scanUpload.count({ where });

    if (totalCount === 0) {
      return c.json({
        message: '삭제할 진단 내역이 없습니다.',
      }, 400);
    }

    const scansToDelete = await prisma.scanUpload.findMany({
      where,
      select: { id: true }
    });
    const scanIds = scansToDelete.map(s => s.id);

    await prisma.vulnerability.deleteMany({
      where: {
        scanUploadId: {
          in: scanIds
        }
      }
    });

    await prisma.scanUpload.deleteMany({ where });

    return c.json({
      message: `${totalCount}개의 진단 내역이 삭제되었습니다.`,
      deletedCount: totalCount
    });
  } catch {
    return c.json({
      message: '대량 삭제 중 오류가 발생했습니다.'
    }, 500);
  }
});

// GET /api/admin/bulk-delete-scans
adminBulkDeleteScans.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  const dateRange = c.req.query('dateRange');
  const status = c.req.query('status');

  const where: Prisma.ScanUploadWhereInput = {};

  if (status) {
    where.status = status as Prisma.ScanUploadWhereInput['status'];
  }

  if (dateRange) {
    const [startDate, endDate] = dateRange.split(',');
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }
  }

  try {
    const [scans, total] = await Promise.all([
      prisma.scanUpload.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fileName: true,
          originalName: true,
          status: true,
          score: true,
          createdAt: true,
          userId: true
        }
      }),
      prisma.scanUpload.count({ where })
    ]);

    return c.json({
      scans,
      total,
      dateRange: { startDate: dateRange?.split(',')[0], endDate: dateRange?.split(',')[1] },
      status
    });
  } catch {
    return c.json({
      message: '진단 내역을 불러오는 중 오류가 발생했습니다.'
    }, 500);
  }
});

// GET /api/admin/youtube/search
adminYoutubeSearch.get('/', async (c) => {
  const user = c.get('user');
  if (user.role !== 'ADMIN') {
    return c.json({ error: '관리자만 접근 가능합니다.' }, 403);
  }

  const action = c.req.query('action');
  const channelId = c.req.query('channelId');
  const query = c.req.query('q');
  const pageToken = c.req.query('pageToken');
  const maxResults = parseInt(c.req.query('maxResults') || '50');
  const order = (c.req.query('order') as 'date' | 'rating' | 'relevance' | 'title' | 'viewCount' | undefined) || 'date';

  // YouTube OAuth 토큰이 필요하므로 DB에서 가져오기 (간단히 구현 - 실제로는 사용자별 토큰 저장 필요)
  // 여기서는 환경변수나 설정에서 기본 채널 ID를 사용
  const defaultChannelId = process.env.YOUTUBE_CHANNEL_ID || 'UCxxxxxxxxxxxxxxxxx'; // zerotrust-AI-Lab 채널 ID

  try {
    if (action === 'auth-url') {
      const authUrl = getYouTubeAuthUrl();
      return c.json({ authUrl });
    }

    if (action === 'callback') {
      const code = c.req.query('code');
      if (!code) {
        return c.json({ error: '인증 코드가 필요합니다.' }, 400);
      }
      const tokens = await getYouTubeTokens(code);
      // 토큰 저장 로직 필요 (사용자별로 저장)
      return c.json({ success: true, tokens });
    }

    if (action === 'channel') {
      // 관리자용: 기본 채널 정보 조회 (API Key 사용)
      const channel = await getUserChannel(process.env.YOUTUBE_API_KEY || '');
      return c.json({ channel });
    }

    if (action === 'search') {
      const targetChannelId = channelId || defaultChannelId;

      if (query) {
        // 키워드 검색
        const result = await searchVideosByKeyword(
          process.env.YOUTUBE_API_KEY || '',
          query,
          { maxResults, order, pageToken: pageToken || undefined }
        );
        return c.json(result);
      } else {
        // 채널 비디오 목록
        const result = await searchChannelVideos(
          process.env.YOUTUBE_API_KEY || '',
          targetChannelId,
          { maxResults, order, pageToken: pageToken || undefined }
        );
        return c.json(result);
      }
    }

    return c.json({ error: '잘못된 액션입니다.' }, 400);
  } catch (error) {
    console.error('YouTube API error:', error);
    return c.json({ error: 'YouTube API 호출 중 오류가 발생했습니다.' }, 500);
  }
});

// POST /api/admin/youtube/search
adminYoutubeSearch.post('/', async (c) => {
  const user = c.get('user');
  if (user.role !== 'ADMIN') {
    return c.json({ error: '관리자만 접근 가능합니다.' }, 403);
  }

  try {
    const body = await c.req.json();
    const { videoIds } = body;

    if (videoIds && Array.isArray(videoIds)) {
      // 선택된 비디오들을 TrainingVideo로 저장
      const results = [];
      for (const videoId of videoIds) {
        // 이미 존재하는지 확인
        const existing = await prisma.trainingVideo.findFirst({
          where: { youtubeUrl: { contains: videoId } },
        });

        if (!existing) {
          // 비디오 상세 정보 가져오기 (API Key 사용)
          // 실제로는 OAuth 토큰 사용 필요
          const video = await prisma.trainingVideo.create({
            data: {
              title: `비디오 ${videoId}`,
              youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
              description: '',
              isFeatured: false,
              order: 0,
            },
          });
          results.push(video);
        }
      }
      return c.json({ videos: results, message: `${results.length}개 비디오가 추가되었습니다.` });
    }

    return c.json({ error: 'videoIds 배열이 필요합니다.' }, 400);
  } catch (error) {
    console.error('Failed to add YouTube videos:', error);
    return c.json({ error: '비디오 추가에 실패했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// YouTube helpers (ported from src/lib/youtube.ts)
// ---------------------------------------------------------------------------

const YOUTUBE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID || '';
const YOUTUBE_CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET || '';
const YOUTUBE_REDIRECT_URI = process.env.YOUTUBE_REDIRECT_URI || 'http://localhost:3001/api/auth/youtube/callback';

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube.force-ssl',
];

interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  channelTitle: string;
  duration?: string;
  viewCount?: number;
}

interface YouTubeChannel {
  channelId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount?: number;
  videoCount?: number;
}

function getYouTubeAuthUrl(): string {
  const oauth2Client = new google.auth.OAuth2(
    YOUTUBE_CLIENT_ID,
    YOUTUBE_CLIENT_SECRET,
    YOUTUBE_REDIRECT_URI
  );

  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
}

async function getYouTubeTokens(code: string): Promise<{
  access_token: string;
  refresh_token: string;
  expiry_date: number;
}> {
  const oauth2Client = new google.auth.OAuth2(
    YOUTUBE_CLIENT_ID,
    YOUTUBE_CLIENT_SECRET,
    YOUTUBE_REDIRECT_URI
  );

  const { tokens } = await oauth2Client.getToken(code);
  return {
    access_token: tokens.access_token as string,
    refresh_token: tokens.refresh_token as string,
    expiry_date: tokens.expiry_date as number,
  };
}

async function getUserChannel(accessToken: string): Promise<YouTubeChannel | null> {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const youtube = google.youtube({ version: 'v3', auth });

  try {
    const response = await youtube.channels.list({
      part: ['snippet', 'statistics'],
      mine: true,
    });

    if (!response.data.items || response.data.items.length === 0) {
      return null;
    }

    const channel = response.data.items[0];
    return {
      channelId: channel.id!,
      title: channel.snippet?.title || '',
      description: channel.snippet?.description || '',
      thumbnailUrl: channel.snippet?.thumbnails?.default?.url || '',
      subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
      videoCount: parseInt(channel.statistics?.videoCount || '0'),
    };
  } catch (error) {
    console.error('Failed to get user channel:', error);
    return null;
  }
}

async function searchChannelVideos(
  accessToken: string,
  channelId: string,
  options: {
    maxResults?: number;
    order?: 'date' | 'rating' | 'relevance' | 'title' | 'viewCount';
    pageToken?: string;
  } = {}
): Promise<{ videos: YouTubeVideo[]; nextPageToken?: string }> {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const youtube = google.youtube({ version: 'v3', auth });

  try {
    const searchResponse = await youtube.search.list({
      part: ['snippet'],
      channelId,
      type: ['video'],
      maxResults: options.maxResults || 50,
      order: options.order || 'date',
      pageToken: options.pageToken,
    });

    const videoIds = searchResponse.data.items?.map(item => item.id?.videoId).filter((id): id is string => id != null) || [];

    if (videoIds.length === 0) {
      return { videos: [], nextPageToken: searchResponse.data.nextPageToken ?? undefined };
    }

    const videosResponse = await youtube.videos.list({
      part: ['snippet', 'contentDetails', 'statistics'],
      id: videoIds,
    });

    const videos: YouTubeVideo[] = (videosResponse.data.items || []).map(video => ({
      videoId: video.id!,
      title: video.snippet?.title || '',
      description: video.snippet?.description || '',
      thumbnailUrl: video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.default?.url || '',
      publishedAt: video.snippet?.publishedAt || '',
      channelTitle: video.snippet?.channelTitle || '',
      duration: video.contentDetails?.duration ?? undefined,
      viewCount: parseInt(video.statistics?.viewCount || '0'),
    }));

    return {
      videos,
      nextPageToken: searchResponse.data.nextPageToken ?? undefined,
    };
  } catch (error) {
    console.error('Failed to search channel videos:', error);
    return { videos: [], nextPageToken: undefined };
  }
}

async function searchVideosByKeyword(
  accessToken: string,
  query: string,
  options: {
    maxResults?: number;
    order?: 'date' | 'rating' | 'relevance' | 'title' | 'viewCount';
    pageToken?: string;
  } = {}
): Promise<{ videos: YouTubeVideo[]; nextPageToken?: string }> {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const youtube = google.youtube({ version: 'v3', auth });

  try {
    const searchResponse = await youtube.search.list({
      part: ['snippet'],
      q: query,
      type: ['video'],
      maxResults: options.maxResults || 50,
      order: options.order || 'relevance',
      pageToken: options.pageToken,
      videoEmbeddable: 'true',
      videoSyndicated: 'true',
    });

    const videoIds = searchResponse.data.items?.map(item => item.id?.videoId).filter((id): id is string => id != null) || [];

    if (videoIds.length === 0) {
      return { videos: [], nextPageToken: searchResponse.data.nextPageToken ?? undefined };
    }

    const videosResponse = await youtube.videos.list({
      part: ['snippet', 'contentDetails', 'statistics'],
      id: videoIds,
    });

    const videos: YouTubeVideo[] = (videosResponse.data.items || []).map(video => ({
      videoId: video.id!,
      title: video.snippet?.title || '',
      description: video.snippet?.description || '',
      thumbnailUrl: video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.default?.url || '',
      publishedAt: video.snippet?.publishedAt || '',
      channelTitle: video.snippet?.channelTitle || '',
      duration: video.contentDetails?.duration ?? undefined,
      viewCount: parseInt(video.statistics?.viewCount || '0'),
    }));

    return {
      videos,
      nextPageToken: searchResponse.data.nextPageToken ?? undefined,
    };
  } catch (error) {
    console.error('Failed to search videos by keyword:', error);
    return { videos: [], nextPageToken: undefined };
  }
}
