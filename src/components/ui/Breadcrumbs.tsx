'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';
import Link from '@/lib/router-link';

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

export function Breadcrumbs({ items, className = '', separator = <ChevronRight className="w-3 h-3 text-[#929292]" /> }: BreadcrumbsProps) {
  return (
    <nav className={`flex min-w-0 items-center gap-2 font-mono text-[11px] tracking-[0.04em] ${className}`} aria-label="브레드크럼">
      <ol className="flex min-w-0 items-center gap-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex min-w-0 items-center gap-2">
            {index > 0 && (
              <span className="flex-shrink-0 text-[#929292]" aria-hidden="true">
                {separator}
              </span>
            )}
            {item.isActive || index === items.length - 1 ? (
              <span
                className="max-w-[140px] truncate font-medium text-[#1a1a1a] sm:max-w-[200px]"
                aria-current={item.isActive || index === items.length - 1 ? 'page' : undefined}
              >
                {item.label}
              </span>
            ) : item.href ? (
              <Link
                href={item.href}
                className="max-w-[140px] truncate text-[#6b6b6b] transition-colors duration-300 hover:text-[#10b981] sm:max-w-[200px]"
              >
                {item.label}
              </Link>
            ) : (
              <span className="max-w-[140px] truncate text-[#6b6b6b] sm:max-w-[200px]">{item.label}</span>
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

export function GapBreadcrumbs({ domain, area, controlCode, controlTitle }: GapBreadcrumbsProps) {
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
