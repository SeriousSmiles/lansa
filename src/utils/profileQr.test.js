import { expect, test } from 'bun:test';
import { PROFILE_QR_DESTINATION, profileQrUrl } from './profileQr';

test('Digital card opens profile QR sharing rather than the career blueprint', () => {
  expect(PROFILE_QR_DESTINATION).toBe('/profile?action=share-qr');
});

test('profile QR links use the primary domain and preserve the profile owner', () => {
  expect(profileQrUrl('owner-id', 'John Stephens')).toBe('https://lansa.online/profile/share/john-stephens-owner-id');
  expect(profileQrUrl('owner-id', null)).toBe('https://lansa.online/profile/share/user-owner-id');
});