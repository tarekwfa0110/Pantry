import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ItemCard } from '../components/ItemCard';
import { ItemForm } from '../components/ItemForm';
import { GAP, PAD, useCellWidth } from '../components/layout';
import type { useHousehold } from '../hooks/useHousehold';
import type { CatalogItem } from '../types';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';

type Data = ReturnType<typeof useHousehold>;
type Props = Pick<Data, 'catalog' | 'saveItem' | 'deleteItem'> & { householdName: string };

export function CatalogScreen({ catalog, saveItem, deleteItem, householdName }: Props) {
  const styles = useStyles(makeStyles);
  const cellW = useCellWidth();
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null);

  if (editing) {
    return (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ItemForm
          item={editing === 'new' ? undefined : editing}
          onSave={saveItem}
          onDelete={deleteItem}
          onClose={() => setEditing(null)}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>{householdName}</Text>
      <Text style={styles.title}>Your Items</Text>
      <Text style={styles.sub}>{catalog.length} saved {catalog.length === 1 ? 'item' : 'items'}</Text>

      <Pressable style={styles.newButton} onPress={() => setEditing('new')}>
        <Text style={styles.newButtonText}>+ New item</Text>
      </Pressable>

      {catalog.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Your catalog starts here</Text>
          <Text style={styles.emptyText}>Save the things your household buys often. They’ll be ready to add to your list next time.</Text>
        </View>
      ) : (
        <View style={styles.wrap}>
          {catalog.map((item) => (
            <ItemCard
              key={item.id}
              width={cellW}
              variant="catalog"
              name={item.name}
              imageUrl={item.image_url}
              quantity={item.quantity}
              meta={`Default ×${item.quantity}`}
              onPress={() => setEditing(item)}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: PAD, paddingTop: 20, paddingBottom: 150, flexGrow: 1 },
    kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase', color: c.inkSoft },
    title: { fontFamily: fonts.display, fontSize: 36, color: c.ink, marginTop: 4 },
    sub: { fontSize: 14, color: c.inkSoft, marginTop: 5, marginBottom: 18 },
    newButton: {
      alignSelf: 'flex-start',
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingHorizontal: 17,
      paddingVertical: 11,
      backgroundColor: c.surface,
      marginBottom: 20,
    },
    newButtonText: { fontSize: 14, fontWeight: '700', color: c.ink },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    empty: { flex: 1, minHeight: 190, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
    emptyTitle: { fontFamily: fonts.display, fontSize: 22, color: c.ink, textAlign: 'center' },
    emptyText: { color: c.inkSoft, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 290 },
  });
