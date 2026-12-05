import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ItemCard } from '../components/ItemCard';
import { ReorderGrid } from '../components/ReorderGrid';
import { GAP, PAD } from '../components/layout';
import type { useHousehold } from '../hooks/useHousehold';
import type { Entry } from '../types';
import { fonts, useStyles, type Palette } from '../theme';

type Data = ReturnType<typeof useHousehold>;
type Props = Pick<Data, 'catalog' | 'entries' | 'setQuantity' | 'toggleDone' | 'removeEntry' | 'reorder'> & {
  householdName: string;
};

export function ShoppingScreen({ catalog, entries, setQuantity, toggleDone, removeEntry, reorder, householdName }: Props) {
  const styles = useStyles(makeStyles);
  const { width } = useWindowDimensions();
  const cellW = (width - PAD * 2 - GAP) / 2;
  const [scrollLocked, setScrollLocked] = useState(false);
  const [showDone, setShowDone] = useState(true);

  const active = entries.filter((e) => !e.done);
  const completed = entries.filter((e) => e.done);
  const photo = (entry: Entry) => catalog.find((c) => c.id === entry.catalog_id)?.image_url ?? null;

  return (
    <ScrollView scrollEnabled={!scrollLocked} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>{householdName}</Text>
      <Text style={styles.title}>Shopping List</Text>
      <Text style={styles.sub}>{active.length === 0 ? 'Nothing left to buy' : `${active.length} to buy`}</Text>

      {active.length === 0 ? (
        <Text style={styles.empty}>Tap + to add something.</Text>
      ) : (
        <ReorderGrid
          items={active}
          cellW={cellW}
          onReorder={reorder}
          onDraggingChange={setScrollLocked}
          renderCard={(entry, lifted) => (
            <ItemCard
              width={cellW}
              variant="shopping"
              name={entry.name}
              imageUrl={photo(entry)}
              quantity={entry.quantity}
              done={entry.done}
              lifted={lifted}
              onToggle={() => toggleDone(entry)}
              onQuantity={(q) => setQuantity(entry.id, q)}
              onRemove={() => removeEntry(entry)}
            />
          )}
        />
      )}

      {completed.length > 0 && (
        <View style={styles.completedSection}>
          <Pressable onPress={() => setShowDone(!showDone)} style={styles.completedHeader} hitSlop={8}>
            <Text style={styles.sectionTitle}>Completed · {completed.length}</Text>
            <Text style={styles.toggle}>{showDone ? 'Hide' : 'Show'}</Text>
          </Pressable>
          {showDone && (
            <View style={styles.wrap}>
              {completed.map((entry) => (
                <ItemCard
                  key={entry.id}
                  width={cellW}
                  variant="shopping"
                  name={entry.name}
                  imageUrl={photo(entry)}
                  quantity={entry.quantity}
                  done
                  onToggle={() => toggleDone(entry)}
                  onQuantity={(q) => setQuantity(entry.id, q)}
                  onRemove={() => removeEntry(entry)}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: PAD, paddingTop: 12, paddingBottom: 150 },
    kicker: { fontSize: 13, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: c.inkSoft },
    title: { fontFamily: fonts.display, fontSize: 34, color: c.ink, marginTop: 2 },
    sub: { fontSize: 15, color: c.inkSoft, marginTop: 4, marginBottom: 22 },
    empty: { fontSize: 15, color: c.inkSoft, paddingVertical: 40, textAlign: 'center' },
    completedSection: { marginTop: 32 },
    completedHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderColor: c.hairline,
      marginBottom: 16,
    },
    sectionTitle: { fontFamily: fonts.display, fontSize: 20, color: c.ink },
    toggle: { fontSize: 14, fontWeight: '600', color: c.accent },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  });
