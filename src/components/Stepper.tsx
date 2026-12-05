import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, useStyles, type Palette } from '../theme';

type Props = { value: number; onChange: (value: number) => void; size?: 'small' | 'large' };

export function Stepper({ value, onChange, size = 'small' }: Props) {
  const styles = useStyles(makeStyles);
  const large = size === 'large';

  return (
    <View style={[styles.row, large && styles.rowLarge]}>
      <Pressable hitSlop={8} style={[styles.btn, large && styles.btnLarge]} onPress={() => onChange(Math.max(1, value - 1))}>
        <Text style={[styles.sign, large && styles.signLarge]}>−</Text>
      </Pressable>
      <Text style={[styles.value, large && styles.valueLarge]}>{value}</Text>
      <Pressable hitSlop={8} style={[styles.btn, large && styles.btnLarge]} onPress={() => onChange(value + 1)}>
        <Text style={[styles.sign, large && styles.signLarge]}>+</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    rowLarge: { gap: 14 },
    btn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: BORDER,
      borderColor: c.outline,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    btnLarge: { width: 44, height: 44, borderRadius: 22 },
    sign: { fontSize: 18, lineHeight: 20, color: c.ink },
    signLarge: { fontSize: 22, lineHeight: 24 },
    value: { minWidth: 22, textAlign: 'center', fontSize: 15, fontWeight: '600', color: c.ink },
    valueLarge: { minWidth: 30, fontSize: 20 },
  });
