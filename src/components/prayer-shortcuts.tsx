import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Flame, HandHeart, Settings2, ShieldPlus, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { ConfirmDialog } from './confirm-dialog';
import { deletePrayerBackground, keys, MAX_AUDIO_MB, prayerBackgroundsQuery, savePrayerBackground } from '@/lib/library';
import { PRAYER_BUTTONS, prayerSong, type PrayerBackground, type PrayerKind } from '@/lib/prayer-backgrounds';
import { usePlayer } from '@/lib/player';
import { cn } from '@/lib/utils';

const shortcutIcons = { forte: Flame, clamor: ShieldPlus, buscar: HandHeart };

export function PrayerShortcuts({ live = false }: { meetingId: string | null; live?: boolean }) {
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
  return <section aria-label="Fundos rápidos" className="mt-4 min-w-0 rounded-[1.65rem] border border-gold/35 bg-[#030b1c]/90 p-4 shadow-[0_0_28px_-18px_rgba(245,190,65,.35)] sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-bold tracking-tight text-gold sm:text-lg">Fundos rápidos</h2>
      <Button variant="ghost" size="icon" aria-label="Configurar fundos rápidos" className="rounded-full text-muted-foreground hover:text-gold" onClick={() => setConfigure(true)}><Settings2 /></Button>
    </div>
    <div className="mt-3 grid grid-cols-2 min-[390px]:grid-cols-3 gap-2.5 sm:gap-3">
      {PRAYER_BUTTONS.map(({ kind, label }) => {
        const background = backgrounds.find(b => b.kind === kind);
        const active = !!background && p.prayerBackground?.id === `prayer:${kind}` && p.prayerBackground.backing_path === background.audio_path;
        const Icon = shortcutIcons[kind];
        return <Button key={kind} variant="outline"
          className={cn('group h-auto min-h-[108px] min-w-0 flex-col justify-center gap-2 rounded-[1.35rem] border border-blue-500/75 bg-gradient-to-b from-blue-950/95 via-[#071633] to-[#020817] px-1.5 py-3 text-center text-white shadow-[inset_0_1px_12px_rgba(0,105,255,.22),0_0_18px_-9px_rgba(0,145,255,.95)] transition-all hover:border-cyan-300 hover:shadow-[inset_0_1px_18px_rgba(0,130,255,.35),0_0_22px_-6px_rgba(0,190,255,.95)] focus-visible:ring-cyan-300 sm:min-h-[124px] sm:gap-2.5',
            live && 'min-h-[116px]')}
          aria-pressed={active} aria-label={`${label}${active ? ', encerrar fundo' : background ? ', tocar fundo' : ', configurar áudio'}`}
          type="button" onClick={() => background ? (active ? p.stopWithFade() : p.playPrayerBackground(prayerSong(background))) : setConfigure(true)}>
          <Icon className={cn('size-8 shrink-0 text-white transition-transform group-hover:scale-110 sm:size-9', active && 'text-cyan-200')} strokeWidth={1.8} />
          <span className="max-w-full text-[11px] font-semibold leading-tight sm:text-sm">{label}</span>
          {!background && <span className="text-[10px] font-normal text-blue-100/65 sm:text-xs">Enviar áudio</span>}
          {active && <span className="text-[10px] font-semibold text-cyan-200">Tocando</span>}
        </Button>;
      })}
    </div>
    <p role="status" className="mt-3 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
      {p.prayerBackground && p.current
        ? <>Roteiro em pausa · {p.index + 1} de {p.queue.length} · <strong className="text-foreground">{p.current.title}</strong></>
        : 'Troque de fundo sem perder o ponto do roteiro.'}
    </p>
    <Button variant="secondary" className="mt-3 h-auto min-h-12 w-full whitespace-normal rounded-2xl border border-white/5 bg-slate-900/80 text-sm text-slate-200 hover:bg-slate-800"
      disabled={!p.isPlaying && !p.loading && !p.prayerBackground} onClick={p.fading ? p.cancelFade : p.stopWithFade}>
      {p.fading ? 'Cancelar encerramento' : p.prayerBackground && p.current
        ? 'Encerrar fundo e voltar ao roteiro (4 s)' : 'Encerrar com fade (4 s)'}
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