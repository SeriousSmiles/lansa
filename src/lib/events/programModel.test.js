import { describe, expect, test } from 'bun:test';
import { parseProgram, serializeProgram } from './programModel.ts';

describe('event program', () => {
  test('round-trips structured items', () => {
    const items = [{ time: '18:00', title: 'Welcome', details: 'Main lawn' }, { time: '19:30', title: 'Networking', details: '' }];
    expect(parseProgram(serializeProgram(items))).toEqual(items);
  });
  test('reads older free-text lines', () => {
    expect(parseProgram('18:00 Welcome\nDoors close')).toEqual([{ time: '18:00', title: 'Welcome', details: '' }, { time: '', title: 'Doors close', details: '' }]);
  });
  test('drops rows without a title', () => {
    expect(serializeProgram([{ time: '18:00', title: ' ', details: 'x' }])).toBe('');
  });
});
