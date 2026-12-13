import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

export async function shareCard(data: unknown, name: unknown) {
  if (
    typeof data !== 'string' ||
    data.length > 16384 ||
    !data.startsWith('BEGIN:VCARD\r\n') ||
    !data.trimEnd().endsWith('END:VCARD')
  )
    throw new Error('This card could not be shared.');
  const title =
    String(name || 'LANSA contact')
      .replace(/[^\p{L}\p{N} -]/gu, '')
      .slice(0, 80) || 'LANSA contact';
  if (!(await Sharing.isAvailableAsync())) {
    await Share.share({ message: data, title });
    return;
  }
  const f = new File(Paths.cache, title + '.vcf');
  f.create({ overwrite: true });
  f.write(data);
  await Sharing.shareAsync(f.uri, {
    mimeType: 'text/vcard',
    UTI: 'public.vcard',
    dialogTitle: title,
  });
}
