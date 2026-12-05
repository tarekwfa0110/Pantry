const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
};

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

    const params = new URLSearchParams({ q: query, page_size: String(pageSize), mature: 'false' });
    const response = await fetch(`https://api.openverse.org/v1/images/?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 429) return json({ error: 'Image search is temporarily rate limited. Try again shortly.' }, 429);
    if (!response.ok) return json({ error: 'Openverse image search is unavailable right now.' }, 502);

    const payload = await response.json();
    const results = (Array.isArray(payload.results) ? payload.results : [])
      .filter((image: OpenverseImage) => image.id && image.thumbnail && image.url && image.foreign_landing_url)
      .slice(0, pageSize)
      .map((image: OpenverseImage) => ({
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

    return json({ results });
  } catch (error) {
    console.error('search-item-images failed', error);
    return json({ error: 'Could not search for images. Please try again.' }, 500);
  }
});
