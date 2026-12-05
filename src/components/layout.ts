import { useWindowDimensions } from 'react-native';

export const PAD = 20;
export const GAP = 14;
export const FOOTER = 84;

// Card height follows its width so every card in the app shares one proportion
export function cardSize(width: number) {
  return { width, height: Math.round(width * 0.9) + FOOTER };
}

export function useCellWidth() {
  const { width } = useWindowDimensions();
  return (width - PAD * 2 - GAP) / 2;
}
