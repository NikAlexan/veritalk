import Constants from 'expo-constants';

import { createApi } from '@/api/api';
import { resolveBaseUrl } from '@/api/base-url';

export const API_URL = resolveBaseUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri,
);

export const api = createApi(API_URL);
