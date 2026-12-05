import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ItemCard } from '../components/ItemCard';
import { ItemForm } from '../components/ItemForm';
import { GAP, PAD, useCellWidth } from '../components/layout';
import type { useHousehold } from '../hooks/useHousehold';
import type { CatalogItem } from '../types';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';

type Data = ReturnType<typeof useHousehold>;
type Props = Pick<Data, 'catalog' | 'saveItem' | 'deleteItem'> & {
  householdName: string;
  inviteCode: string;
  isOwner: boolean;
  onRotateCode: () => void;
};

export function CatalogScreen({
  catalog, saveItem, deleteItem, householdName, inviteCode, isOwner, onRotateCode,
}: Props) {
  const styles = useStyles(makeStyles);
  const cellW = useCellWidth();
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null);
  const [copied, setCopied] = useState(false);

  if (editing) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ItemForm
          item={editing === 'new' ? undefined : editing}
          onSave={saveItem}
          onDelete={deleteItem}
          onClose={() => setEditing(null)}
        />
      </ScrollView>
    );
  }

  const copy = async () => {
    await Clipboard.setStringAsync(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const invite = () => Share.share({ message: `Join "${householdName}" on Pantry with invite code ${inviteCode}` });

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>{householdName}</Text>
      <Text style={styles.title}>Your Items</Text>
      <Text style={styles.sub}>{catalog.length} saved</Text>

      <Pressable style={styles.newButton} onPress={() => setEditing('new')}>
        <Text style={styles.newButtonText}>+ New item</Text>
      </Pressable>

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

      <View style={styles.invite}>
        <Text style={styles.label}>Invite code</Text>
        <Text style={styles.code} selectable>{inviteCode}</Text>
        <View style={styles.inviteActions}>
          <Pressable style={styles.secondary} onPress={copy}>
            <Text style={styles.secondaryText}>{copied ? 'Copied' : 'Copy'}</Text>
          </Pressable>
          <Pressable style={styles.primary} onPress={invite}>
            <Text style={styles.primaryText}>Invite</Text>
          </Pressable>
        </View>
        {isOwner && (
          <Pressable onPress={onRotateCode} hitSlop={8}>
            <Text style={styles.link}>Replace code</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: PAD, paddingTop: 12, paddingBottom: 150 },
    kicker: { fontSize: 13, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: c.inkSoft },
    title: { fontFamily: fonts.display, fontSize: 34, color: c.ink, marginTop: 2 },
    sub: { fontSize: 15, color: c.inkSoft, marginTop: 4, marginBottom: 16 },
    newButton: {
      alignSelf: 'flex-start',
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: c.surface,
      marginBottom: 20,
    },
    newButtonText: { fontSize: 15, fontWeight: '700', color: c.ink },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    invite: {
      marginTop: 32,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.card,
      backgroundColor: c.surface,
      padding: 18,
      alignItems: 'center',
      gap: 8,
    },
    label: { fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: c.inkSoft },
    code: { fontSize: 22, fontWeight: '600', letterSpacing: 2, color: c.ink },
    inviteActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
    secondary: {
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingHorizontal: 22,
      paddingVertical: 11,
    },
    secondaryText: { fontSize: 15, fontWeight: '700', color: c.ink },
    primary: {
      backgroundColor: c.accent,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingHorizontal: 22,
      paddingVertical: 11,
    },
    primaryText: { fontSize: 15, fontWeight: '700', color: c.accentInk },
    link: { fontSize: 14, fontWeight: '600', color: c.inkSoft, marginTop: 4 },
  });
