import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

const MAX_BYTES = 10 * 1024 * 1024;

export type ChatFile = { state: 'ok'; text: string } | { state: 'cancelled' | 'too-big' | 'failed' };

/** Lets the user choose a text file, for example a chat exported from WhatsApp. */
export async function pickChatFile(): Promise<ChatFile> {
  try {
    const result = await DocumentPicker.getDocumentAsync({ type: 'text/*' });
    if (result.canceled) return { state: 'cancelled' };
    // The picker makes a copy in the cache of the app. It must not stay there (NFR-7).
    const copy = new File(result.assets[0].uri);
    try {
      if ((result.assets[0].size ?? 0) > MAX_BYTES) return { state: 'too-big' };
      return { state: 'ok', text: await copy.text() };
    } finally {
      copy.delete();
    }
  } catch {
    return { state: 'failed' };
  }
}
