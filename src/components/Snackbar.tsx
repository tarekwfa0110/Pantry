import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, useStyles, type Palette } from '../theme';

export type UndoAction = { label: string; run: () => void };

type Props = { action: UndoAction | null; onDismiss: () => void; bottom: number };

export function Snackbar({ action, onDismiss, bottom }: Props) {
  const styles = useStyles(makeStyles);

  useEffect(() => {
    if (!action) return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [action, onDismiss]);

  if (!action) return null;

  return (
    <View style={[styles.bar, { bottom }]}>
      <Text style={styles.label} numberOfLines={1}>
        {action.label}
      </Text>
      <Pressable
        hitSlop={10}
        onPress={() => {
          action.run();
          onDismiss();
        }}
      >
        <Text style={styles.undo}>UNDO</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    bar: {
      position: 'absolute',
      left: 16,
      right: 16,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: c.ink,
      borderRadius: radius.card,
      paddingVertical: 14,
      paddingHorizontal: 18,
    },
    label: { flex: 1, marginRight: 12, fontSize: 15, color: c.bg },
    undo: { fontFamily: fonts.display, fontWeight: '700', letterSpacing: 1, color: c.accent },
  });
