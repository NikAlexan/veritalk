import { useColorScheme } from 'react-native';

const light = {
  background: '#F6F7F9',
  card: '#FFFFFF',
  border: '#D5DAE1',
  text: '#16202C',
  textSecondary: '#55606E',
  accent: '#1F5FA8',
  onAccent: '#FFFFFF',
  success: '#1E7A46',
  error: '#B3261E',
  highlight: '#FFE08A',
};

const dark: typeof light = {
  background: '#10151B',
  card: '#1B222B',
  border: '#34404D',
  text: '#EDF1F5',
  textSecondary: '#A9B4C0',
  accent: '#8DBBF0',
  onAccent: '#0B1D31',
  success: '#7FD3A2',
  error: '#FFB4AB',
  highlight: '#66510F',
};

export function useColors() {
  return useColorScheme() === 'dark' ? dark : light;
}
