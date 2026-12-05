import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';
import { Checkbox } from './Checkbox';
import { Stepper } from './Stepper';
import { FOOTER, cardSize } from './layout';

type Props = {
  name: string;
  imageUrl: string | null;
  quantity: number;
  width: number;
  variant: 'catalog' | 'shopping';
  meta?: string;
  done?: boolean;
  selected?: boolean;
  lifted?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
  onQuantity?: (quantity: number) => void;
  onRemove?: () => void;
};

// One card for both the shopping list (checkbox + stepper) and the catalog (default quantity)
export function ItemCard({
  name, imageUrl, quantity, width, variant, meta,
  done = false, selected = false, lifted = false,
  onPress, onToggle, onQuantity, onRemove,
}: Props) {
  const styles = useStyles(makeStyles);
  const { height } = cardSize(width);
  const shopping = variant === 'shopping';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.card,
        { width, height },
        selected && styles.selected,
        done && styles.done,
        lifted && styles.lifted,
      ]}
    >
      <View style={[styles.image, { height: height - FOOTER }]}>
        {imageUrl ? (
          <Image source={imageUrl} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
        )}
        {shopping && onToggle && (
          <View style={styles.check}>
            <Checkbox checked={done} onPress={onToggle} />
          </View>
        )}
        {shopping && onRemove && (
          <Pressable hitSlop={8} onPress={onRemove} style={styles.remove}>
            <Text style={styles.removeText}>×</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.footer}>
        <Text style={[styles.name, done && styles.struck]} numberOfLines={1}>
          {name}
        </Text>
        {shopping && onQuantity ? (
          <Stepper value={quantity} onChange={onQuantity} />
        ) : (
          <Text style={styles.meta}>{meta ?? `×${quantity}`}</Text>
        )}
      </View>
    </Pressable>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: {
      borderRadius: radius.card,
      borderWidth: BORDER,
      borderColor: c.outline,
      backgroundColor: c.surface,
      overflow: 'hidden',
    },
    selected: { borderWidth: 2.5, borderColor: c.accent },
    done: { opacity: 0.6 },
    lifted: {
      shadowColor: c.outline,
      shadowOpacity: 0.2,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
    image: {
      backgroundColor: c.surfaceAlt,
      borderBottomWidth: BORDER,
      borderBottomColor: c.outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    initial: { fontFamily: fonts.display, fontSize: 40, color: c.inkSoft },
    check: { position: 'absolute', top: 10, left: 10 },
    remove: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.outline,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    removeText: { fontSize: 18, lineHeight: 20, color: c.ink },
    footer: { flex: 1, paddingHorizontal: 10, paddingVertical: 8, justifyContent: 'space-between' },
    name: { fontSize: 15, fontWeight: '600', color: c.ink },
    struck: { textDecorationLine: 'line-through', color: c.inkSoft },
    meta: { fontSize: 12, color: c.inkSoft },
  });
