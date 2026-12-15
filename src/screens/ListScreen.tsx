import { useRef, useState, type ElementRef } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import { CatalogTile } from '../components/CatalogTile';
import { EntryRow } from '../components/EntryRow';
import type { useHousehold } from '../hooks/useHousehold';
import type { CatalogItem, Entry } from '../types';
import { fonts, useStyles, type Palette } from '../theme';

type Household = ReturnType<typeof useHousehold>;

export function ListScreen({ catalog, entries, addEntry, setQuantity, toggleDone, removeEntry, reorder }: Household) {
  const styles = useStyles(makeStyles);
  const [search, setSearch] = useState('');
  const [quickName, setQuickName] = useState('');
  const [quickQty, setQuickQty] = useState('1');
  const listRef = useRef<ElementRef<typeof View>>(null);

  const needed = entries.filter((e) => !e.done);
  const done = entries.filter((e) => e.done);
  const term = search.trim().toLowerCase();
  const shown = catalog.filter((c) => c.name.toLowerCase().includes(term));

  const addFromCatalog = (item: CatalogItem) =>
    addEntry({ name: item.name, quantity: item.quantity, catalog_id: item.id });

  // Dropping a catalog tile anywhere over the list adds it
  const dropOnList = (item: CatalogItem, x: number, y: number) => {
    listRef.current?.measureInWindow((left, top, width, height) => {
      const inside = x >= left && x <= left + width && y >= top && y <= top + height;
      if (inside) addFromCatalog(item);
    });
  };

  const addQuick = () => {
    if (!quickName.trim()) return;
    addEntry({ name: quickName.trim(), quantity: Math.max(1, Number(quickQty) || 1) });
    setQuickName('');
    setQuickQty('1');
  };

  const renderRow = (entry: Entry, drag?: () => void, isActive?: boolean) => (
    <EntryRow
      key={entry.id}
      entry={entry}
      isActive={isActive}
      onDrag={drag}
      onToggle={() => toggleDone(entry)}
      onQuantity={(quantity) => setQuantity(entry.id, quantity)}
      onRemove={() => removeEntry(entry)}
    />
  );

  return (
    <View ref={listRef} style={styles.screen} collapsable={false}>
      <DraggableFlatList
        data={needed}
        keyExtractor={(e) => e.id}
        onDragEnd={({ data }) => reorder(data)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <TextInput
              style={styles.input}
              placeholder="Search catalog"
              placeholderTextColor={styles.placeholder.color}
              value={search}
              onChangeText={setSearch}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip}>
              {shown.map((item) => (
                <CatalogTile key={item.id} item={item} onPress={addFromCatalog} onDrop={dropOnList} />
              ))}
            </ScrollView>
            <Text style={styles.section}>Needed</Text>
          </View>
        }
        renderItem={({ item, drag, isActive }) => renderRow(item, drag, isActive)}
        ListFooterComponent={
          <View>
            <View style={styles.quick}>
              <TextInput
                style={[styles.input, styles.flex]}
                placeholder="One-time item"
                placeholderTextColor={styles.placeholder.color}
                value={quickName}
                onChangeText={setQuickName}
                onSubmitEditing={addQuick}
              />
              <TextInput
                style={[styles.input, styles.qty]}
                value={quickQty}
                onChangeText={setQuickQty}
                keyboardType="number-pad"
              />
            </View>
            <Text style={styles.section}>Done</Text>
            {done.map((entry) => renderRow(entry))}
          </View>
        }
      />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 100 },
    input: {
      borderWidth: 1.5,
      borderColor: c.ink,
      borderRadius: 4,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.surface,
      marginBottom: 12,
    },
    placeholder: { color: c.inkSoft },
    strip: { marginBottom: 4, paddingVertical: 8 },
    section: {
      fontFamily: fonts.display,
      fontSize: 20,
      color: c.ink,
      marginTop: 20,
      marginBottom: 4,
      paddingBottom: 4,
      borderBottomWidth: 1,
      borderColor: c.hairline,
    },
    quick: { flexDirection: 'row', gap: 8, marginTop: 24 },
    flex: { flex: 1 },
    qty: { width: 56, textAlign: 'center', fontFamily: fonts.mono },
  });
