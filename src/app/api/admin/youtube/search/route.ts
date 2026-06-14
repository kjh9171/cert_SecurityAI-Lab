import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import {
  getYouTubeAuthUrl,
  getYouTubeTokens,
  getUserChannel,
  searchChannelVideos,
  searchVideosByKeyword,
} from '@/lib/youtube';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증 필요' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');
  const channelId = searchParams.get('channelId');
  const query = searchParams.get('q');
  const pageToken = searchParams.get('pageToken');
  const maxResults = parseInt(searchParams.get('maxResults') || '50');
  const order = searchParams.get('order') as 'date' | 'rating' | 'relevance' | 'title' | 'viewCount' || 'date';

  // 관리자만 접근 가능
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '관리자만 접근 가능합니다.' }, { status: 403 });
  }

  // YouTube OAuth 토큰이 필요하므로 DB에서 가져오기 (간단히 구현 - 실제로는 사용자별 토큰 저장 필요)
  // 여기서는 환경변수나 설정에서 기본 채널 ID를 사용
  const defaultChannelId = process.env.YOUTUBE_CHANNEL_ID || 'UCxxxxxxxxxxxxxxxxx'; // zerotrust-AI-Lab 채널 ID

  try {
    if (action === 'auth-url') {
      const authUrl = getYouTubeAuthUrl();
      return NextResponse.json({ authUrl });
    }

    if (action === 'callback') {
      const code = searchParams.get('code');
      if (!code) {
        return NextResponse.json({ error: '인증 코드가 필요합니다.' }, { status: 400 });
      }
      const tokens = await getYouTubeTokens(code);
      // 토큰 저장 로직 필요 (사용자별로 저장)
      return NextResponse.json({ success: true, tokens });
    }

    if (action === 'channel') {
      // 관리자용: 기본 채널 정보 조회 (API Key 사용)
      const channel = await getUserChannel(process.env.YOUTUBE_API_KEY || '');
      return NextResponse.json({ channel });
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
        return NextResponse.json(result);
      } else {
        // 채널 비디오 목록
        const result = await searchChannelVideos(
          process.env.YOUTUBE_API_KEY || '',
          targetChannelId,
          { maxResults, order, pageToken: pageToken || undefined }
        );
        return NextResponse.json(result);
      }
    }

    return NextResponse.json({ error: '잘못된 액션입니다.' }, { status: 400 });
  } catch (error) {
    console.error('YouTube API error:', error);
    return NextResponse.json({ error: 'YouTube API 호출 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '인증 필요' }, { status: 401 });
  }

  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: '관리자만 접근 가능합니다.' }, { status: 403 });
  }

  try {
    const body = await req.json();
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
      return NextResponse.json({ videos: results, message: `${results.length}개 비디오가 추가되었습니다.` });
    }

    return NextResponse.json({ error: 'videoIds 배열이 필요합니다.' }, { status: 400 });
  } catch (error) {
    console.error('Failed to add YouTube videos:', error);
    return NextResponse.json({ error: '비디오 추가에 실패했습니다.' }, { status: 500 });
  }
}