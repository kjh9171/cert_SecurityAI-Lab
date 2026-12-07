import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// Create a DOMPurify instance for server-side use
const window = new JSDOM('').window;
const purify = DOMPurify(window);

// Type for sanitize options - avoid DOMPurify.Config due to type issues
interface SanitizeHtmlOptions {
  ALLOWED_TAGS?: string[];
  ALLOWED_ATTR?: string[];
  ALLOW_DATA_ATTR?: boolean;
}

/**
 * Sanitize HTML content to prevent XSS attacks
 * @param dirty - Potentially unsafe HTML string
 * @param options - Sanitization configuration options
 * @returns Sanitized HTML string
 */
export function sanitizeHtml(dirty: string, options?: SanitizeHtmlOptions): string {
  if (!dirty || typeof dirty !== 'string') return '';
  const defaultConfig = {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'b', 'i',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'blockquote', 'code', 'pre', 'a', 'img', 'table', 'thead',
      'tbody', 'tr', 'th', 'td', 'div', 'span'
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'id', 'style'],
    ALLOW_DATA_ATTR: false,
  };
  const mergedConfig = { ...defaultConfig, ...options };
  return purify.sanitize(dirty, mergedConfig);
}

/**
 * Sanitize plain text input (removes all HTML tags)
 * @param input - Potentially unsafe text input
 * @returns Sanitized plain text
 */
export function sanitizeText(input: string | null | undefined): string {
  if (!input || typeof input !== 'string') return '';
  return purify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
}

/**
 * Sanitize object recursively - useful for API request bodies
 * @param obj - Object or array to sanitize
 * @returns Sanitized object or array
 */
export function sanitizeObject<T extends Record<string, unknown> | unknown[]>(obj: T): T {
  if (!obj || (typeof obj !== 'object' && !Array.isArray(obj))) return obj;
  
  // Handle arrays at top level
  if (Array.isArray(obj)) {
    return obj.map(item => 
      typeof item === 'string' ? sanitizeText(item) : 
      typeof item === 'object' && item !== null ? sanitizeObject(item as Record<string, unknown>) : item
    ) as T;
  }
  
  const sanitized: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      // For certain fields, allow basic HTML formatting
      const htmlFields = ['content', 'description', 'recommendation', 'remediation', 'evidence', 'assessment', 'operationDetail', 'relatedDocs', 'evidenceRecords', 'relatedEvidence'];
      if (htmlFields.includes(key)) {
        sanitized[key] = sanitizeHtml(value);
      } else {
        sanitized[key] = sanitizeText(value);
      }
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map(item => 
        typeof item === 'string' ? sanitizeText(item) : 
        typeof item === 'object' && item !== null ? sanitizeObject(item as Record<string, unknown>) : item
      );
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized as T;
}

/**
 * Middleware helper to sanitize request body
 * @param req - NextRequest object
 * @returns Sanitized body object
 */
export async function sanitizeRequestBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return sanitizeObject(body);
  } catch {
    return {};
  }
}

// Allowed tags and attributes for different content types
export const SANITIZE_CONFIG = {
  // For rich text content (reports, manuals, descriptions)
  richText: {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'b', 'i',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'blockquote', 'code', 'pre', 'a', 'img', 'table', 'thead',
      'tbody', 'tr', 'th', 'td', 'div', 'span', 'hr'
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'id', 'style', 'target'],
  },
  // For simple text fields (names, titles, etc.)
  plainText: {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  },
  // For markdown-like content
  markdown: {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'code', 'pre', 'blockquote',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a'
    ],
    ALLOWED_ATTR: ['href', 'title'],
  },
} as const;