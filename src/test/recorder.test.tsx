import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RecorderProvider, useRecorder } from '../lib/recorder';
function Control() { const recorder = useRecorder(); return <button onClick={() => void recorder.start('prosperidade')}>Começar teste</button>; }
afterEach(() => vi.restoreAllMocks());
it('starting microphone recording does not pause music playback', async () => {
  const pauseMusic = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const track = { stop: vi.fn(), addEventListener: vi.fn() };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
  class Recorder {
    static isTypeSupported() { return true; }
    state = 'inactive'; mimeType = 'audio/webm';
    start() { this.state = 'recording'; }
    stop() { this.state = 'inactive'; }
  }
  vi.stubGlobal('MediaRecorder', Recorder);
  const view = render(<RecorderProvider><Control/></RecorderProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Começar teste' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Pausar gravação' })).toBeTruthy());
  expect(pauseMusic).not.toHaveBeenCalled();
  view.unmount(); vi.unstubAllGlobals();
});
