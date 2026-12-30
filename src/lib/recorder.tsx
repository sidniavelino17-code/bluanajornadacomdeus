import {localDate} from "./bible";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { downloadBlob } from './backup';
import { MAX_AUDIO_MB } from './library';

interface RecordingState { meetingId: string | null; status: 'idle' | 'requesting' | 'recording' | 'paused' | 'finished'; seconds: number; blob: Blob | null; start: (id: string) => Promise<void>; pause: () => void; resume: () => void; stop: () => void; discard: () => void; download: () => void }
const Context = createContext<RecordingState | null>(null);
export function RecorderProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<RecordingState['status']>('idle');
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const elapsed = useRef(0);
  const started = useRef(0);
  const disposed = useRef(false);
  const requesting = useRef(false);
  const release = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  useEffect(() => {
    disposed.current=false;
    return () => {
      disposed.current=true;
      const media=recorder.current;
      if(media){
        media.onstop=null;
        media.ondataavailable=null;
        media.onerror=null;
        if(media.state!=='inactive')media.stop();
      }
      release();
    };
  }, []);
  useEffect(() => {
    if (status !== 'recording' && status !== 'paused' && status !== 'finished') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    const timer = setInterval(() => setSeconds(Math.floor((elapsed.current + (recorder.current?.state === 'recording' ? Date.now() - started.current : 0)) / 1000)), 1000);
    return () => { window.removeEventListener('beforeunload', warn); clearInterval(timer); };
  }, [status]);
  const stop = () => {
    if (recorder.current?.state === 'recording') elapsed.current += Date.now() - started.current;
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
  };
  const start = async (id: string) => {
    if (recorder.current?.state === 'recording' || recorder.current?.state === 'paused' || blob || status === 'requesting') return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { toast.error('Este navegador não permite gravar. Use um navegador atualizado com acesso ao microfone.'); return; }
    if(requesting.current || disposed.current)return;
    requesting.current=true;
    setStatus('requesting');
    try {
      const input = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false });
      if(disposed.current){input.getTracks().forEach(track=>track.stop());return;}
      stream.current = input;
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
      const media = new MediaRecorder(input, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
      recorder.current = media;
      const chunks: Blob[] = []; let bytes = 0;
      media.ondataavailable = e => {
        if (e.data.size) { chunks.push(e.data); bytes += e.data.size; }
        if (bytes >= (MAX_AUDIO_MB - 1) * 1024 * 1024 && media.state !== 'inactive') { toast('Limite de gravação atingido. Finalizando para você salvar.'); stop(); }
      };
      media.onstop = () => { setBlob(new Blob(chunks, { type: media.mimeType })); setSeconds(Math.floor(elapsed.current / 1000)); setStatus('finished'); release(); };
      media.onerror = () => { toast.error('A gravação foi interrompida. Salve o trecho disponível.'); stop(); };
      input.getAudioTracks().forEach(track => track.addEventListener('ended', () => { if (media.state !== 'inactive') { toast.error('O microfone foi desconectado. Finalizando o trecho gravado.'); stop(); } }));
      elapsed.current = 0; started.current = Date.now(); setSeconds(0); setMeetingId(id);
      media.start(1000); setStatus('recording');
    } catch { release(); if(disposed.current)return; setStatus('idle'); toast.error('Não foi possível acessar o microfone. Confira a permissão e se outro aplicativo está usando a entrada.'); } finally {requesting.current=false;}
  };
  const pause = () => { if (recorder.current?.state !== 'recording') return; elapsed.current += Date.now() - started.current; recorder.current.pause(); setStatus('paused'); };
  const resume = () => { if (recorder.current?.state !== 'paused') return; started.current = Date.now(); recorder.current.resume(); setStatus('recording'); };
  const discard = () => { setBlob(null); setStatus('idle'); setMeetingId(null); setSeconds(0); recorder.current = null; };
  const download = () => { if (blob) downloadBlob(blob, `reuniao-${localDate()}.${blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm'}`); };
  return <Context.Provider value={{ meetingId, status, seconds, blob, start, pause, resume, stop, discard, download }}>
    {status !== 'idle' && <aside aria-label="Gravação em andamento" className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-2 border-b border-border bg-card p-2 text-sm">
      <span role="status">{status === 'finished' ? 'Gravação pronta para salvar' : status === 'paused' ? 'Gravação pausada' : status === 'requesting' ? 'Aguardando microfone' : '● Gravando'} • {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2,'0')}</span>
      {status === 'recording' && <Button size="sm" variant="secondary" onClick={pause}>Pausar gravação</Button>}
      {status === 'paused' && <Button size="sm" onClick={resume}>Retomar gravação</Button>}
      {(status === 'paused' || status === 'recording') && <Button size="sm" variant="outline" onClick={stop}>Finalizar gravação</Button>}
      {blob && <Button size="sm" onClick={download}>Baixar gravação</Button>}
    </aside>}
    {children}
  </Context.Provider>;
}
export function useRecorder() { const value = useContext(Context); if (!value) throw new Error('RecorderProvider ausente'); return value; }
