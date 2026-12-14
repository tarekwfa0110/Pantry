const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type OpenverseTag = { name?: string };
type OpenverseImage = {
  id: string;
  title?: string;
  thumbnail?: string;
  url?: string;
  foreign_landing_url?: string;
  creator?: string;
  creator_url?: string;
  license?: string;
  license_version?: string;
  license_url?: string;
  width?: number;
  height?: number;
  tags?: OpenverseTag[];
};

const SEARCH_ALIASES: Record<string, string[]> = {
  'طماطم': ['tomato', 'tomatoes'],
  'بندورة': ['tomato', 'tomatoes'],
  'بطاطس': ['potato', 'potatoes'],
  'بطاطا': ['potato', 'potatoes'],
  'بصل': ['onion', 'onions'],
  'خيار': ['cucumber', 'cucumbers'],
  'جزر': ['carrot', 'carrots'],
  'تفاح': ['apple', 'apples'],
  'موز': ['banana', 'bananas'],
  'برتقال': ['orange', 'oranges'],
  'فراولة': ['strawberry', 'strawberries'],
  'ليمون': ['lemon', 'lemons'],
  'ثوم': ['garlic'],
  'فلفل': ['bell pepper', 'pepper'],
  'خس': ['lettuce'],
  'باذنجان': ['eggplant', 'aubergine'],
};

const EXCLUDED_TITLE_TERMS = [
  'poster', 'infographic', 'logo', 'banner', 'label', 'packaging',
  'menu', 'recipe', 'advertisement', 'clipart', 'icon', 'screenshot',
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function matchesTerm(value: string, terms: string[]) {
  const normalized = normalize(value);
  return terms.some((term) => {
    const needle = normalize(term);
    return normalized.includes(needle) || normalized.split(' ').some((word) => word === needle || (needle.length > 4 && word.startsWith(needle.slice(0, -1))));
  });
}

function rankImage(image: OpenverseImage, terms: string[]) {
  const title = normalize(image.title ?? '');
  const tags = (image.tags ?? []).map((tag) => normalize(tag.name ?? '')).join(' ');
  if (!title && !tags) return -1;
  if (EXCLUDED_TITLE_TERMS.some((term) => title.includes(term))) return -1;
  if (title.length > 90 || (/[\\u0600-\\u06FF]/.test(title) && title.split(' ').length > 5)) return -1;

  const titleMatch = matchesTerm(title, terms);
  const tagMatch = matchesTerm(tags, terms);
  if (!titleMatch && !tagMatch) return -1;

  const width = image.width ?? 0;
  const height = image.height ?? 0;
  if (width < 300 || height < 220) return -1;
  const ratio = width / height;
  if (ratio < 0.45 || ratio > 2.2) return -1;

  return (titleMatch ? 3 : 1) + (title === normalize(terms[0]) ? 2 : 0) + Math.min(width * height / 2_000_000, 1);
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const pageSize = Math.min(Math.max(Number(body.pageSize) || 6, 1), 6);
    if (!query || query.length > 120) return json({ error: 'Query must be between 1 and 120 characters.' }, 400);

    const normalizedQuery = normalize(query);
    const terms = SEARCH_ALIASES[normalizedQuery] ?? [query];
    const searchQuery = terms[0];
    const params = new URLSearchParams({
      q: searchQuery,
      page_size: '40',
      mature: 'false',
    });
    const response = await fetch(`https://api.openverse.org/v1/images/?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 429) return json({ error: 'Image search is temporarily rate limited. Try again shortly.' }, 429);
    if (!response.ok) return json({ error: 'Image search is unavailable right now. Please try again.' }, 502);

    const payload = await response.json();
    const ranked = (Array.isArray(payload.results) ? payload.results : [])
      .filter((image: OpenverseImage) => image.id && image.thumbnail && image.url && image.foreign_landing_url)
      .map((image: OpenverseImage) => ({ image, score: rankImage(image, terms) }))
      .filter((item: { image: OpenverseImage; score: number }) => item.score >= 0)
      .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
      .slice(0, pageSize)
      .map(({ image }: { image: OpenverseImage }) => ({
        id: image.id,
        title: image.title ?? '',
        thumbnail: image.thumbnail,
        url: image.url,
        source_url: image.foreign_landing_url,
        creator: image.creator ?? null,
        creator_url: image.creator_url ?? null,
        license: image.license ?? null,
        license_version: image.license_version ?? null,
        license_url: image.license_url ?? null,
        width: image.width ?? null,
        height: image.height ?? null,
      }));

    return json({ results: ranked });
  } catch (error) {
    console.error('search-item-images failed', error);
    return json({ error: 'Could not search for images. Please try again.' }, 500);
  }
});
