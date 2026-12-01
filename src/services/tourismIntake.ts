/**
 * Normalization helpers for Ethiopia's tourism destination intake queue.
 * This is a candidate-match aid, not an assertion that two places are identical.
 */
export function normalizeTourismName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function isCompleteCoordinatePair(latitude?: number | null, longitude?: number | null): boolean {
  return Number.isFinite(latitude) && Number.isFinite(longitude) &&
    latitude! >= -90 && latitude! <= 90 && longitude! >= -180 && longitude! <= 180;
}
