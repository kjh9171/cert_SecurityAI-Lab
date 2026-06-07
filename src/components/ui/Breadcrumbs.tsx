'use client';

import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import Link from 'next/link';

interface BreadcrumbItem {
  label: string;
  href?: string;
  isActive?: boolean;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  separator?: React.ReactNode;
}

export function Breadcrumbs({ items, className = '', separator = <ChevronRight className="w-4 h-4 text-[--text-muted]" /> }: BreadcrumbsProps) {
  return (
    <nav className={`flex items-center gap-2 text-sm ${className}`} aria-label="브레드크럼">
      <ol className="flex items-center gap-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            {index > 0 && (
              <span className="flex-shrink-0 text-[--text-muted]" aria-hidden="true">
                {separator}
              </span>
            )}
            {item.isActive || index === items.length - 1 ? (
              <span
                className="font-medium text-[--text-primary] truncate max-w-[200px]"
                aria-current={item.isActive || index === items.length - 1 ? 'page' : undefined}
              >
                {item.label}
              </span>
            ) : item.href ? (
              <Link
                href={item.href}
                className="text-[--text-secondary] hover:text-[--accent-cyan] transition-colors truncate max-w-[200px]"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-[--text-secondary] truncate max-w-[200px]">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

interface GapBreadcrumbsProps {
  domain?: string;
  area?: string;
  controlCode?: string;
  controlTitle?: string;
  onDomainClick?: () => void;
  onAreaClick?: () => void;
}

export function GapBreadcrumbs({ domain, area, controlCode, controlTitle, onDomainClick, onAreaClick }: GapBreadcrumbsProps) {
  const items: BreadcrumbItem[] = [
    { label: '갭분석', href: '/gap' },
  ];

  if (domain) {
    items.push({
      label: domain,
      href: '#',
      isActive: !area && !controlCode,
    });
  }

  if (area) {
    items.push({
      label: area,
      href: '#',
      isActive: !controlCode,
    });
  }

  if (controlCode) {
    items.push({
      label: controlCode,
      isActive: !controlTitle,
    });
  }

  if (controlTitle) {
    items.push({
      label: controlTitle,
      isActive: true,
    });
  }

  return (
    <Breadcrumbs
      items={items}
      className="mb-4"
    />
  );
}