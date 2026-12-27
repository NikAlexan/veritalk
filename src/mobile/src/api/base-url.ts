const DEFAULT_PORT = 8000;

/**
 * Returns the server address without a trailing slash.
 *
 * EXPO_PUBLIC_API_URL wins if it is set. Otherwise the server is expected on the computer that runs
 * the Expo dev server, whose address the device already knows, so a phone needs no configuration.
 */
export function resolveBaseUrl(configuredUrl?: string, devServerHost?: string): string | null {
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }
  const host = devServerHost?.replace(/:\d+$/, '');
  return host ? `http://${host}:${DEFAULT_PORT}` : null;
}
