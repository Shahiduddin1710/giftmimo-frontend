const MAX_PAISE = 1_000_000_000; // ₹1,00,00,000

/**
 * Formats integer paise using Indian numbering grouping (e.g. 150000 -> ₹1,500).
 */
export function formatPaiseToInr(amountPaise: number): string {
  const safePaise = Number.isFinite(amountPaise) ? Math.trunc(amountPaise) : 0;
  const sign = safePaise < 0 ? '-' : '';
  const abs = Math.abs(safePaise);
  const whole = Math.floor(abs / 100);
  const paise = abs % 100;

  const digits = String(whole);
  let grouped = digits;
  if (digits.length > 3) {
    const lastThree = digits.slice(-3);
    const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    grouped = `${rest},${lastThree}`;
  }

  if (paise === 0) {
    return `${sign}₹${grouped}`;
  }
  return `${sign}₹${grouped}.${String(paise).padStart(2, '0')}`;
}

/**
 * Parses a decimal rupee input strictly into integer paise without float drift.
 */
export function parseInrInputToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, '').trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const [wholePart, fracPart = ''] = cleaned.split('.');
  const paise = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise <= 0 || paise > MAX_PAISE) {
    return null;
  }
  return paise;
}

export function paiseToEditableRupees(amountPaise: number): string {
  const safe = Math.max(0, Math.trunc(amountPaise));
  const whole = Math.floor(safe / 100);
  const paise = safe % 100;
  return paise === 0 ? String(whole) : `${whole}.${String(paise).padStart(2, '0')}`;
}
