'use client';

import React from 'react';
import { ProgressBar as NewProgressBar } from '@/components/ui/ProgressBar';

// Old variant → new variant mapping
const VARIANT_MAP: Record<string, 'success' | 'review' | 'pending' | 'rejected' | 'error'> = {
  default: 'pending',
  success: 'success',
  warning: 'review',
  danger: 'error',
};

interface OldProgressBarProps {
  progress: number;
  label?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
}

export function ProgressBar({ variant = 'default', ...props }: OldProgressBarProps) {
  return <NewProgressBar variant={VARIANT_MAP[variant] ?? 'pending'} {...props} />;
}
