import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, useStyles, type Palette } from '../theme';

export const TAB_HEIGHT = 62;

type Tab = 'shopping' | 'catalog' | 'settings';
type Props = { tab: Tab; onChange: (tab: Tab) => void };

const TABS = [
  { key: 'shopping', label: 'List' },
  { key: 'catalog', label: 'Your Items' },
  { key: 'settings', label: 'Settings' },
] as const;

export function TabBar({ tab, onChange }: Props) {
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { height: TAB_HEIGHT + insets.bottom, paddingBottom: insets.bottom }]}>
      {TABS.map((t) => {
        const active = tab === t.key;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.label, active && styles.active]}>{t.label}</Text>
            {active && <View style={styles.underline} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      backgroundColor: c.surface,
      borderTopWidth: BORDER,
      borderColor: c.hairline,
    },
    tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 5 },
    label: { fontSize: 13, fontWeight: '500', color: c.inkSoft },
    active: { color: c.ink, fontWeight: '700' },
    underline: { marginTop: 7, width: 24, height: 3, borderRadius: 2, backgroundColor: c.accent },
  });
