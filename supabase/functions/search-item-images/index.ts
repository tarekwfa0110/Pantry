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
  category?: 'photograph' | 'illustration' | 'digitized_artwork' | string;
  fields_matched?: string[];
  tags?: OpenverseTag[];
};

type SearchMode = 'q' | 'title' | 'tags';

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function tokens(value: string) {
  return normalize(value).split(/\s+/).filter(Boolean);
}

function scoreImage(image: OpenverseImage, query: string) {
  const normalizedQuery = normalize(query);
  const queryTokens = tokens(query);
  const title = normalize(image.title ?? '');
  const tags = (image.tags ?? []).map((tag) => normalize(tag.name ?? '')).filter(Boolean);
  const titleTokens = tokens(title);
  const matchedFields = new Set((image.fields_matched ?? []).map((field) => field.toLowerCase()));

  const titleExact = title === normalizedQuery;
  const titlePhrase = Boolean(normalizedQuery && title.includes(normalizedQuery));
  const titleCoverage = queryTokens.length
    ? queryTokens.filter((token) => titleTokens.includes(token)).length / queryTokens.length
    : 0;
  const tagCoverage = queryTokens.length
    ? queryTokens.filter((token) => tags.some((tag) => tokens(tag).includes(token))).length / queryTokens.length
    : 0;
  const combinedCoverage = queryTokens.length
    ? queryTokens.filter((token) =>
        titleTokens.includes(token) || tags.some((tag) => tokens(tag).includes(token)),
      ).length / queryTokens.length
    : 0;

  // Openverse's multi-word tag search can match only one word. Require most
  // of the user's query to appear in the title or tags to avoid loose matches.
  const minimumCoverage = queryTokens.length > 1 ? 0.66 : 1;
  if (combinedCoverage < minimumCoverage) return -1;

  let score = 0;
  if (titleExact) score += 12;
  else if (titlePhrase) score += 9;
  score += titleCoverage * 6;
  score += tagCoverage * 4;
  if (matchedFields.has('title')) score += 2;
  if (matchedFields.has('tags')) score += 1.5;

  // Keep both photographs and illustrations. Relevance matters more than
  // the media style, with a slight preference for ordinary photos on ties.
  if (image.category === 'photograph') score += 0.35;
  if (image.category === 'illustration') score += 0.25;
  if (image.category === 'digitized_artwork') score += 0.05;

  const width = image.width ?? 0;
  const height = image.height ?? 0;
  if (width < 200 || height < 150) return -1;
  const ratio = width / height;
  if (ratio < 0.2 || ratio > 5) return -1;
  score += Math.min((width * height) / 1_500_000, 1);

  return score;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function searchOpenverse(query: string, mode: SearchMode) {
  const params = new URLSearchParams({
    [mode]: query,
    page_size: '20',
    mature: 'false',
    filter_dead: 'true',
    category: 'photograph,illustration,digitized_artwork',
    size: 'medium,large',
  });

  const response = await fetch(`https://api.openverse.org/v1/images/?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error(`Openverse ${mode} search failed with status ${response.status}`);
  }

  const payload = await response.json();
  return (Array.isArray(payload.results) ? payload.results : []) as OpenverseImage[];
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const pageSize = Math.min(Math.max(Number(body.pageSize) || 6, 1), 6);
    if (!query || query.length > 120) {
      return json({ error: 'Query must be between 1 and 120 characters.' }, 400);
    }

    // Openverse's general query, title-only, and tag-only searches have
    // different ranking behavior. Merge them so a strong tag match is not
    // hidden by the API's heavy title-match weighting.
    const searches = await Promise.allSettled([
      searchOpenverse(query, 'q'),
      searchOpenverse(query, 'title'),
      searchOpenverse(query, 'tags'),
    ]);

    const images = new Map<string, OpenverseImage>();
    let successfulSearches = 0;
    for (const result of searches) {
      if (result.status !== 'fulfilled') {
        console.warn('An Openverse search mode failed', result.reason);
        continue;
      }
      successfulSearches += 1;
      for (const image of result.value) {
        if (image.id && !images.has(image.id)) images.set(image.id, image);
      }
    }

    if (successfulSearches === 0) {
      return json({ error: 'Image search is unavailable right now. Please try again.' }, 502);
    }

    const ranked = [...images.values()]
      .filter((image) => image.thumbnail && image.url && image.foreign_landing_url)
      .map((image) => ({ image, score: scoreImage(image, query) }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, pageSize)
      .map(({ image }) => ({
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
        category: image.category ?? 'photograph',
      }));

    return json({ results: ranked });
  } catch (error) {
    console.error('search-item-images failed', error);
    return json({ error: 'Could not search for images. Please try again.' }, 500);
  }
});
