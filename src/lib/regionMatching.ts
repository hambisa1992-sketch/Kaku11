const REGION_ALIASES: Record<string, string[]> = {
  'addis-ababa': ['addis ababa', 'addis ababa city administration', 'finfinne'],
  oromia: ['oromia', 'oromia region', 'oromia regional state', 'east shewa', 'east shewa zone'],
  amhara: ['amhara', 'amhara region', 'amhara regional state'],
  tigray: ['tigray', 'tigray region', 'tigray regional state'],
  sidama: ['sidama', 'sidama region', 'sidama regional state'],
  'south-ethiopia': ['south ethiopia', 'south ethiopia region', 'south ethiopia regional state'],
  'central-ethiopia': ['central ethiopia', 'central ethiopia region', 'central ethiopia regional state'],
  'south-west-ethiopia': [
    'south west ethiopia',
    'southwest ethiopia',
    'south west ethiopia peoples region',
    'southwest ethiopia peoples region',
  ],
  somali: ['somali', 'somali region', 'somali regional state'],
  afar: ['afar', 'afar region', 'afar regional state'],
  'benishangul-gumuz': ['benishangul gumuz', 'benishangul-gumuz', 'benishangul gumuz regional state'],
  gambela: ['gambela', 'gambella', 'gambela peoples regional state'],
  harari: ['harari', 'harari region', 'harari peoples regional state'],
  'dire-dawa': ['dire dawa', 'dire dawa city administration'],
};

export function normalizeRegionKey(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+(zone|regional state|region|city administration|peoples|people)$/, '');
}

/**
 * Match only explicit administrative names/aliases.
 * Never infer a region from a capital city or a geographic feature.
 */
export function isRegionMatch(
  value: string | null | undefined,
  regionSlug: string,
  canonicalName: string
): boolean {
  if (!value) return false;
  const candidate = normalizeRegionKey(value);
  const allowed = [canonicalName, ...(REGION_ALIASES[regionSlug] || [])].map(normalizeRegionKey);
  return allowed.includes(candidate);
}
