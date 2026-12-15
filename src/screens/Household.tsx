import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddSheet } from '../components/AddSheet';
import { Snackbar } from '../components/Snackbar';
import { TAB_HEIGHT, TabBar } from '../components/TabBar';
import { useHousehold } from '../hooks/useHousehold';
import type { Membership } from '../hooks/useSession';
import { supabase } from '../lib/supabase';
import { BORDER, useStyles, type Palette, fonts } from '../theme';
import { CatalogScreen } from './CatalogScreen';
import { SettingsScreen } from './SettingsScreen';
import { ShoppingScreen } from './ShoppingScreen';

type Props = { membership: Membership; onChanged: () => void };
type Tab = 'shopping' | 'catalog' | 'settings';

export function Household({ membership, onChanged }: Props) {
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { householdId, name, inviteCode, isOwner } = membership;
  const data = useHousehold(householdId);
  const [tab, setTab] = useState<Tab>('shopping');
  const [sheetOpen, setSheetOpen] = useState(false);

  const rotateCode = async () => {
    const { error } = await supabase.rpc('rotate_invite_code', { hid: householdId });
    if (error) return Alert.alert(error.message);
    onChanged();
  };

  const confirmRotate = () =>
    Alert.alert('Replace invite code?', 'The current code will stop working.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace', style: 'destructive', onPress: rotateCode },
    ]);

  const tabBottom = insets.bottom + TAB_HEIGHT;
  const onShopping = tab === 'shopping';

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        {tab === 'shopping' ? (
          <ShoppingScreen
            householdName={name}
            catalog={data.catalog}
            entries={data.entries}
            setQuantity={data.setQuantity}
            toggleDone={data.toggleDone}
            removeEntry={data.removeEntry}
            reorder={data.reorder}
          />
        ) : tab === 'catalog' ? (
          <CatalogScreen
            householdName={name}
            catalog={data.catalog}
            saveItem={data.saveItem}
            deleteItem={data.deleteItem}
          />
        ) : (
          <SettingsScreen
            householdName={name}
            inviteCode={inviteCode}
            isOwner={isOwner}
            onRotateCode={confirmRotate}
          />
        )}
      </View>

      {onShopping && (
        <Pressable onPress={() => setSheetOpen(true)} style={[styles.fab, { bottom: tabBottom + 16 }]}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      )}

      <Snackbar
        action={data.undo}
        onDismiss={data.clearUndo}
        bottom={tabBottom + (onShopping ? 96 : 12)}
      />

      <AddSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        catalog={data.catalog}
        onAddSaved={(item, quantity) => data.addEntry({ name: item.name, quantity, catalog_id: item.id })}
        onQuickAdd={(itemName, quantity) => data.addEntry({ name: itemName, quantity })}
      />

      <TabBar tab={tab} onChange={setTab} />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { flex: 1 },
    fab: {
      position: 'absolute',
      left: '50%',
      marginLeft: -32,
      width: 64,
      height: 64,
      borderRadius: 32,
      borderWidth: BORDER,
      borderColor: c.outline,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: c.outline,
      shadowOpacity: 0.15,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
    fabText: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, color: c.accentInk },
  });
