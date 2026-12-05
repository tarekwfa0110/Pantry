import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { randomUUID } from 'expo-crypto';
import { supabase } from '../lib/supabase';
import { enqueue, flush, hasPending } from '../lib/outbox';
import type { UndoAction } from '../components/Snackbar';
import type { CatalogItem, Entry, ItemDraft } from '../types';

const byName = (a: CatalogItem, b: CatalogItem) => a.name.localeCompare(b.name);
const byOrder = (a: Entry, b: Entry) => a.sort_order - b.sort_order;

async function uploadImage(uri: string, householdId: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Could not download the selected image.');
  const contentType = response.headers.get('content-type')?.split(';')[0].toLowerCase();
  const extensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  if (!contentType || !extensions[contentType]) {
    throw new Error('The selected file is not a supported image (JPEG, PNG, WebP, or GIF).');
  }
  const body = await response.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > 8 * 1024 * 1024) {
    throw new Error('Images must be smaller than 8 MB.');
  }
  const path = `${householdId}/${randomUUID()}.${extensions[contentType]}`;
  const { error } = await supabase.storage
    .from('item-images')
    .upload(path, body, { contentType, upsert: false });
  if (error) throw error;
  return supabase.storage.from('item-images').getPublicUrl(path).data.publicUrl;
}

export function useHousehold(householdId: string) {
  const cacheKey = `cache:${householdId}`;
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [undo, setUndo] = useState<UndoAction | null>(null);

  // Server state replaces local state only when nothing is waiting to sync.
  const load = useCallback(async () => {
    if (await hasPending()) return;
    const { isConnected } = await NetInfo.fetch();
    if (!isConnected) return;
    const [items, list] = await Promise.all([
      supabase.from('catalog_items').select('*').eq('household_id', householdId).order('name'),
      supabase
        .from('list_entries')
        .select('*')
        .eq('household_id', householdId)
        .order('sort_order')
        .order('created_at'),
    ]);
    if (items.error || list.error) return;
    setCatalog(items.data);
    setEntries(list.data);
    await AsyncStorage.setItem(cacheKey, JSON.stringify({ catalog: items.data, entries: list.data }));
  }, [householdId, cacheKey]);

  useEffect(() => {
    AsyncStorage.getItem(cacheKey)
      .then((raw) => {
        if (!raw) return;
        const cached = JSON.parse(raw);
        setCatalog(cached.catalog);
        setEntries(cached.entries);
      })
      .then(() => flush())
      .then(load);

    const channel = supabase
      .channel(`household-${householdId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'list_entries', filter: `household_id=eq.${householdId}` }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'catalog_items', filter: `household_id=eq.${householdId}` }, load)
      .subscribe();

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) flush().then(load);
    });

    return () => {
      supabase.removeChannel(channel);
      unsubscribe();
    };
  }, [householdId, cacheKey, load]);

  const insertEntry = (entry: Entry) => {
    setEntries((es) => [...es, entry].sort(byOrder));
    enqueue({ table: 'list_entries', action: 'insert', id: entry.id, values: { ...entry, household_id: householdId } });
  };

  const patchEntry = (id: string, patch: Partial<Entry>) => {
    setEntries((es) => es.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    enqueue({ table: 'list_entries', action: 'update', id, values: patch });
  };

  const addEntry = (fields: { name: string; quantity: number; catalog_id?: string }) => {
    insertEntry({
      id: randomUUID(),
      catalog_id: fields.catalog_id ?? null,
      name: fields.name,
      quantity: fields.quantity,
      done: false,
      sort_order: Date.now(),
    });
  };

  const setQuantity = (id: string, quantity: number) => patchEntry(id, { quantity });

  const toggleDone = (entry: Entry) => {
    patchEntry(entry.id, { done: !entry.done });
    setUndo({
      label: entry.done ? `${entry.name} moved back` : `${entry.name} completed`,
      run: () => patchEntry(entry.id, { done: entry.done }),
    });
  };

  const removeEntry = (entry: Entry) => {
    setEntries((es) => es.filter((e) => e.id !== entry.id));
    enqueue({ table: 'list_entries', action: 'delete', id: entry.id });
    setUndo({ label: `${entry.name} removed`, run: () => insertEntry(entry) });
  };

  const reorder = (ordered: Entry[]) => {
    const sorted = ordered.map((e, i) => ({ ...e, sort_order: i }));
    setEntries((es) => [...sorted, ...es.filter((e) => e.done)]);
    sorted.forEach((e) =>
      enqueue({ table: 'list_entries', action: 'update', id: e.id, values: { sort_order: e.sort_order } }),
    );
  };

  const insertCatalog = (item: CatalogItem) => {
    setCatalog((cs) => [...cs, item].sort(byName));
    enqueue({ table: 'catalog_items', action: 'insert', id: item.id, values: { ...item, household_id: householdId } });
  };

  const saveItem = async (draft: ItemDraft) => {
    const image_url = draft.photo ? await uploadImage(draft.photo, householdId) : draft.image_url;
    const values = {
      name: draft.name,
      quantity: draft.quantity,
      image_url,
      image_attribution: draft.photo ? draft.image_attribution ?? null : draft.image_attribution ?? null,
    };
    if (draft.id) {
      setCatalog((cs) => cs.map((c) => (c.id === draft.id ? { ...c, ...values } : c)));
      enqueue({ table: 'catalog_items', action: 'update', id: draft.id, values });
    } else {
      insertCatalog({ id: randomUUID(), ...values });
    }
  };

  const deleteItem = (item: CatalogItem) => {
    setCatalog((cs) => cs.filter((c) => c.id !== item.id));
    enqueue({ table: 'catalog_items', action: 'delete', id: item.id });
    setUndo({ label: `${item.name} deleted`, run: () => insertCatalog(item) });
  };

  const clearUndo = useCallback(() => setUndo(null), []);

  return {
    catalog,
    entries,
    undo,
    clearUndo,
    addEntry,
    setQuantity,
    toggleDone,
    removeEntry,
    reorder,
    saveItem,
    deleteItem,
  };
}
