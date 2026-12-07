import { google } from 'googleapis';

const YOUTUBE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID || '';
const YOUTUBE_CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET || '';
const YOUTUBE_REDIRECT_URI = process.env.YOUTUBE_REDIRECT_URI || 'http://localhost:3001/api/auth/youtube/callback';

export const SCOPES = [
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube.force-ssl',
];

export interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  channelTitle: string;
  duration?: string;
  viewCount?: number;
}

export interface YouTubeChannel {
  channelId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount?: number;
  videoCount?: number;
}

export function getYouTubeAuthUrl(): string {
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

export async function getYouTubeTokens(code: string): Promise<{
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

export async function getUserChannel(accessToken: string): Promise<YouTubeChannel | null> {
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

export async function searchChannelVideos(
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

export async function searchVideosByKeyword(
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

export async function getVideoDetails(accessToken: string, videoIds: string[]): Promise<YouTubeVideo[]> {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const youtube = google.youtube({ version: 'v3', auth });

  try {
    const response = await youtube.videos.list({
      part: ['snippet', 'contentDetails', 'statistics'],
      id: videoIds,
    });

    return (response.data.items || []).map(video => ({
      videoId: video.id!,
      title: video.snippet?.title || '',
      description: video.snippet?.description || '',
      thumbnailUrl: video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.default?.url || '',
      publishedAt: video.snippet?.publishedAt || '',
      channelTitle: video.snippet?.channelTitle || '',
      duration: video.contentDetails?.duration ?? undefined,
      viewCount: parseInt(video.statistics?.viewCount || '0'),
    }));
  } catch (error) {
    console.error('Failed to get video details:', error);
    return [];
  }
}

export function formatDuration(isoDuration: string): string {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '';
  
  const hours = parseInt(match[1] || '0');
  const minutes = parseInt(match[2] || '0');
  const seconds = parseInt(match[3] || '0');
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function getEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}

export function getThumbnailUrl(videoId: string, quality: 'default' | 'medium' | 'high' | 'standard' | 'maxres' = 'high'): string {
  return `https://img.youtube.com/vi/${videoId}/${quality === 'default' ? 'default' : quality === 'medium' ? 'mqdefault' : quality === 'high' ? 'hqdefault' : quality === 'standard' ? 'sddefault' : 'maxresdefault'}.jpg`;
}