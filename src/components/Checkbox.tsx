import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BORDER, useStyles, type Palette } from '../theme';

type Props = { checked: boolean; onPress: () => void };

export function Checkbox({ checked, onPress }: Props) {
  const styles = useStyles(makeStyles);
  const progress = useSharedValue(checked ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(checked ? 1 : 0, { duration: 180 });
  }, [checked, progress]);

  const fill = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.5 + 0.5 * progress.value }],
  }));

  return (
    <Pressable onPress={onPress} hitSlop={10} style={styles.box}>
      <Animated.View style={[styles.fill, fill]}>
        <Text style={styles.tick}>✓</Text>
      </Animated.View>
    </Pressable>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    box: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: BORDER,
      borderColor: c.outline,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fill: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: 15,
      backgroundColor: c.sage,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tick: { color: c.surface, fontSize: 16, fontWeight: '700' },
  });
