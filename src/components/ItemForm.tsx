import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';
import type { CatalogItem, ItemDraft } from '../types';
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

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
    if (!result.canceled) setPhoto(result.assets[0].uri);
  };

  const save = () => {
    if (!name.trim()) return;
    onSave({
      id: item?.id,
      name: name.trim(),
      quantity,
      image_url: item?.image_url ?? null,
      photo,
    })
      .then(onClose)
      .catch((e: Error) => Alert.alert(e.message));
  };

  const remove = () => {
    if (item) onDelete(item);
    onClose();
  };

  return (
    <View style={styles.form}>
      <Text style={styles.title}>{item ? 'Edit item' : 'New item'}</Text>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Milk"
        placeholderTextColor={styles.placeholder.color}
      />

      <Text style={styles.label}>Default quantity</Text>
      <Stepper value={quantity} onChange={setQuantity} size="large" />

      <Text style={styles.label}>Photo</Text>
      <Pressable style={styles.outline} onPress={pickPhoto}>
        <Text style={styles.outlineText}>
          {photo ? 'Photo selected' : item?.image_url ? 'Change photo' : 'Add photo'}
        </Text>
      </Pressable>

      <Pressable style={styles.primary} onPress={save}>
        <Text style={styles.primaryText}>Save</Text>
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
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 14,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.surface,
    },
    placeholder: { color: c.inkSoft },
    outline: {
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingVertical: 12,
      alignItems: 'center',
      backgroundColor: c.surface,
    },
    outlineText: { fontSize: 15, fontWeight: '600', color: c.ink },
    primary: {
      marginTop: 16,
      backgroundColor: c.accent,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingVertical: 14,
      alignItems: 'center',
    },
    primaryText: { color: c.accentInk, fontWeight: '700', fontSize: 16 },
    actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingHorizontal: 4 },
    link: { fontSize: 15, color: c.inkSoft, fontWeight: '600' },
    danger: { color: c.accent },
  });
