import { Hono } from 'hono';
import type { Prisma } from '@prisma/client';
import { google } from 'googleapis';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';

const CHANNEL_HANDLE = '@certlab_SecuAI';
const CHANNEL_URL = 'https://www.youtube.com/@certlab_SecuAI';

const training = new Hono();

// GET /api/training/videos
training.get('/videos', async (c) => {
  try {
    const category = c.req.query('category');
    const query = c.req.query('q');

    const where: Prisma.TrainingVideoWhereInput = { isPublished: true };
    if (category) {
      where.category = category;
    }
    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ];
    }

    const [featured, videos, categories] = await Promise.all([
      prisma.trainingVideo.findFirst({
        where: { isPublished: true, isFeatured: true },
      }),
      prisma.trainingVideo.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
      }),
      prisma.trainingVideo.groupBy({
        by: ['category'],
        where: { isPublished: true, category: { not: null } },
        _count: { category: true },
      }),
    ]);

    return c.json({
      featured,
      videos,
      categories: categories.map((c) => ({
        name: c.category,
        count: c._count.category,
      })),
    });
  } catch (error) {
    console.error('Failed to fetch training videos:', error);
    return c.json({ error: 'Failed to fetch videos' }, 500);
  }
});

// GET /api/training/progress?videoIds=id1,id2,id3
training.get('/progress', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const videoIdsParam = c.req.query('videoIds');

    const where: Prisma.UserTrainingProgressWhereInput = { userId: user.id };
    if (videoIdsParam) {
      const videoIds = videoIdsParam.split(',').filter(Boolean);
      if (videoIds.length > 0) {
        where.videoId = { in: videoIds };
      }
    }

    const progress = await prisma.userTrainingProgress.findMany({ where });
    return c.json(progress);
  } catch (error) {
    console.error('Failed to fetch training progress:', error);
    return c.json({ error: 'Failed to fetch progress' }, 500);
  }
});

// POST /api/training/progress
// Body: { videoId: string, completed?: boolean }
training.post('/progress', requireSession, async (c) => {
  const user = c.get('user');

  try {
    const body = await c.req.json();
    const { videoId, completed } = body;

    if (!videoId) {
      return c.json({ error: 'videoId가 필요합니다.' }, 400);
    }

    const progress = await prisma.userTrainingProgress.upsert({
      where: {
        userId_videoId: {
          userId: user.id,
          videoId,
        },
      },
      update: {
        completed: completed !== undefined ? completed : true,
        watchedAt: new Date(),
      },
      create: {
        userId: user.id,
        videoId,
        completed: completed !== undefined ? completed : true,
      },
    });

    return c.json(progress);
  } catch (error) {
    console.error('Failed to update training progress:', error);
    return c.json({ error: 'Failed to update progress' }, 500);
  }
});

// GET /api/training/reviews
training.get('/reviews', async (c) => {
  try {
    const reviews = await prisma.trainingReview.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return c.json(reviews);
  } catch (error) {
    console.error('Failed to fetch training reviews:', error);
    return c.json({ error: 'Failed to fetch reviews' }, 500);
  }
});

// POST /api/training/reviews
training.post('/reviews', async (c) => {
  try {
    const body = await c.req.json();
    const { authorName, content, rating } = body;

    if (!authorName || typeof authorName !== 'string' || authorName.trim().length === 0) {
      return c.json({ error: '이름을 입력해주세요.' }, 400);
    }
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return c.json({ error: '내용을 입력해주세요.' }, 400);
    }
    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return c.json({ error: '평점은 1~5 사이의 정수여야 합니다.' }, 400);
    }

    const review = await prisma.trainingReview.create({
      data: {
        authorName: authorName.trim(),
        content: content.trim(),
        rating: ratingNum,
      },
    });

    return c.json(review, 201);
  } catch (error) {
    console.error('Failed to create training review:', error);
    return c.json({ error: '리뷰 등록에 실패했습니다.' }, 500);
  }
});

// GET /api/training/channel-videos
training.get('/channel-videos', async (c) => {
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return c.json({
      videos: [],
      channel: { handle: CHANNEL_HANDLE, url: CHANNEL_URL },
      configured: false,
      message: 'YouTube API 키가 설정되지 않아 채널 영상을 자동으로 불러올 수 없습니다. 채널에서 직접 시청해 주세요.',
    });
  }

  try {
    const youtube = google.youtube({ version: 'v3', auth: apiKey });

    // Resolve channel by handle
    let channelId: string | undefined;
    try {
      const ch = await youtube.channels.list({
        part: ['id', 'snippet', 'contentDetails'],
        forHandle: CHANNEL_HANDLE,
      });
      channelId = ch.data.items?.[0]?.id || undefined;
    } catch {
      // ignore and try fallback
    }

    if (!channelId) {
      // Fallback: search for channel
      const search = await youtube.search.list({
        part: ['snippet'],
        q: CHANNEL_HANDLE,
        type: ['channel'],
        maxResults: 1,
      });
      channelId = search.data.items?.[0]?.snippet?.channelId || undefined;
    }

    if (!channelId) {
      return c.json({
        videos: [],
        channel: { handle: CHANNEL_HANDLE, url: CHANNEL_URL },
        configured: true,
        message: '채널 정보를 찾을 수 없습니다.',
      });
    }

    const list = await youtube.search.list({
      part: ['snippet'],
      channelId,
      type: ['video'],
      order: 'date',
      maxResults: 12,
    });

    const videoIds = (list.data.items || [])
      .map((it) => it.id?.videoId)
      .filter((v): v is string => !!v);

    let details: Array<{
      id?: string | null;
      snippet?: { title?: string | null; description?: string | null; thumbnails?: { high?: { url?: string | null } | null; medium?: { url?: string | null } | null } | null; publishedAt?: string | null; channelTitle?: string | null } | null;
    }> = [];
    if (videoIds.length > 0) {
      const v = await youtube.videos.list({
        part: ['snippet', 'contentDetails', 'statistics'],
        id: videoIds,
      });
      details = v.data.items || [];
    }

    const videos = details.map((video) => ({
      videoId: video.id,
      title: video.snippet?.title || '',
      description: video.snippet?.description || '',
      thumbnailUrl: video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.medium?.url || '',
      publishedAt: video.snippet?.publishedAt || '',
      channelTitle: video.snippet?.channelTitle || '',
      url: `https://www.youtube.com/watch?v=${video.id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${video.id}`,
    }));

    return c.json({
      videos,
      channel: { handle: CHANNEL_HANDLE, url: CHANNEL_URL, id: channelId },
      configured: true,
    });
  } catch (error) {
    console.error('YouTube channel fetch failed:', error);
    return c.json({
      videos: [],
      channel: { handle: CHANNEL_HANDLE, url: CHANNEL_URL },
      configured: true,
      message: '채널 영상을 불러오는 중 오류가 발생했습니다. 채널에서 직접 시청해 주세요.',
    });
  }
});

export default training;
