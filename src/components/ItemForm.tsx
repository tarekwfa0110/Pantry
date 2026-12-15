import { useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';
import { supabase } from '../lib/supabase';
import type { CatalogItem, ImageAttribution, ImageSearchResult, ItemDraft } from '../types';
import { Stepper } from './Stepper';

type Props = {
  item?: CatalogItem;
  onSave: (draft: ItemDraft) => Promise<void>;
  onDelete: (item: CatalogItem) => void;
  onClose: () => void;
};

export function ItemForm({ item, onSave, onDelete, onClose }: Props) {
  const styles = useStyles(makeStyles);
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(item?.quantity ?? 1);
  const [photo, setPhoto] = useState<string | null>(null);
  const [attribution, setAttribution] = useState<ImageAttribution | null>(item?.image_attribution ?? null);
  const [results, setResults] = useState<ImageSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const requestId = useRef(0);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
      setAttribution(null);
    }
  };

  const searchImages = async () => {
    const query = name.trim();
    if (!query) {
      setSearchError('Enter an item name first.');
      return;
    }
    const currentRequest = ++requestId.current;
    setSearching(true);
    setSearchError(null);
    setResults([]);
    try {
      const { data, error } = await supabase.functions.invoke('search-item-images', {
        body: { query, pageSize: 6 },
      });
      if (error) throw error;
      if (currentRequest !== requestId.current) return;
      setResults((data?.results ?? []) as ImageSearchResult[]);
      if (!data?.results?.length) setSearchError('No images found. Try another name or language.');
    } catch (error) {
      if (currentRequest === requestId.current) {
        setSearchError(error instanceof Error ? error.message : 'Could not search for images. Try again.');
      }
    } finally {
      if (currentRequest === requestId.current) setSearching(false);
    }
  };

  const chooseImage = (result: ImageSearchResult) => {
    setPhoto(result.url);
    setAttribution({
      provider: 'Openverse',
      creator: result.creator,
      creator_url: result.creator_url,
      source_url: result.source_url,
      license: result.license,
      license_version: result.license_version,
      license_url: result.license_url,
    });
  };

  const save = async () => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await onSave({
        id: item?.id,
        name: name.trim(),
        quantity,
        image_url: item?.image_url ?? null,
        photo,
        image_attribution: attribution,
      });
      onClose();
    } catch (error) {
      Alert.alert('Could not save item', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (item) onDelete(item);
    onClose();
  };

  const preview = photo ?? item?.image_url ?? null;

  return (
    <View style={styles.form}>
      <Text style={styles.title}>{item ? 'Edit item' : 'New item'}</Text>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Milk / طماطم"
        placeholderTextColor={styles.placeholder.color}
      />

      <Text style={styles.label}>Default quantity</Text>
      <Stepper value={quantity} onChange={setQuantity} size="large" />

      <Text style={styles.label}>Photo</Text>
      {preview ? (
        <Image source={{ uri: preview }} contentFit="cover" style={styles.preview} />
      ) : (
        <View style={styles.noPreview}><Text style={styles.muted}>No photo selected</Text></View>
      )}
      <View style={styles.photoActions}>
        <Pressable style={styles.outline} onPress={pickPhoto}>
          <Text style={styles.outlineText}>Choose from device</Text>
        </Pressable>
        <Pressable style={styles.outline} onPress={searchImages} disabled={searching}>
          <Text style={styles.outlineText}>Search images</Text>
        </Pressable>
      </View>

      {attribution && (
        <Text style={styles.attribution}>
          Image by {attribution.creator || 'Unknown creator'} · {attribution.license || 'License not specified'}
        </Text>
      )}

      {(searching || results.length > 0 || searchError) && (
        <View style={styles.searchPanel}>
          <View style={styles.searchHeader}>
            <Text style={styles.searchTitle}>Image results</Text>
            {searching && <ActivityIndicator color={styles.searchTitle.color} />}
          </View>
          {searchError && <Text style={styles.error}>{searchError}</Text>}
          {results.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.results}>
              {results.map((result) => {
                const selected = photo === result.url;
                return (
                  <Pressable key={result.id} style={[styles.result, selected && styles.resultSelected]} onPress={() => chooseImage(result)}>
                    <Image source={{ uri: result.thumbnail }} contentFit="cover" style={styles.thumbnail} />
                    <Text numberOfLines={2} style={styles.resultTitle}>{result.title || 'Untitled image'}</Text>
                    <Text numberOfLines={1} style={styles.resultMeta}>{result.category === 'illustration' ? 'Illustration' : result.category === 'digitized_artwork' ? 'Artwork' : 'Photo'} · {result.license || 'License not specified'}</Text>
                    {selected && <Text style={styles.selectedText}>Selected</Text>}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          <Text style={styles.searchNote}>Photos and illustrations from Openverse. Results are ranked by text relevance and image quality; check the license and attribution before reuse.</Text>
        </View>
      )}

      <Pressable style={[styles.primary, (saving || !name.trim()) && styles.disabled]} onPress={save} disabled={saving || !name.trim()}>
        {saving ? <ActivityIndicator color={styles.primaryText.color} /> : <Text style={styles.primaryText}>Save</Text>}
      </Pressable>

      <View style={styles.actions}>
        <Pressable onPress={onClose} hitSlop={8}>
          <Text style={styles.link}>Cancel</Text>
        </Pressable>
        {item && (
          <Pressable onPress={remove} hitSlop={8}>
            <Text style={[styles.link, styles.danger]}>Delete item</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    form: { gap: 10 },
    title: { fontFamily: fonts.display, fontSize: 28, color: c.ink, marginBottom: 8 },
    label: { fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: c.inkSoft, marginTop: 8 },
    input: {
      borderWidth: BORDER, borderColor: c.outline, borderRadius: 14, paddingHorizontal: 14,
      paddingVertical: 14, fontSize: 16, color: c.ink, backgroundColor: c.surface,
    },
    placeholder: { color: c.inkSoft },
    preview: { width: '100%', height: 150, borderRadius: 14, backgroundColor: c.surfaceAlt },
    noPreview: { height: 90, borderRadius: 14, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
    muted: { color: c.inkSoft, fontSize: 14 },
    photoActions: { flexDirection: 'row', gap: 8 },
    outline: {
      flex: 1, borderWidth: BORDER, borderColor: c.outline, borderRadius: radius.pill,
      paddingVertical: 12, alignItems: 'center', backgroundColor: c.surface,
    },
    outlineText: { fontSize: 13, fontWeight: '600', color: c.ink },
    attribution: { color: c.inkSoft, fontSize: 12, lineHeight: 17 },
    searchPanel: { borderWidth: 1, borderColor: c.hairline, borderRadius: 16, padding: 12, gap: 10, backgroundColor: c.surface },
    searchHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    searchTitle: { color: c.ink, fontSize: 15, fontWeight: '700' },
    results: { gap: 10, paddingVertical: 2 },
    result: { width: 116, borderWidth: 1, borderColor: c.hairline, borderRadius: 12, padding: 6, gap: 4 },
    resultSelected: { borderColor: c.accent, borderWidth: 2 },
    thumbnail: { width: '100%', height: 82, borderRadius: 8, backgroundColor: c.surfaceAlt },
    resultTitle: { fontSize: 11, color: c.ink, fontWeight: '600' },
    resultMeta: { fontSize: 10, color: c.inkSoft },
    selectedText: { fontSize: 10, color: c.accent, fontWeight: '700' },
    error: { color: c.accent, fontSize: 13 },
    searchNote: { color: c.inkSoft, fontSize: 11, lineHeight: 15 },
    primary: {
      marginTop: 16, backgroundColor: c.accent, borderWidth: BORDER, borderColor: c.outline,
      borderRadius: radius.pill, paddingVertical: 14, alignItems: 'center',
    },
    primaryText: { color: c.accentInk, fontWeight: '700', fontSize: 16 },
    disabled: { opacity: 0.45 },
    actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingHorizontal: 4 },
    link: { fontSize: 15, color: c.inkSoft, fontWeight: '600' },
    danger: { color: c.accent },
  });
