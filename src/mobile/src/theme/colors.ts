import { useColorScheme } from 'react-native';

/**
 * The marker yellow is the brand colour: it marks the phrases found in a dialogue and the current
 * tab. Red means danger to life and nothing else. There is no green, because green reads as "all is
 * well", which the app must never say (SR-2).
 */
const light = {
  background: '#F3F4F6',
  card: '#FFFFFF',
  sunken: '#E8EAEE',
  border: '#DDE0E6',
  /** Borders of controls, which must stand out from the background. */
  controlBorder: '#868D99',
  text: '#14171C',
  textSecondary: '#555C68',
  /** The main action on a screen. */
  primary: '#14171C',
  onPrimary: '#FFFFFF',
  marker: '#FFDD3C',
  onMarker: '#14171C',
  /** The large message bubble on the home screen. */
  hero: '#14171C',
  onHero: '#FFFFFF',
  danger: '#C2281D',
  onDanger: '#FFFFFF',
  dangerSoft: '#FCEBE9',
  onDangerSoft: '#8F1A12',
  warning: '#B57700',
  warningSoft: '#FFF0C2',
  onWarningSoft: '#5E4300',
};

const dark: typeof light = {
  background: '#0E1013',
  card: '#1A1D22',
  sunken: '#262A31',
  border: '#2E333B',
  controlBorder: '#7C8492',
  text: '#F2F3F5',
  textSecondary: '#A8AFBB',
  primary: '#FFDD3C',
  onPrimary: '#14171C',
  marker: '#FFDD3C',
  onMarker: '#14171C',
  hero: '#20242B',
  onHero: '#FFFFFF',
  danger: '#D93A2E',
  onDanger: '#FFFFFF',
  dangerSoft: '#3A1917',
  onDangerSoft: '#FFB9B2',
  warning: '#F0A92B',
  warningSoft: '#3A2F0E',
  onWarningSoft: '#FFE28A',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
