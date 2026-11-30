/**
 * Money helper: stores amounts internally as integer paisa (1 BDT = 100 paisa)
 * to prevent floating-point rounding drift.
 */

export function toPaisa(bdt: number): number {
  if (!Number.isFinite(bdt)) return 0;
  return Math.round(bdt * 100);
}

export function fromPaisa(paisa: number): number {
  if (!Number.isFinite(paisa)) return 0;
  return paisa / 100;
}

/**
 * Formats an integer paisa amount as whole BDT with thousands separators (e.g. "3,000 BDT").
 */
export function formatBDT(paisa: number, showUnit = true): string {
  const roundedBDT = Math.round(fromPaisa(paisa));
  const formatted = roundedBDT.toLocaleString('en-US');
  return showUnit ? `${formatted} BDT` : formatted;
}

/**
 * Formats the live meal rate to 2 decimal places (e.g. "49.92 BDT"), or "—" if null.
 */
export function formatRateBDT(rateBDT: number | null, showUnit = true): string {
  if (rateBDT === null || !Number.isFinite(rateBDT)) {
    return '—';
  }
  const formatted = rateBDT.toFixed(2);
  return showUnit ? `${formatted} BDT` : formatted;
}

/**
 * Splits a deposit amount (in paisa) into mealPart and fixedPart using configured ratio.
 */
export function splitDepositPaisa(
  amountPaisa: number,
  mealFundPortion: number,
  monthlyDeposit: number
): { mealPart: number; fixedPart: number } {
  if (amountPaisa <= 0 || monthlyDeposit <= 0) {
    return { mealPart: 0, fixedPart: 0 };
  }
  const ratio = mealFundPortion / monthlyDeposit;
  const mealPart = Math.round(amountPaisa * ratio);
  const fixedPart = amountPaisa - mealPart;
  return { mealPart, fixedPart };
}
