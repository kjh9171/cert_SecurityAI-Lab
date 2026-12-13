'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import Link from '@/lib/router-link';
import { copyToClipboard } from '@/lib/security-utils';
import type { IsmsStatus, Severity, VulnerabilityStatus } from '@/types/security';

export function Panel({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`rounded-lg border border-[#e2e8f0] bg-white ${className}`}>
      {children}
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#eef2f6] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#059669]">{eyebrow}</p>
        )}
        <h2 className="mt-0.5 break-keep text-[15px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          {title}
        </h2>
        {description && (
          <p className="mt-1 break-keep text-[12px] leading-5 text-[#64748b]">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const KPI_ACCENTS: Record<'emerald' | 'amber' | 'red' | 'sky' | 'slate', string> = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  red: 'border-red-200 bg-red-50 text-red-700',
  sky: 'border-sky-200 bg-sky-50 text-sky-700',
  slate: 'border-slate-200 bg-slate-50 text-slate-700',
};

export function KpiCard({
  label,
  value,
  hint,
  icon,
  accent = 'emerald',
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  accent?: keyof typeof KPI_ACCENTS;
}) {
  return (
    <div className="rounded-lg border border-[#e2e8f0] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="break-keep font-mono text-[12px] uppercase tracking-[0.1em] text-[#64748b]">{label}</p>
        {icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${KPI_ACCENTS[accent]}`}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 text-[26px] font-semibold leading-none tracking-[-0.04em] text-[#0f172a]">{value}</p>
      {hint && <p className="mt-2 break-keep text-[12px] leading-4 text-[#94a3b8]">{hint}</p>}
    </div>
  );
}

const SEVERITY_TONE: Record<Severity, string> = {
  CRITICAL: 'border-red-200 bg-red-50 text-red-700',
  HIGH: 'border-orange-200 bg-orange-50 text-orange-700',
  MEDIUM: 'border-amber-200 bg-amber-50 text-amber-700',
  LOW: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const VULN_TONE: Record<VulnerabilityStatus, string> = {
  VULNERABLE: 'border-red-200 bg-red-50 text-red-700',
  SAFE: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  MANUAL: 'border-slate-200 bg-slate-50 text-slate-600',
};

const ISMS_TONE: Record<IsmsStatus, string> = {
  Y: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  P: 'border-amber-200 bg-amber-50 text-amber-700',
  N: 'border-red-200 bg-red-50 text-red-700',
  NA: 'border-slate-200 bg-slate-50 text-slate-600',
};

export function SeverityPill({ severity }: { severity: Severity }) {
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[12px] font-medium ${SEVERITY_TONE[severity]}`}>
      {severity}
    </span>
  );
}

export function VulnerabilityPill({ status }: { status: VulnerabilityStatus }) {
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[12px] ${VULN_TONE[status]}`}>
      {status === 'VULNERABLE' ? '취약' : status === 'SAFE' ? '양호' : '수동 점검'}
    </span>
  );
}

export function IsmsPill({ status }: { status: IsmsStatus }) {
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[12px] ${ISMS_TONE[status]}`}>
      {status === 'NA' ? 'N/A' : status}
    </span>
  );
}

export function ScoreBar({
  score,
  label,
  tone = 'emerald',
}: {
  score: number;
  label?: string;
  tone?: 'emerald' | 'amber' | 'red';
}) {
  const color = tone === 'red' ? 'bg-red-500' : tone === 'amber' ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[12px] text-[#64748b]">{label ?? '보안 점수'}</span>
        <span className="font-mono text-[12px] font-semibold text-[#0f172a]">{score}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f6]">
        <div className={`h-full rounded-full transition-[width] duration-500 ${color}`} style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
      </div>
    </div>
  );
}

export function CopyButton({
  value,
  label = '복사',
  className = '',
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyToClipboard(value);
        if (!ok) return;
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
      className={`inline-flex items-center gap-1 rounded-md border border-[#e2e8f0] bg-white px-2 py-1 text-[12px] font-medium text-[#475569] transition-colors hover:border-emerald-300 hover:text-emerald-700 ${className}`}
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? '복사됨' : label}
    </button>
  );
}

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  width = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`w-full ${width} rounded-lg border border-[#e2e8f0] bg-white shadow-xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-[#eef2f6] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#0f172a]">{title}</h3>
            {description && <p className="mt-1 break-keep text-[12px] leading-5 text-[#64748b]">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-md p-1 text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#334155]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-[#eef2f6] px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[130] flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="닫기" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div ref={panelRef} className="relative flex h-full w-full max-w-[520px] flex-col border-l border-[#e2e8f0] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#eef2f6] px-5 py-4">
          <div className="min-w-0">
            <h3 className="break-keep text-[15px] font-semibold text-[#0f172a]">{title}</h3>
            {subtitle && <p className="mt-1 break-keep text-[12px] text-[#64748b]">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-md p-1 text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#334155]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-[#eef2f6] px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyWorkspace({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">{icon}</div>
      <p className="break-keep text-[14px] font-semibold text-[#0f172a]">{title}</p>
      <p className="mt-1.5 max-w-md break-keep text-[12px] leading-5 text-[#64748b]">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

const PRIMARY_BUTTON_CLASS =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50';
const SECONDARY_BUTTON_CLASS =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#e2e8f0] bg-white px-3.5 text-[12px] font-medium text-[#475569] transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50';

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${PRIMARY_BUTTON_CLASS} ${className}`}>
      {children}
    </button>
  );
}

export function PrimaryLink({
  href,
  children,
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`${PRIMARY_BUTTON_CLASS} ${className}`}>
      {children}
    </Link>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${SECONDARY_BUTTON_CLASS} ${className}`}>
      {children}
    </button>
  );
}

export function SecondaryLink({
  href,
  children,
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`${SECONDARY_BUTTON_CLASS} ${className}`}>
      {children}
    </Link>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  error,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[#475569]">{label}</span>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`h-9 w-full rounded-md border bg-white px-3 text-[12px] text-[#0f172a] outline-none transition-colors placeholder:text-[#b6c2d2] focus:border-emerald-500 disabled:bg-[#f8fafc] disabled:text-[#94a3b8] ${
          error ? 'border-red-300' : 'border-[#e2e8f0]'
        }`}
      />
      {error && <span className="mt-1 block text-[12px] text-red-600">{error}</span>}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[#475569]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-md border border-[#e2e8f0] bg-white px-2 text-[12px] text-[#0f172a] outline-none focus:border-emerald-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = '확인',
  tone = 'danger',
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      width="max-w-md"
      footer={
        <>
          <SecondaryButton onClick={onClose}>취소</SecondaryButton>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`inline-flex h-9 items-center justify-center rounded-md px-3.5 text-[12px] font-semibold text-white ${
              tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="break-keep text-[12px] leading-5 text-[#475569]">{description}</p>
    </Modal>
  );
}

export function Alert({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  children: React.ReactNode;
}) {
  const styles = {
    info: 'border-sky-200 bg-sky-50 text-sky-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    danger: 'border-red-200 bg-red-50 text-red-800',
  }[tone];
  return <div className={`rounded-md border px-3 py-2 text-[12px] leading-5 ${styles}`}>{children}</div>;
}
