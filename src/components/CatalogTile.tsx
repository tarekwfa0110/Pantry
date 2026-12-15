import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { CatalogItem } from '../types';
import { fonts, useStyles, type Palette } from '../theme';

type Props = {
  item: CatalogItem;
  onPress: (item: CatalogItem) => void;
  onDrop?: (item: CatalogItem, x: number, y: number) => void;
};

export function CatalogTile({ item, onPress, onDrop }: Props) {
  const styles = useStyles(makeStyles);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const lifted = useSharedValue(0);

  const drag = Gesture.Pan()
    .activateAfterLongPress(200)
    .onStart(() => {
      lifted.value = 1;
    })
    .onUpdate((e) => {
      dx.value = e.translationX;
      dy.value = e.translationY;
    })
    .onEnd((e) => {
      if (onDrop) runOnJS(onDrop)(item, e.absoluteX, e.absoluteY);
    })
    .onFinalize(() => {
      dx.value = withSpring(0);
      dy.value = withSpring(0);
      lifted.value = 0;
    });

  const tap = Gesture.Tap().onEnd((_e, success) => {
    if (success) runOnJS(onPress)(item);
  });

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: dx.value }, { translateY: dy.value }, { scale: 1 + lifted.value * 0.08 }],
    zIndex: lifted.value * 10,
  }));

  return (
    <GestureDetector gesture={Gesture.Exclusive(drag, tap)}>
      <Animated.View style={[styles.tile, motion]}>
        {item.image_url ? (
          <Image source={item.image_url} style={styles.image} contentFit="cover" />
        ) : (
          <View style={styles.image} />
        )}
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    tile: { width: 84, marginRight: 12 },
    image: {
      width: 84,
      height: 84,
      borderWidth: 1.5,
      borderColor: c.ink,
      borderRadius: 6,
      backgroundColor: c.hairline,
    },
    name: { marginTop: 6, fontFamily: fonts.display, fontSize: 14, color: c.ink },
  });
