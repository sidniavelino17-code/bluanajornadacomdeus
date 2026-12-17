import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Download, Mic, WifiOff } from 'lucide-react';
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
  return <section aria-label="Ferramentas da reunião" className="mt-5 grid gap-4 rounded-2xl border border-border bg-card p-4 md:grid-cols-2">
    <div className="min-w-0">
      <h2 className="flex items-center gap-2 font-semibold"><WifiOff className="size-4 shrink-0"/> Proteção contra quedas de internet</h2>
      <p className="mt-2 text-sm text-muted-foreground">Prepara Música, Fundo e Refrão do roteiro e os três fundos rápidos neste aparelho. Mantenha o app aberto: fechar ou recarregar exige preparar novamente com internet.</p>
      <Button className="mt-3" variant="secondary" disabled={!paths.length || prepare.isPending} onClick={() => prepare.mutate()}><Download/> {prepare.isPending ? 'Preparando áudios…' : ready ? 'Conferir preparação' : 'Preparar roteiro'}</Button>
      <p role="status" className={`mt-2 text-sm ${ready ? 'text-primary' : 'text-muted-foreground'}`}>{ready ? 'Todos os áudios do roteiro estão preparados nesta sessão.' : progress || 'Adicione músicas ao roteiro e prepare antes da reunião.'}</p>
      <p className="mt-1 text-xs text-muted-foreground">Pode levar vários minutos e ocupar bastante memória. Alterou o roteiro? Prepare novamente. Não permite reabrir o app sem internet.</p>
    </div>
    <div className="min-w-0">
      <h2 className="flex items-center gap-2 font-semibold"><Mic className="size-4 shrink-0"/> Gravador de reunião</h2>
      <p className="mt-2 text-sm text-muted-foreground">Grava o microfone ou a entrada conectada à mesa, sem comandar a música. O microfone também pode captar o som do ambiente. Avise os participantes.</p>
      <p className="mt-2 text-xs text-muted-foreground">No celular, mantenha o app visível. Tela bloqueada e outros aplicativos podem interromper a gravação ou alterar a reprodução. Faça um teste no seu aparelho antes do culto.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={recorder.status !== 'idle'} onClick={() => void recorder.start(meetingId)}><Mic/> Gravar reunião</Button>
        {recorder.blob && <><Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Salvando…' : 'Salvar gravação na conta'}</Button><Button variant="ghost" disabled={save.isPending} onClick={() => setDiscard(true)}>Descartar gravação</Button></>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Ao finalizar, baixe ou salve antes de fechar. Limite: 500 MB. Gravações não entram no backup musical.</p>
      <h3 className="mt-4 text-sm font-semibold">Gravações salvas</h3>
      {recordings.isPending ? <p className="text-sm text-muted-foreground">Carregando gravações…</p> : recordings.isError ? <Button variant="ghost" onClick={() => void recordings.refetch()}>Tentar carregar gravações</Button> : !recordings.data?.length ? <p className="mt-1 text-sm text-muted-foreground">Nenhuma gravação salva nesta reunião.</p> : <ul className="mt-2 grid gap-2">{recordings.data.map(r => <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span className="min-w-0 text-sm">{r.title} · {Math.floor(r.duration_seconds / 60)} min</span><Button size="sm" variant="outline" disabled={download.isPending} onClick={() => download.mutate(r)}>Baixar</Button></li>)}</ul>}
    </div>
    <ConfirmDialog open={discard} onOpenChange={setDiscard} title="Descartar a gravação?" description="O áudio ainda não salvo será perdido. Baixe ou salve antes de continuar." confirmLabel="Descartar" onConfirm={() => { recorder.discard(); setDiscard(false); }}/>
  </section>;
}
