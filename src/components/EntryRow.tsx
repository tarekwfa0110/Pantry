import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Entry } from '../types';
import { fonts, useStyles, type Palette } from '../theme';

type Props = {
  entry: Entry;
  isActive?: boolean;
  onToggle: () => void;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  onDrag?: () => void;
};

export function EntryRow({ entry, isActive, onToggle, onQuantity, onRemove, onDrag }: Props) {
  const styles = useStyles(makeStyles);

  return (
    <Pressable onLongPress={onDrag} delayLongPress={200} style={[styles.row, isActive && styles.active]}>
      <Pressable onPress={onToggle} hitSlop={8} style={[styles.check, entry.done && styles.checked]}>
        {entry.done && <Text style={styles.tick}>✓</Text>}
      </Pressable>
      <Text style={[styles.name, entry.done && styles.struck]}>{entry.name}</Text>
      <View style={styles.qty}>
        <Pressable hitSlop={8} onPress={() => onQuantity(Math.max(1, entry.quantity - 1))}>
          <Text style={styles.mono}>−</Text>
        </Pressable>
        <Text style={styles.mono}>×{entry.quantity}</Text>
        <Pressable hitSlop={8} onPress={() => onQuantity(entry.quantity + 1)}>
          <Text style={styles.mono}>+</Text>
        </Pressable>
      </View>
      <Pressable hitSlop={8} onPress={onRemove}>
        <Text style={styles.remove}>×</Text>
      </Pressable>
    </Pressable>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderColor: c.hairline,
      backgroundColor: c.surface,
    },
    active: { opacity: 0.8 },
    check: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: c.sage, borderColor: c.sage },
    tick: { color: c.accentInk, fontWeight: '700' },
    name: { flex: 1, fontFamily: fonts.display, fontSize: 18, color: c.ink },
    struck: { textDecorationLine: 'line-through', color: c.inkSoft },
    qty: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mono: { fontFamily: fonts.mono, fontSize: 15, color: c.ink },
    remove: { fontSize: 20, color: c.inkSoft },
  });
