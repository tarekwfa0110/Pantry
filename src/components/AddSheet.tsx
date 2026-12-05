import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';
import type { CatalogItem } from '../types';
import { ItemCard } from './ItemCard';
import { Stepper } from './Stepper';
import { PAD } from './layout';

const TILE_GAP = 12;

type Props = {
  visible: boolean;
  onClose: () => void;
  catalog: CatalogItem[];
  onAddSaved: (item: CatalogItem, quantity: number) => void;
  onQuickAdd: (name: string, quantity: number) => void;
};

export function AddSheet({ visible, onClose, catalog, onAddSaved, onQuickAdd }: Props) {
  const styles = useStyles(makeStyles);
  const { width, height } = useWindowDimensions();
  const tileWidth = (width - PAD * 2 - TILE_GAP * 2) / 3;

  const [quick, setQuick] = useState(false);
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState('');

  useEffect(() => {
    if (!visible) {
      setQuick(false);
      setSelected(null);
      setQuantity(1);
      setName('');
    }
  }, [visible]);

  const pick = (item: CatalogItem) => {
    if (selected?.id === item.id) {
      setSelected(null);
      return;
    }
    setSelected(item);
    setQuantity(item.quantity);
  };

  const toggleMode = () => {
    setQuick(!quick);
    setSelected(null);
    setQuantity(1);
  };

  const addSaved = () => {
    if (!selected) return;
    onAddSaved(selected, quantity);
    onClose();
  };

  const addQuick = () => {
    if (!name.trim()) return;
    onQuickAdd(name.trim(), quantity);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { height: height * 0.82 }]}>
          <View style={styles.grabber} />

          <View style={styles.header}>
            <Text style={styles.title}>{quick ? 'Quick Add' : 'Saved Items'}</Text>
            <Pressable onPress={toggleMode} style={styles.pill}>
              <Text style={styles.pillText}>{quick ? 'Saved items' : 'Quick Add'}</Text>
            </Pressable>
          </View>

          <View style={styles.body}>
            {quick ? (
              <View>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Birthday candles"
                  placeholderTextColor={styles.placeholder.color}
                  value={name}
                  onChangeText={setName}
                  onSubmitEditing={addQuick}
                />
                <Text style={styles.label}>Quantity</Text>
                <Stepper value={quantity} onChange={setQuantity} size="large" />
              </View>
            ) : catalog.length === 0 ? (
              <Text style={styles.empty}>
                Nothing saved yet. Use Quick Add, or save items from Your Items.
              </Text>
            ) : (
              <ScrollView contentContainerStyle={styles.grid}>
                {catalog.map((item) => (
                  <ItemCard
                    key={item.id}
                    variant="catalog"
                    width={tileWidth}
                    name={item.name}
                    imageUrl={item.image_url}
                    quantity={item.quantity}
                    selected={selected?.id === item.id}
                    onPress={() => pick(item)}
                  />
                ))}
              </ScrollView>
            )}
          </View>

          <View style={styles.footer}>
            {quick ? (
              <>
                <Stepper value={quantity} onChange={setQuantity} size="large" />
                <Pressable style={[styles.primary, !name.trim() && styles.disabled]} onPress={addQuick}>
                  <Text style={styles.primaryText}>Add</Text>
                </Pressable>
              </>
            ) : selected ? (
              <>
                <Stepper value={quantity} onChange={setQuantity} size="large" />
                <Pressable style={styles.primary} onPress={addSaved}>
                  <Text style={styles.primaryText}>Add to list</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.hint}>Tap an item to choose it</Text>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
    sheet: {
      backgroundColor: c.bg,
      borderTopLeftRadius: radius.sheet,
      borderTopRightRadius: radius.sheet,
      borderWidth: BORDER,
      borderBottomWidth: 0,
      borderColor: c.outline,
      paddingHorizontal: PAD,
      paddingBottom: 28,
      paddingTop: 10,
    },
    grabber: {
      alignSelf: 'center',
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: c.hairline,
      marginBottom: 14,
    },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    title: { fontFamily: fonts.display, fontSize: 26, color: c.ink },
    pill: {
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: c.surface,
    },
    pillText: { fontSize: 14, fontWeight: '600', color: c.ink },
    body: { flex: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: TILE_GAP, paddingBottom: 12 },
    empty: { fontSize: 15, color: c.inkSoft, textAlign: 'center', marginTop: 40 },
    label: {
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: c.inkSoft,
      marginBottom: 8,
      marginTop: 6,
    },
    input: {
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 14,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.surface,
      marginBottom: 18,
    },
    placeholder: { color: c.inkSoft },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 14,
      borderTopWidth: 1,
      borderColor: c.hairline,
    },
    hint: { fontSize: 15, color: c.inkSoft },
    primary: {
      backgroundColor: c.accent,
      paddingHorizontal: 26,
      paddingVertical: 14,
      borderRadius: radius.pill,
      borderWidth: BORDER,
      borderColor: c.outline,
    },
    primaryText: { color: c.accentInk, fontWeight: '700', fontSize: 16 },
    disabled: { opacity: 0.4 },
  });
