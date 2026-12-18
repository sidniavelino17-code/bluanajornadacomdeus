import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { CloudDownload, Download, Mic, Mic2, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { ConfirmDialog } from './confirm-dialog';
import { downloadRecording, prepareMeetingAudio, prayerBackgroundsQuery, recordingsQuery, saveRecording, setlistQuery, songsQuery } from '@/lib/library';
import { prayerSong } from '@/lib/prayer-backgrounds';
import { preparationPaths, preparationReady } from '@/lib/offline';
import { useRecorder } from '@/lib/recorder';
import { songsForMeeting } from '@/lib/meetings';

export function MeetingTools({ meetingId }: { meetingId: string }) {
  const { data: songs } = useSuspenseQuery(songsQuery);
  const { data: setlist } = useSuspenseQuery(setlistQuery(meetingId));
  const { data: backgrounds } = useSuspenseQuery(prayerBackgroundsQuery);
  const queryClient = useQueryClient();
  const recorder = useRecorder();
  const [progress, setProgress] = useState('');
  const [discard, setDiscard] = useState(false);
  const queue = useMemo(() => {
    const allowed = new Map(songsForMeeting(songs, meetingId).map(s => [s.id, s]));
    return [...setlist.flatMap(item => { const song = allowed.get(item.song_id); return song ? [song] : []; }), ...backgrounds.map(prayerSong)];
  }, [songs, setlist, meetingId, backgrounds]);
  const paths = preparationPaths(queue);
  const ready = preparationReady(paths);
  const prepare = useMutation({ mutationFn: () => prepareMeetingAudio(queue, (done, total) => setProgress(`${done} de ${total} áudios preparados`)), onError: (e) => toast.error(e.message) });
  const save = useMutation({ mutationFn: async () => { if (!recorder.blob || !recorder.meetingId) throw new Error('Nenhuma gravação disponível.'); await saveRecording(recorder.meetingId, recorder.blob, recorder.seconds); }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['meeting_recordings'] }); recorder.discard(); toast.success('Gravação salva na sua conta.'); }, onError: () => toast.error('Não foi possível salvar. Baixe a gravação agora ou tente novamente com internet.') });
  const recordings = useQuery(recordingsQuery(meetingId));
  const download = useMutation({ mutationFn: downloadRecording, onError: () => toast.error('Não foi possível baixar. Confira a conexão.') });
  return <section aria-label="Ferramentas da reunião" className="mt-5 grid gap-4">
    <section aria-label="Proteção contra quedas de internet" className="relative isolate overflow-hidden rounded-[1.7rem] border border-blue-500/75 bg-gradient-to-br from-[#061b43] via-[#04132e] to-[#020817] p-4 shadow-[inset_0_1px_22px_rgba(0,105,255,.16),0_0_30px_-14px_rgba(0,145,255,.8)] sm:p-5">
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 -z-10 size-48 rounded-full bg-blue-500/20 blur-3xl" />
      <h2 className="flex items-center gap-3 text-base font-bold leading-snug text-white sm:text-lg">
        <WifiOff className="size-7 shrink-0 text-cyan-100" strokeWidth={1.8} />
        Proteção contra quedas de internet
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="outline" className="group h-auto min-h-[104px] flex-col gap-2 rounded-[1.45rem] border-blue-500/80 bg-[#061735]/90 px-2 py-4 text-white shadow-[inset_0_1px_14px_rgba(0,105,255,.2),0_0_18px_-8px_rgba(0,145,255,.95)] hover:border-cyan-300 hover:bg-blue-950 focus-visible:ring-cyan-300"
          disabled={!paths.length || prepare.isPending} onClick={() => prepare.mutate()}>
          <CloudDownload className="size-9 text-white transition-transform group-hover:-translate-y-0.5" strokeWidth={1.8} />
          <span className="text-sm font-semibold">{prepare.isPending ? 'Preparando…' : ready ? 'Preparado' : 'Preparar áudio'}</span>
        </Button>
        <Button variant="outline" className="group h-auto min-h-[104px] flex-col gap-2 rounded-[1.45rem] border-blue-500/80 bg-[#061735]/90 px-2 py-4 text-white shadow-[inset_0_1px_14px_rgba(0,105,255,.2),0_0_18px_-8px_rgba(0,145,255,.95)] hover:border-cyan-300 hover:bg-blue-950 focus-visible:ring-cyan-300"
          disabled={recorder.status !== 'idle'} onClick={() => void recorder.start(meetingId)}>
          <Mic className="size-9 text-white transition-transform group-hover:scale-105" strokeWidth={1.8} />
          <span className="text-sm font-semibold">Gravar</span>
        </Button>
      </div>
      <p role="status" className={`mt-3 min-h-4 text-center text-xs ${ready ? 'text-cyan-200' : 'text-blue-100/70'}`}>
        {ready ? 'Áudios do roteiro preparados neste aparelho.' : progress || 'Prepare os áudios antes da reunião.'}
      </p>
      <details className="mt-2 text-xs text-blue-100/65">
        <summary className="cursor-pointer py-1 text-center">Sobre a proteção offline</summary>
        <p className="mt-2 leading-relaxed">Prepara Música, Fundo e Refrão do roteiro e os três fundos rápidos neste aparelho. Mantenha o app aberto: fechar ou recarregar exige preparar novamente com internet. Pode levar alguns minutos e ocupar memória. Alterou o roteiro? Prepare novamente.</p>
      </details>
    </section>

    <section aria-label="Gravador de reunião" className="relative isolate overflow-hidden rounded-[1.7rem] border border-blue-500/75 bg-gradient-to-br from-[#061b43] via-[#04132e] to-[#020817] p-4 shadow-[inset_0_1px_22px_rgba(0,105,255,.16),0_0_30px_-14px_rgba(0,145,255,.8)] sm:p-5">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-12 -z-10 size-48 rounded-full bg-cyan-500/20 blur-3xl" />
      <h2 className="flex items-center gap-3 text-base font-bold text-white sm:text-lg">
        <Mic2 className="size-7 shrink-0 text-cyan-100" strokeWidth={1.8} />
        Gravador de reunião
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {recorder.blob && <>
          <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Salvando…' : 'Salvar gravação'}</Button>
          <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => setDiscard(true)}>Descartar</Button>
        </>}
        {!recorder.blob && recorder.status === 'idle' && <p className="text-xs text-blue-100/70">Pronto para gravar pelo microfone.</p>}
        {recorder.status === 'requesting' && <p role="status" className="text-xs text-blue-100/80">Aguardando permissão do microfone…</p>}
        {recorder.status === 'recording' && <p role="status" className="text-xs text-cyan-200">Gravando • {Math.floor(recorder.seconds / 60)}:{String(recorder.seconds % 60).padStart(2, '0')}</p>}
        {recorder.status === 'paused' && <p role="status" className="text-xs text-blue-100/80">Gravação pausada.</p>}
        {recorder.status === 'finished' && !recorder.blob && <p role="status" className="text-xs text-blue-100/80">Finalizando gravação…</p>}
      </div>
      <details className="mt-3 text-xs text-blue-100/65">
        <summary className="cursor-pointer py-1">Cuidados com a gravação</summary>
        <p className="mt-2 leading-relaxed">Grava o microfone ou a entrada conectada à mesa, sem comandar a música. O microfone também pode captar o som do ambiente: avise os participantes. No celular, mantenha o app visível; tela bloqueada e outros aplicativos podem interromper a gravação. Faça um teste antes da reunião. Baixe ou salve antes de fechar. Limite: 500 MB.</p>
      </details>
      <div className="mt-4 border-t border-blue-300/15 pt-3">
        <h3 className="text-sm font-semibold text-white">Gravações salvas</h3>
        {recordings.isPending ? <p className="mt-2 text-xs text-blue-100/65">Carregando…</p> : recordings.isError ? <Button variant="ghost" size="sm" className="mt-1 text-blue-100" onClick={() => void recordings.refetch()}>Tentar novamente</Button> : !recordings.data?.length ? <p className="mt-1 text-xs text-blue-100/65">Nenhuma gravação salva.</p> : <ul className="mt-2 grid gap-2">{recordings.data.map(r => <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span className="min-w-0 text-xs text-blue-50">{r.title} · {Math.floor(r.duration_seconds / 60)} min</span><Button size="sm" variant="outline" className="border-blue-400/40 text-blue-50 hover:bg-blue-950" disabled={download.isPending} onClick={() => download.mutate(r)}><Download className="size-4" /> Baixar</Button></li>)}</ul>}
      </div>
      <ConfirmDialog open={discard} onOpenChange={setDiscard} title="Descartar a gravação?" description="O áudio ainda não salvo será perdido. Baixe ou salve antes de continuar." confirmLabel="Descartar" onConfirm={() => { recorder.discard(); setDiscard(false); }} />
    </section>
  </section>;
}