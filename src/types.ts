export type ImageAttribution = {
  provider: 'Openverse';
  creator: string | null;
  creator_url: string | null;
  source_url: string;
  license: string | null;
  license_version: string | null;
  license_url: string | null;
};

export type CatalogItem = {
  id: string;
  name: string;
  quantity: number;
  image_url: string | null;
  image_attribution?: ImageAttribution | null;
};

export type Entry = {
  id: string;
  catalog_id: string | null;
  name: string;
  quantity: number;
  done: boolean;
  sort_order: number;
};

export type ItemDraft = {
  id?: string;
  name: string;
  quantity: number;
  image_url: string | null;
  photo: string | null;
  image_attribution?: ImageAttribution | null;
};

export type ImageSearchResult = {
  id: string;
  title: string;
  thumbnail: string;
  url: string;
  source_url: string;
  creator: string | null;
  creator_url: string | null;
  license: string | null;
  license_version: string | null;
  license_url: string | null;
  width: number | null;
  height: number | null;
  category: 'photograph' | 'illustration' | 'digitized_artwork' | string;
};
