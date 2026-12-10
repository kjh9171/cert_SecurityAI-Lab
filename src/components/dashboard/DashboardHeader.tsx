import React from 'react';
import Link from '@/lib/router-link';

interface DashboardHeaderProps {
  title: string;
  showBreadcrumb?: boolean;
  breadcrumbItems?: Array<{ name: string; href: string }>;
  showActions?: boolean;
  actions?: React.ReactNode;
}

export function DashboardHeader({ 
  title, 
  showBreadcrumb = true, 
  breadcrumbItems = [], 
  showActions = false, 
  actions 
}: DashboardHeaderProps) {
  return (
    <header className="h-14 border-b border-[#e5e7eb] bg-white/80 backdrop-blur-sm">
      <div className="flex h-full items-center justify-between px-6">
        {/* Left: Title and Breadcrumb */}
        <div className="flex flex-col">
          <h1 className="text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">{title}</h1>
          {showBreadcrumb && breadcrumbItems.length > 0 && (
            <div className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d]">
              {breadcrumbItems.map((item, index) => (
                <React.Fragment key={item.name}>
                  <Link href={item.href} className="transition-colors duration-300 hover:text-[#03c75a]">
                    {item.name}
                  </Link>
                  {index < breadcrumbItems.length - 1 && <span className="mx-1 text-[#9c9c9c]">/</span>}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
        
        {/* Right: Actions */}
        {showActions && actions && (
          <div className="flex items-center gap-3">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
