import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Flame, HandHeart, Settings2, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { ConfirmDialog } from './confirm-dialog';
import { deletePrayerBackground, keys, MAX_AUDIO_MB, prayerBackgroundsQuery, savePrayerBackground } from '@/lib/library';
import { PRAYER_BUTTONS, prayerSong, type PrayerBackground, type PrayerKind } from '@/lib/prayer-backgrounds';
import { usePlayer } from '@/lib/player';
import { cn } from '@/lib/utils';

export function PrayerShortcuts({ meetingId, live = false }: { meetingId: string | null; live?: boolean }) {
  const { data: backgrounds } = useSuspenseQuery(prayerBackgroundsQuery);
  const p = usePlayer();
  const queryClient = useQueryClient();
  const [configure, setConfigure] = useState(false);
  const [removing, setRemoving] = useState<PrayerBackground | null>(null);
  const save = useMutation({
    mutationFn: ({ kind, file }: { kind: PrayerKind; file: File }) => savePrayerBackground(kind, file),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: keys.prayerBackgrounds }); toast.success('Fundo salvo. O botão já está pronto para tocar.'); },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: deletePrayerBackground,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.prayerBackgrounds }),
    onError: () => toast.error('Não foi possível remover o fundo.'),
  });
  return <section aria-label="Fundos rápidos" className="mt-4 min-w-0 rounded-2xl border border-gold/30 bg-background/40 p-3">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <h2 className="text-sm font-semibold text-gold">Fundos rápidos</h2>
      <Button variant="ghost" size="icon" aria-label="Configurar fundos rápidos" onClick={() => setConfigure(true)}><Settings2 /></Button>
    </div>
    <div className="mt-2 grid grid-cols-3 gap-2">
      {PRAYER_BUTTONS.map(({ kind, label }) => {
        const background = backgrounds.find(b => b.kind === kind);
        const active = !!background && p.current?.id === `prayer:${kind}` && p.current.backing_path === background.audio_path && p.isPlaying;
        return <Button key={kind} variant={active ? 'default' : 'outline'}
          className={cn('min-w-0 flex-col gap-1 px-1 py-3 text-center text-sm leading-tight', live ? 'min-h-24' : 'min-h-20')}
          aria-pressed={active} aria-label={label}
          onClick={() => background ? p.playQueue([prayerSong(background)], 0, meetingId, 'fundo') : setConfigure(true)}>
          {kind === 'forte' ? <Flame /> : <HandHeart />}
          <span>{label}</span>
          {!background && <span className="text-xs text-muted-foreground">Enviar áudio</span>}
        </Button>;
      })}
    </div>
    <p className="mt-2 text-xs text-muted-foreground">Um toque troca para o fundo escolhido, com entrada e saída suaves.</p>
    <Button variant={p.fading ? 'default' : 'secondary'} className="mt-3 min-h-12 w-full"
      disabled={!p.isPlaying && !p.loading} onClick={p.fading ? p.cancelFade : p.stopWithFade}>
      {p.fading ? 'Cancelar encerramento' : 'Encerrar com fade (4 s)'}
    </Button>
    <Dialog open={configure} onOpenChange={setConfigure}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Configurar fundos rápidos</DialogTitle>
          <DialogDescription>Envie um áudio independente para cada botão. Estes três fundos ficam disponíveis em todas as suas reuniões. Até {MAX_AUDIO_MB} MB por arquivo.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {PRAYER_BUTTONS.map(({ kind, label }) => {
            const background = backgrounds.find(b => b.kind === kind);
            const busy = save.isPending || remove.isPending;
            return <section key={kind} aria-label={`Arquivo de ${label}`} className="min-w-0 rounded-xl border border-border p-3">
              <h3 className="font-semibold">{label}</h3>
              <p className="mt-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">{background?.filename ?? 'Nenhum áudio enviado.'}</p>
              <label className="mt-3 inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-medium">
                <Upload className="size-4 shrink-0" /><span>{save.isPending && save.variables.kind === kind ? 'Enviando…' : background ? 'Trocar áudio' : 'Enviar áudio'}</span>
                <input type="file" className="sr-only" aria-label={`Enviar áudio de ${label}`} disabled={busy}
                  accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.webm"
                  onChange={e => { const file = e.target.files?.[0]; if (file) save.mutate({ kind, file }); e.target.value = ''; }} />
              </label>
              {background && <Button variant="ghost" className="mt-2" disabled={busy} onClick={() => setRemoving(background)}>Remover áudio de {label}</Button>}
            </section>;
          })}
        </div>
        <p className="text-xs text-muted-foreground">Enviar ou trocar arquivos não altera o som que já está tocando. Para usar o novo áudio, toque no atalho.</p>
        <Button disabled={save.isPending || remove.isPending} onClick={() => setConfigure(false)}>Concluir</Button>
      </DialogContent>
    </Dialog>
    <ConfirmDialog open={!!removing} onOpenChange={open => !open && setRemoving(null)} title="Remover este fundo?"
      description="O botão ficará sem áudio até você enviar outro arquivo." confirmLabel="Remover fundo"
      onConfirm={() => { if (removing) remove.mutate(removing); setRemoving(null); }} />
  </section>;
}