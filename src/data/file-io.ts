import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';

export const fileIoSupported = Platform.OS === 'android';

export async function saveTextFile(filename: string, text: string, mime = 'application/json'): Promise<void> {
  const folder = await Directory.pickDirectoryAsync();
  const file = folder.createFile(filename, mime);
  file.write(text);
}

export async function pickTextFile(accept?: string): Promise<string | null> {
  const file = await File.pickFileAsync({ mimeTypes: accept ? 'text/calendar' : 'application/json' });
  if (file.canceled) return null;
  return file.result.text();
}
