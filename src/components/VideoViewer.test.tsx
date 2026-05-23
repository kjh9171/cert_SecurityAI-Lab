import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import VideoViewer from './VideoViewer';

describe('VideoViewer Component', () => {
  it('renders an iframe with correct embed URL for standard YouTube watch URL', () => {
    const videoUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    render(<VideoViewer videoUrl={videoUrl} />);

    const iframe = screen.getByTitle(/YouTube Video/);
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute(
      'src',
      expect.stringContaining('youtube.com/embed/dQw4w9WgXcQ')
    );
  });

  it('renders an iframe for shortened youtu.be URL', () => {
    const videoUrl = 'https://youtu.be/dQw4w9WgXcQ';
    render(<VideoViewer videoUrl={videoUrl} />);

    const iframe = screen.getByTitle(/YouTube Video/);
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute(
      'src',
      expect.stringContaining('youtube.com/embed/dQw4w9WgXcQ')
    );
  });

  it('renders an iframe for embed URL format', () => {
    const videoUrl = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
    render(<VideoViewer videoUrl={videoUrl} />);

    const iframe = screen.getByTitle(/YouTube Video/);
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute(
      'src',
      expect.stringContaining('youtube.com/embed/dQw4w9WgXcQ')
    );
  });

  it('renders error message for an invalid YouTube URL', () => {
    const videoUrl = 'https://example.com/invalid-video';
    render(<VideoViewer videoUrl={videoUrl} />);

    expect(screen.getByText(/Error: Invalid video URL provided./)).toBeInTheDocument();
    expect(screen.queryByTitle(/YouTube Video/)).not.toBeInTheDocument();
  });

  it('renders error message for empty string URL', () => {
    const videoUrl = '';
    render(<VideoViewer videoUrl={videoUrl} />);

    expect(screen.getByText(/Error: Invalid video URL provided./)).toBeInTheDocument();
    expect(screen.queryByTitle(/YouTube Video/)).not.toBeInTheDocument();
  });

  it('renders an iframe with autoplay=0 and rel=0 parameters', () => {
    const videoUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    render(<VideoViewer videoUrl={videoUrl} />);

    const iframe = screen.getByTitle(/YouTube Video/);
    expect(iframe).toHaveAttribute(
      'src',
      expect.stringContaining('autoplay=0')
    );
    expect(iframe).toHaveAttribute(
      'src',
      expect.stringContaining('rel=0')
    );
  });

  it('has allowFullScreen attribute on iframe', () => {
    const videoUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    render(<VideoViewer videoUrl={videoUrl} />);

    const iframe = screen.getByTitle(/YouTube Video/);
    expect(iframe).toHaveAttribute('allowFullScreen');
  });

  it('passes additional allowed attributes to iframe', () => {
    const videoUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    render(<VideoViewer videoUrl={videoUrl} />);

    const iframe = screen.getByTitle(/YouTube Video/);
    expect(iframe).toHaveAttribute('allow', expect.stringContaining('accelerometer'));
    expect(iframe).toHaveAttribute('allow', expect.stringContaining('autoplay'));
    expect(iframe).toHaveAttribute('allow', expect.stringContaining('encrypted-media'));
  });
});
