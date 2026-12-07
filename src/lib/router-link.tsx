import React from 'react';
import { Link as RouterLink } from 'react-router-dom';

type Href =
  | string
  | {
      pathname?: string;
      query?: Record<string, string | number | boolean | undefined | null>;
    };

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: Href;
  replace?: boolean;
  scroll?: boolean;
  prefetch?: boolean;
  legacyBehavior?: boolean;
  passHref?: boolean;
}

function toPath(href: Href): string {
  if (typeof href === 'string') return href;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(href.query ?? {})) {
    if (value !== undefined && value !== null) params.set(key, String(value));
  }
  const qs = params.toString();
  return `${href.pathname || '/'}${qs ? `?${qs}` : ''}`;
}

const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, replace, scroll, prefetch, legacyBehavior, passHref, children, ...props },
  ref,
) {
  const to = toPath(href);

  if (/^(https?:|mailto:|tel:)/.test(to)) {
    return (
      <a ref={ref} href={to} {...props}>
        {children}
      </a>
    );
  }

  if (legacyBehavior && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<{ href?: string }>, { href: to, ...props });
  }

  return (
    <RouterLink ref={ref} to={to} replace={replace} {...props}>
      {children}
    </RouterLink>
  );
});

export default Link;
