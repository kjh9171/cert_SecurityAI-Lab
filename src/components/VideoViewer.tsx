import React from 'react';

interface VideoViewerProps {
  /** The URL of the YouTube video to embed. */
  videoUrl: string;
}

/**
 * A visually appealing and responsive component for embedding YouTube videos.
 * It intelligently extracts the video ID from various YouTube URL formats.
 *
 * Aesthetic Direction: Refined, Dark Mode inspired, focusing on clean typography and high contrast.
 */
const VideoViewer: React.FC<VideoViewerProps> = ({ videoUrl }) => {
  let videoId: string | null = null;

  // 1. Extract Video ID from URL
  try {
    const url = new URL(videoUrl);

    if (url.hostname.includes('youtube.com') || url.hostname.includes('youtu.be')) {
      if (url.searchParams.has('v')) {
        videoId = url.searchParams.get('v')!;
      } else if (url.pathname.includes('/watch')) {
        // Handle standard watch URL: https://www.youtube.com/watch?v=VIDEO_ID
        const match = url.pathname.match(/\/watch\?v=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
          videoId = match[1];
        } else {
          throw new Error("Could not parse video ID from standard watch URL.");
        }
      } else if (url.pathname.includes('/embed/')) {
        // Handle embed URL: https://www.youtube.com/embed/VIDEO_ID
        videoId = url.pathname.split('/').pop()!;
      } else if (url.hostname.includes('youtu.be')) {
        // Handle short URL: https://youtu.be/VIDEO_ID
        videoId = url.pathname.slice(1).split('/')[0];
      }

      if (!videoId) {
        throw new Error("Could not extract video ID from the provided URL.");
      }
    } else {
      throw new Error("Invalid YouTube URL format provided.");
    }

  } catch (error) {
    console.error("Error parsing video URL:", error);
    // Fallback to an error state if parsing fails
    return (
      <div className="video-viewer-error">
        <p>Error: Invalid video URL provided.</p>
        <p>Please ensure the link is a valid YouTube URL.</p>
      </div>
    );
  }

  // 2. Construct the embed URL
  // autoplay=0 prevents immediate playback, rel=0 hides related videos for a cleaner focus on the main video.
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0`;

  return (
    <div className="video-viewer">
      {/* The iframe handles the actual video embedding */}
      <iframe
        src={embedUrl}
        title={`YouTube Video: ${videoId || 'Unknown Video'}`}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="video-iframe"
      />
    </div>
  );
};

export default VideoViewer;