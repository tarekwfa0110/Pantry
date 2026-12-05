export type CatalogItem = {
  id: string;
  name: string;
  quantity: number;
  image_url: string | null;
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
};
