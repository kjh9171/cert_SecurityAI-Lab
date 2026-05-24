import React from 'react';
import Link from 'next/link';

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
    <header className="bg-[--bg-base]/60 backdrop-blur-sm border-b border-[--border-default] h-14">
      <div className="flex h-full items-center justify-between px-6">
        {/* Left: Title and Breadcrumb */}
        <div className="flex flex-col">
          <h1 className="text-[--text-primary] font-semibold text-lg">{title}</h1>
          {showBreadcrumb && breadcrumbItems.length > 0 && (
            <div className="flex items-center gap-1 text-[--text-secondary] text-sm">
              {breadcrumbItems.map((item, index) => (
                <React.Fragment key={item.name}>
                  <Link href={item.href} className="hover:text-[--text-primary] transition-colors">
                    {item.name}
                  </Link>
                  {index < breadcrumbItems.length - 1 && <span className="mx-1">&gt;</span>}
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