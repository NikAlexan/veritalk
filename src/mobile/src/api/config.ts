import Constants from 'expo-constants';

import { resolveBaseUrl } from '@/api/base-url';

export const API_URL = resolveBaseUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri,
);
