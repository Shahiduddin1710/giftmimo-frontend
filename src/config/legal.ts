import { safePush, safeReplace } from '@/theme/navigation';

export type LegalDocumentType = 'terms' | 'privacy';

export interface LegalDocumentConfig {
  type: LegalDocumentType;
  title: string;
  subtitle: string;
  url: string;
  pathname: '/terms-and-conditions' | '/privacy-policy';
}

export const LEGAL_BASE_URL = 'https://giftmimo-app.onrender.com';

export const LEGAL_DOCUMENTS: Record<LegalDocumentType, LegalDocumentConfig> = {
  terms: {
    type: 'terms',
    title: 'Terms & Conditions',
    subtitle: 'Official terms for using GiftMimo',
    url: `${LEGAL_BASE_URL}/terms-and-conditions`,
    pathname: '/terms-and-conditions',
  },
  privacy: {
    type: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'How GiftMimo handles your family data',
    url: `${LEGAL_BASE_URL}/privacy-policy`,
    pathname: '/privacy-policy',
  },
};

export const LEGAL_DOCUMENT_LIST: readonly LegalDocumentConfig[] = [
  LEGAL_DOCUMENTS.terms,
  LEGAL_DOCUMENTS.privacy,
];

function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

/**
 * Resolves a route `type` parameter into a supported legal document type.
 */
export function resolveLegalDocumentType(
  rawType?: string | string[]
): LegalDocumentType | null {
  const value = Array.isArray(rawType) ? rawType[0] : rawType;
  if (!value) return null;

  const normalized = value.trim().toLowerCase();
  if (normalized === 'terms' || normalized === 'terms-and-conditions') {
    return 'terms';
  }
  if (normalized === 'privacy' || normalized === 'privacy-policy') {
    return 'privacy';
  }
  return null;
}

export function getLegalDocument(type: LegalDocumentType): LegalDocumentConfig {
  return LEGAL_DOCUMENTS[type];
}

/**
 * Returns the matching official legal document only if `rawUrl` matches the
 * trusted HTTPS origin and one of the two official legal paths.
 */
export function getLegalDocumentByUrl(rawUrl: string): LegalDocumentConfig | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || parsed.origin !== LEGAL_BASE_URL) {
      return null;
    }
    const normalizedPath = normalizePathname(parsed.pathname);
    return (
      LEGAL_DOCUMENT_LIST.find((doc) => doc.pathname === normalizedPath) ?? null
    );
  } catch {
    return null;
  }
}

export function isTrustedLegalUrl(rawUrl: string): boolean {
  return getLegalDocumentByUrl(rawUrl) !== null;
}

export function getLegalRoute(type: LegalDocumentType) {
  return {
    pathname: '/legal' as const,
    params: { type },
  };
}

export function openLegalDocument(type: LegalDocumentType): void {
  safePush(getLegalRoute(type));
}

export function replaceWithLegalDocument(type: LegalDocumentType): void {
  safeReplace(getLegalRoute(type));
}
