import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { Entry } from '../types';
import { GAP, cardSize } from './layout';

const SPRING = { damping: 22, stiffness: 260 };
const slotX = (index: number, cellW: number) => (index % 2) * (cellW + GAP);
const slotY = (index: number, cellH: number) => Math.floor(index / 2) * (cellH + GAP);

type SlotProps = {
  id: string;
  index: number;
  cellW: number;
  cellH: number;
  lifted: boolean;
  onStart: (id: string) => void;
  onMove: (id: string, centerX: number, centerY: number) => void;
  onEnd: () => void;
  children: ReactNode;
};

// Each card is absolutely positioned in a 2-column grid. Long-press and drag moves it freely,
// and the other cards spring into their new slots as the order changes.
function Slot({ id, index, cellW, cellH, lifted, onStart, onMove, onEnd, children }: SlotProps) {
  const x = useSharedValue(slotX(index, cellW));
  const y = useSharedValue(slotY(index, cellH));
  const baseX = useSharedValue(0);
  const baseY = useSharedValue(0);

  useEffect(() => {
    if (lifted) return;
    x.value = withSpring(slotX(index, cellW), SPRING);
    y.value = withSpring(slotY(index, cellH), SPRING);
  }, [index, lifted, cellW, cellH, x, y]);

  const pan = Gesture.Pan()
    .activateAfterLongPress(250)
    .onStart(() => {
      baseX.value = x.value;
      baseY.value = y.value;
      runOnJS(onStart)(id);
    })
    .onUpdate((e) => {
      x.value = baseX.value + e.translationX;
      y.value = baseY.value + e.translationY;
      runOnJS(onMove)(id, x.value + cellW / 2, y.value + cellH / 2);
    })
    .onFinalize(() => {
      runOnJS(onEnd)();
    });

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.slot, { width: cellW, height: cellH, zIndex: lifted ? 10 : 0 }, motion]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

type Props = {
  items: Entry[];
  cellW: number;
  onReorder: (ordered: Entry[]) => void;
  onDraggingChange: (dragging: boolean) => void;
  renderCard: (entry: Entry, lifted: boolean) => ReactNode;
};

export function ReorderGrid({ items, cellW, onReorder, onDraggingChange, renderCard }: Props) {
  const cellH = cardSize(cellW).height;
  const [dragId, setDragId] = useState<string | null>(null);
  const [order, setOrder] = useState<Entry[] | null>(null);
  const orderRef = useRef<Entry[]>(items);
  const shown = order ?? items;
  const rows = Math.ceil(shown.length / 2);

  const start = (id: string) => {
    orderRef.current = items;
    setDragId(id);
    onDraggingChange(true);
  };

  const move = (id: string, centerX: number, centerY: number) => {
    const current = orderRef.current;
    const col = Math.min(1, Math.max(0, Math.floor(centerX / (cellW + GAP))));
    const row = Math.max(0, Math.floor(centerY / (cellH + GAP)));
    const target = Math.min(current.length - 1, row * 2 + col);
    const from = current.findIndex((e) => e.id === id);
    if (from === -1 || from === target) return;
    const next = [...current];
    const [moved] = next.splice(from, 1);
    next.splice(target, 0, moved);
    orderRef.current = next;
    setOrder(next);
  };

  const end = () => {
    const changed = orderRef.current.some((e, i) => e.id !== items[i]?.id);
    if (changed) onReorder(orderRef.current);
    setOrder(null);
    setDragId(null);
    onDraggingChange(false);
  };

  return (
    <View style={{ height: rows * (cellH + GAP) }}>
      {shown.map((entry, index) => (
        <Slot
          key={entry.id}
          id={entry.id}
          index={index}
          cellW={cellW}
          cellH={cellH}
          lifted={dragId === entry.id}
          onStart={start}
          onMove={move}
          onEnd={end}
        >
          {renderCard(entry, dragId === entry.id)}
        </Slot>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', top: 0, left: 0 },
});
