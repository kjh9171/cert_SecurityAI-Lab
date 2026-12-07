interface WordmarkProps {
  className?: string;
}

/**
 * Typographic wordmark. No icon container, no gradient: the brand is carried
 * by the type itself.
 */
export default function Wordmark({ className = '' }: WordmarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 leading-none ${className}`}>
      <span className="text-[15px] font-semibold tracking-[-0.045em] text-current">CERT</span>
      <span aria-hidden className="h-3 w-px bg-current opacity-25" />
      <span className="lp-mono text-[9px] text-current opacity-60">Security AI Lab</span>
    </span>
  );
}
