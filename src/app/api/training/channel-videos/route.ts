import { NextResponse } from 'next/server';
import { google } from 'googleapis';

export const dynamic = 'force-dynamic';

const CHANNEL_HANDLE = '@certlab_SecuAI';
const CHANNEL_URL = 'https://www.youtube.com/@certlab_SecuAI';

export async function GET() {
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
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
      } as Parameters<typeof youtube.channels.list>[0] & { forHandle?: string });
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
      return NextResponse.json({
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

    return NextResponse.json({
      videos,
      channel: { handle: CHANNEL_HANDLE, url: CHANNEL_URL, id: channelId },
      configured: true,
    });
  } catch (error) {
    console.error('YouTube channel fetch failed:', error);
    return NextResponse.json({
      videos: [],
      channel: { handle: CHANNEL_HANDLE, url: CHANNEL_URL },
      configured: true,
      message: '채널 영상을 불러오는 중 오류가 발생했습니다. 채널에서 직접 시청해 주세요.',
    });
  }
}
