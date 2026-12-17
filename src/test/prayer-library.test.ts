import { beforeEach, expect, it, vi } from 'vitest';
import { restorePrayerBackgrounds, savePrayerBackground } from '../lib/library';
import type { PrayerBackground } from '../lib/prayer-backgrounds';

const mocks = vi.hoisted(() => ({
  from: vi.fn(), maybeSingle: vi.fn(), insert: vi.fn(), upsert: vi.fn(),
  upload: vi.fn(), remove: vi.fn(), getSession: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: mocks.from, auth: { getSession: mocks.getSession },
  storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove }) },
} }));
const background: PrayerBackground = { kind: 'forte', user_id: 'old-owner', audio_path: 'new-owner/restored.wav', filename: 'forte.wav', updated_at: '2026-12-16T10:00:00Z' };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue({
    select: () => ({ eq: () => ({ maybeSingle: mocks.maybeSingle }) }),
    insert: mocks.insert, upsert: mocks.upsert,
  });
  mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
  mocks.insert.mockResolvedValue({ error: null });
  mocks.upsert.mockResolvedValue({ error: null });
  mocks.upload.mockResolvedValue({ error: null });
  mocks.remove.mockResolvedValue({ error: null });
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'new-owner' } } } });
});
it('restores missing shortcuts with the signed-in owner, not the backup owner', async () => {
  await restorePrayerBackgrounds([background]);
  expect(mocks.insert).toHaveBeenCalledWith({ ...background, user_id: 'new-owner' });
});
it('never overwrites an existing independent shortcut during restore', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: { kind: 'forte' }, error: null });
  await restorePrayerBackgrounds([background]);
  expect(mocks.insert).not.toHaveBeenCalled();
});
it('replaces an independent upload only after saving the new row, then removes the old file', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: { audio_path: 'new-owner/old.wav' }, error: null });
  await savePrayerBackground('forte', new File(['audio'], 'new.wav', { type: 'audio/wav' }));
  expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'new-owner', kind: 'forte', filename: 'new.wav' }));
  expect(mocks.remove).toHaveBeenCalledWith(['new-owner/old.wav']);
  expect(mocks.upsert.mock.invocationCallOrder[0]).toBeLessThan(mocks.remove.mock.invocationCallOrder[0] ?? 0);
});
it('keeps the previous file when saving its replacement fails and removes only the new upload', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: { audio_path: 'new-owner/old.wav' }, error: null });
  mocks.upsert.mockResolvedValue({ error: { message: 'Save failed' } });
  await expect(savePrayerBackground('forte', new File(['audio'], 'new.wav', { type: 'audio/wav' }))).rejects.toThrow('Save failed');
  expect(mocks.remove).toHaveBeenCalledTimes(1);
  expect(mocks.remove).not.toHaveBeenCalledWith(['new-owner/old.wav']);
});