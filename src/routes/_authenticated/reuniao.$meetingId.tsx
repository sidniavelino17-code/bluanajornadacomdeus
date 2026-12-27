import { useAgendaLayout } from "@/components/agenda-layout";
import { LiveMeeting } from "@/components/live-meeting";
import { categoryLabel, meetingStageLabel, roteiroCategories } from "@/lib/meetings";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, ListMusic, ListPlus, Play, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { MeetingTools } from "@/components/meeting-tools";
import { PrayerShortcuts } from '@/components/prayer-shortcuts';
import { prayerBackgroundsQuery } from '@/lib/library';
import { AiSetlistDialog } from "@/components/ai-setlist-dialog";
import { CategoryIcon, TONE } from "@/components/brand";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { SongFormDialog } from "@/components/song-form-dialog";
import { SongPickerDialog } from "@/components/song-picker-dialog";
import { SongRow } from "@/components/song-row";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pageHead } from "@/lib/head";
import {
  addSetlistItems,
  addSlotItem,
  clearCategory,
  clearHistory,
  clearSetlist,
  historyQuery,
  keys,
  removeSetlistItem,
  removeSlotItem,
  replaceSetlist,
  saveSetlistOrder,
  saveSlotOrder,
  setlistQuery,
  slotsQuery,
  songsQuery,
  type SetlistItem,
  type SlotItem,
  type Song,
} from "@/lib/library";
import { categoriesFor, getMeeting, songsForMeeting, type Meeting, type MeetingCategory } from "@/lib/meetings";
import { usePlayer } from "@/lib/player";
import { moveItem } from "@/lib/queue";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reuniao/$meetingId")({
  validateSearch: (s: Record<string, unknown>): { aba?: string } => {
    const aba = s["aba"];
    return typeof aba === "string" ? { aba } : {};
  },
  loader: async ({ context, params }) => {
    if (!getMeeting(params.meetingId)) throw notFound();
    await Promise.all([
      context.queryClient.ensureQueryData(songsQuery),
      context.queryClient.ensureQueryData(prayerBackgroundsQuery),
      context.queryClient.ensureQueryData(slotsQuery(params.meetingId)),
      context.queryClient.ensureQueryData(setlistQuery(params.meetingId)),
      context.queryClient.ensureQueryData(historyQuery(params.meetingId)),
    ]);
  },
  head: ({ params }) =>
    pageHead(getMeeting(params.meetingId)?.name ?? "Reunião", "Sugestão musical, roteiro e histórico da reunião."),
  component: MeetingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

interface FormState {
  song: Song | null;
  category: string;
  onSaved: ((song: Song) => void) | null;
}

interface Confirm {
  title: string;
  description: string;
  confirmLabel: string;
  action: () => void;
}

const TABS = ["sugestao", "roteiro", "historico"];

function MeetingPage() {
  const { meetingId } = Route.useParams();
  const meeting = getMeeting(meetingId);
  if (!meeting) return <RouteNotFound />;
  return <MeetingView key={meeting.id} meeting={meeting} />;
}

function MeetingView({ meeting }: { meeting: Meeting }) {
  const { simple, toggle } = useAgendaLayout();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = search.aba && TABS.includes(search.aba) ? search.aba : simple ? "roteiro" : "sugestao";
  const [form, setForm] = useState<FormState | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  return (
    <div>
      {toggle}
      <Link to="/agenda" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Agenda de reuniões
      </Link>
      <p className={cn("mt-4 text-xs font-bold uppercase tracking-widest", meeting.kind === "fju" ? "text-tone-violet" : "text-tone-blue")}>
        {meeting.day}
      </p>
      <h1 className="mt-1 text-3xl font-bold [overflow-wrap:anywhere] md:text-4xl">{meeting.name}</h1>
      <div className="mt-4 rounded-2xl border border-border bg-card p-3">
        <PrayerShortcuts meetingId={meeting.id} />
        {!simple && <MeetingTools meetingId={meeting.id} />}
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => void navigate({ to: ".", search: !simple && v === "sugestao" ? {} : { aba: v }, replace: true })}
        className="mt-6"
      >
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 p-1 sm:inline-flex sm:w-auto">
          <TabsTrigger value="sugestao" className={cn(simple && "order-2", "min-w-0 whitespace-normal px-2 py-2 sm:px-4")}>
            {simple ? "Músicas" : "Sugestão Musical 🎶"}
          </TabsTrigger>
          <TabsTrigger value="roteiro" className="min-w-0 whitespace-normal px-2 py-2 sm:px-4">
            Roteiro
          </TabsTrigger>
          <TabsTrigger value="historico" className="order-3 min-w-0 whitespace-normal px-2 py-2 sm:px-4">
            {simple ? "Mais" : "Histórico"}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sugestao" className="mt-5">
          <SuggestionTab meeting={meeting} openForm={setForm} ask={setConfirm} />
        </TabsContent>
        <TabsContent value="roteiro" className="mt-5">
          <SetlistTab simple={simple} meeting={meeting} openForm={setForm} ask={setConfirm} />
        </TabsContent>
        <TabsContent value="historico" className="mt-5">
          {simple && <MeetingTools meetingId={meeting.id} />}
          <HistoryTab meeting={meeting} ask={setConfirm} />
        </TabsContent>
      </Tabs>

      <SongFormDialog
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
        song={form?.song ?? null}
        defaults={{ meetings: [meeting.id], category: form?.category ?? "" }}
        onSaved={form?.onSaved ?? null}
      />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.title ?? ""}
        description={confirm?.description ?? ""}
        confirmLabel={confirm?.confirmLabel ?? "Confirmar"}
        onConfirm={() => {
          confirm?.action();
          setConfirm(null);
        }}
      />
    </div>
  );
}

interface TabProps {
  meeting: Meeting;
  openForm: (form: FormState) => void;
  ask: (confirm: Confirm) => void;
}

function useAllowedSongs(meetingId: string) {
  const { data: songs } = useSuspenseQuery(songsQuery);
  return useMemo(() => new Map(songsForMeeting(songs, meetingId).map((s) => [s.id, s])), [songs, meetingId]);
}

function SuggestionTab({ meeting, openForm, ask }: TabProps) {
  const queryClient = useQueryClient();
  const player = usePlayer();
  const allowed = useAllowedSongs(meeting.id);
  const { data: slots } = useSuspenseQuery(slotsQuery(meeting.id));
  const [picker, setPicker] = useState<MeetingCategory | null>(null);
  const key = keys.slots(meeting.id);

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch {
      toast.error("Não foi possível salvar a alteração.");
    } finally {
      await queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const entriesOf = (categoryId: string) =>
    slots
      .filter((s) => s.category_id === categoryId)
      .flatMap((item) => {
        const song = allowed.get(item.song_id);
        return song ? [{ item, song }] : [];
      });

  const move = (categoryId: string, from: number, to: number) => {
    const reordered = moveItem(entriesOf(categoryId), from, to).map((e, position) => ({ ...e.item, position }));
    queryClient.setQueryData<SlotItem[]>(key, (old = []) => [
      ...old.filter((s) => s.category_id !== categoryId),
      ...reordered,
    ]);
    void run(() => saveSlotOrder(reordered));
  };

  const add = (category: MeetingCategory, song: Song) =>
    void run(() => addSlotItem(meeting.id, category.id, song.id, entriesOf(category.id).length));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {categoriesFor(meeting).map((category) => {
        const entries = entriesOf(category.id);
        const tone = TONE[category.tone];
        return (
          <section
            key={category.id}
            aria-label={category.label}
            className={cn("rounded-2xl border bg-card p-4", tone.border)}
          >
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="flex min-w-0 items-center gap-3">
                <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-xl", tone.bg, tone.text)}>
                  <CategoryIcon name={category.icon} className="size-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="whitespace-normal [overflow-wrap:anywhere] text-lg font-semibold">{category.label}</h2>
                  <p className="text-xs text-muted-foreground">
                    {entries.length === 1 ? "1 música" : `${entries.length} músicas`}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                disabled={entries.length === 0}
                onClick={() => player.playQueue(entries.map((e) => e.song), 0, meeting.id)}
                aria-label={`Tocar tudo de ${category.label}`}
              >
                <Play /> Tocar tudo
              </Button>
            </div>

            {entries.length > 0 ? (
              <ul className="mt-3 grid gap-1">
                {entries.map(({ item, song }, i) => (
                  <SongRow
                    key={item.id}
                    song={song}
                    number={i + 1}
                    active={player.current?.id === song.id && player.meetingId === meeting.id}
                    onPlay={() => player.playQueue([song], 0, meeting.id)}
                    onUp={i > 0 ? () => move(category.id, i, i - 1) : null}
                    onDown={i < entries.length - 1 ? () => move(category.id, i, i + 1) : null}
                    onEdit={() => openForm({ song, category: category.id, onSaved: null })}
                    removeLabel="Remover da categoria"
                    onRemove={() =>
                      ask({
                        title: `Remover "${song.title}"?`,
                        description: `A música sai de ${category.label}, mas continua na biblioteca.`,
                        confirmLabel: "Remover",
                        action: () => void run(() => removeSlotItem(item.id)),
                      })
                    }
                  />
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-5 text-center text-sm text-muted-foreground">
                Nenhuma música neste momento ainda.
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPicker(category)} aria-label={`Adicionar música em ${category.label}`}>
                <Plus /> Adicionar música
              </Button>
              {entries.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() =>
                    ask({
                      title: `Limpar ${category.label}?`,
                      description: "Todas as músicas saem desta categoria. Elas continuam na biblioteca.",
                      confirmLabel: "Limpar categoria",
                      action: () => void run(() => clearCategory(meeting.id, category.id)),
                    })
                  }
                >
                  <Trash2 /> Limpar
                </Button>
              )}
            </div>
          </section>
        );
      })}

      {picker && (
        <SongPickerDialog
          open
          onOpenChange={(open) => !open && setPicker(null)}
          meeting={meeting}
          title={`Adicionar em ${picker.label}`}
          addedIds={entriesOf(picker.id).map((e) => e.song.id)}
          onPick={(song) => add(picker, song)}
          onCreateNew={() => {
            const category = picker;
            setPicker(null);
            openForm({
              song: null,
              category: category.id,
              onSaved: (song) => {
                if (song.meetings.includes(meeting.id)) add(category, song);
              },
            });
          }}
        />
      )}
    </div>
  );
}

function SetlistTab({ meeting, openForm, ask, simple }: TabProps & { simple: boolean }) {
  const [live, setLive] = useState<Song[] | null>(null);
  const [edit, setEdit] = useState(false);
  const [undo, setUndo] = useState<SetlistItem[] | null>(null);
  const [swap, setSwap] = useState<SetlistItem | null>(null);
  const { userEmail } = Route.useRouteContext();
  const modelKey = "bluana:model:" + userEmail + ":" + meeting.id;
  const queryClient = useQueryClient();
  const player = usePlayer();
  const allAllowed = useAllowedSongs(meeting.id);
  const stageIds = new Set(roteiroCategories(meeting).map(stage=>stage.id));
  const allowed = new Map([...allAllowed].filter(([,song])=>stageIds.has(song.category)));
  const { data: setlist } = useSuspenseQuery(setlistQuery(meeting.id));
  const { data: slots } = useSuspenseQuery(slotsQuery(meeting.id));
  const [picker, setPicker] = useState(false);
  const [ai, setAi] = useState(false);
  const key = keys.setlist(meeting.id);

  const entries = setlist.flatMap((item) => {
    const song = allowed.get(item.song_id);
    return song ? [{ item, song }] : [];
  });
  const queue = entries.map((e) => e.song);
  const before = [...allAllowed.values()].filter(song=>song.category === "antes");

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch {
      toast.error("Não foi possível salvar a alteração.");
    } finally {
      await queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const move = (from: number, to: number) => {
    setUndo(setlist);
    const reordered = [...moveItem(entries, from, to).map(e=>e.item), ...setlist.filter(row=>!entries.some(e=>e.item.id===row.id))].map((row,position)=>({...row,position}));
    queryClient.setQueryData<SetlistItem[]>(key, reordered);
    void run(() => saveSetlistOrder(reordered));
  };

  const nextPosition = setlist.reduce((max, s) => Math.max(max, s.position + 1), 0);

  const fillFromCategories = () => {
    const present = new Set(entries.map((e) => e.song.id));
    const ids: string[] = [];
    for (const category of roteiroCategories(meeting)) {
      for (const slot of slots.filter((s) => s.category_id === category.id)) {
        if (allowed.has(slot.song_id) && !present.has(slot.song_id)) {
          present.add(slot.song_id);
          ids.push(slot.song_id);
        }
      }
    }
    if (ids.length === 0) {
      toast("Não há músicas novas nas categorias para incluir.");
      return;
    }
    void run(() => addSetlistItems(meeting.id, ids, nextPosition));
  };

  function saveModel() {
    try {
      localStorage.setItem(modelKey, JSON.stringify(queue.map(song => song.id)));
      toast.success("Modelo salvo neste aparelho.");
    } catch { toast.error("Não foi possível salvar o modelo."); }
  }
  function appendModel() {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(modelKey) ?? "[]");
      if (!Array.isArray(ids) || !ids.length || !ids.every(id => allowed.has(id))) {
        toast("Nenhum modelo disponível para esta reunião."); return;
      }
      ask({title: "Adicionar modelo?", description: ids.length + " faixas serão acrescentadas ao final do roteiro.", confirmLabel: "Adicionar",
        action: () => void run(() => addSetlistItems(meeting.id, ids, nextPosition)) });
    } catch { toast.error("Não foi possível ler o modelo."); }
  }
  const missing = queue.filter(song => !song.audio_path && !song.backing_path && !song.chorus_path);
  return (
    <section aria-label="Roteiro de reprodução" className="rounded-2xl border border-border bg-card p-4">
      {player.prayerBackground && player.meetingId === meeting.id && <div role="status" className="mb-4 rounded-xl border border-primary/40 bg-primary/10 p-3"><p className="font-semibold">Fundo rápido em reprodução</p><p className="text-sm text-muted-foreground">Seu roteiro permanece disponível.</p><Button className="mt-2" variant="outline" onClick={player.toggle}>{player.current ? "Voltar ao roteiro" : "Encerrar fundo"}</Button></div>}
      <div className="mb-4 rounded-xl border border-border p-3"><h2 className="font-semibold">Antes da reunião · separado</h2><p className="text-xs text-muted-foreground">Não faz parte do roteiro oficial.</p>{before.map(song=><Button key={song.id} variant="ghost" className="w-full justify-start text-left whitespace-normal [overflow-wrap:anywhere]" onClick={()=>player.playQueue([song],0,meeting.id)}><Play /><span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{song.title}</span></Button>)}</div>
      <div className="mb-3 flex flex-wrap gap-1">{roteiroCategories(meeting).map((stage,i)=><span key={stage.id} className="max-w-full whitespace-normal [overflow-wrap:anywhere] rounded-md bg-secondary px-2 py-1 text-xs">{i+1}. {stage.label}</span>)}</div>
      {simple ? <>
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Roteiro · {queue.length}</h2>
          <Button variant="outline" onClick={() => setEdit(!edit)}>{edit ? "Pronto" : "Editar"}</Button>
        </div>
        {!!missing.length && <p role="status" className="my-2 text-sm text-amber-500">Sem áudio cadastrado: {missing.map(song => song.title).join(", ")}</p>}
        <div className="mt-3 flex gap-2">
          <Button className="min-h-12 flex-1" disabled={!queue.length || !!missing.length}
            onClick={() => setLive(queue)}><Play /> Iniciar reunião</Button>
          <Button className="min-h-12" variant="secondary" aria-label="Adicionar música ao roteiro" onClick={() => setPicker(true)}><Plus /></Button>
        </div>
        {live && <LiveMeeting userEmail={userEmail} meeting={meeting} songs={live} close={() => setLive(null)} />}
      </> : <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Roteiro de reprodução</h2>
          <p className="text-sm text-muted-foreground">
            A sequência da reunião, na ordem em que será tocada.
          </p>
        </div>
        <Button disabled={queue.length === 0} onClick={() => player.playQueue(queue, 0, meeting.id)} className="min-h-11">
          <Play /> Iniciar roteiro
        </Button>
      </div>}

      {entries.length > 0 ? (
        <ol className="mt-4 grid gap-1">
          {entries.map(({ item, song }, i) => (
            simple ? <li key={item.id} data-order={i} className={cn("rounded-xl border p-2", player.meetingId === meeting.id && player.current?.id === song.id && "border-primary bg-primary/10")}>
              <div className="flex items-center gap-2">
                {edit && <button className="size-11 touch-none rounded-lg bg-secondary text-xl" aria-label={"Mover " + song.title}
                  onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
                  onPointerUp={e => {
                    const target = document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-order]");
                    if (target && target.getAttribute("data-order") !== String(i)) move(i, Number(target.getAttribute("data-order")));
                  }}>⠿</button>}
                <button className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left"
                  disabled={edit || (!song.audio_path && !song.backing_path && !song.chorus_path)}
                  onClick={() => player.playQueue(queue,i,meeting.id)}>
                  <span className="text-primary">{i+1}</span>
                  <span className="min-w-0 flex-1"><span className="block whitespace-normal [overflow-wrap:anywhere] text-xs text-muted-foreground">{meetingStageLabel(meeting,song.category) || song.artist}</span>
                  <span className="block whitespace-normal [overflow-wrap:anywhere] font-semibold">{song.title}</span></span>
                  {!edit && <Play className="size-4 shrink-0" />}
                </button>
              </div>
              {edit && <div className="flex flex-wrap gap-1">
                <Button variant="ghost" disabled={!i} aria-label="Subir" onClick={() => move(i,i-1)}>↑</Button>
                <Button variant="ghost" disabled={i===entries.length-1} aria-label="Descer" onClick={() => move(i,i+1)}>↓</Button>
                <Button variant="ghost" onClick={() => setSwap(item)}>Trocar</Button>
                <Button variant="ghost" onClick={() => void run(() => addSetlistItems(meeting.id,[song.id],nextPosition))}>Duplicar</Button>
                <Button variant="ghost" aria-label="Remover" onClick={() => ask({title:"Remover do roteiro?",description:song.title,confirmLabel:"Remover",action:()=>void run(()=>removeSetlistItem(item.id))})}><Trash2 /></Button>
              </div>}
            </li> : <SongRow
              key={item.id}
              song={song}
              number={i + 1}
              active={player.current?.id === song.id && player.meetingId === meeting.id}
              onPlay={() => player.playQueue(queue, i, meeting.id)}
              onUp={i > 0 ? () => move(i, i - 1) : null}
              onDown={i < entries.length - 1 ? () => move(i, i + 1) : null}
              onEdit={() => openForm({ song, category: "", onSaved: null })}
              removeLabel="Remover do roteiro"
              onRemove={() =>
                ask({
                  title: `Remover "${song.title}" do roteiro?`,
                  description: "A música continua na biblioteca e nas categorias.",
                  confirmLabel: "Remover",
                  action: () => void run(() => removeSetlistItem(item.id)),
                })
              }
            />
          ))}
        </ol>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
          O roteiro está vazio. Adicione músicas ou monte a partir das categorias.
        </p>
      )}

      {simple && edit && <div className="mt-3 flex flex-wrap gap-2">
        {undo && undo.length === entries.length && undo.every(old => entries.some(e=>e.item.id===old.id && e.song.id===old.song_id)) &&
          <Button variant="secondary" onClick={() => { void run(()=>saveSetlistOrder(undo)); setUndo(null); }}>Desfazer ordem</Button>}
        <Button variant="outline" disabled={!queue.length} onClick={saveModel}>Salvar modelo</Button>
        <Button variant="outline" onClick={appendModel}>Usar modelo</Button>
      </div>}
      {(!simple || edit || !queue.length) && <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setPicker(true)}>
          <ListPlus /> Adicionar ao roteiro
        </Button>
        <Button variant="outline" onClick={fillFromCategories}>
          <Wand2 /> Montar pelas categorias
        </Button>
        <Button variant="outline" className="border-gold/40" onClick={() => setAi(true)}>
          <Sparkles className="text-gold" /> Montar com IA
        </Button>
        {entries.length > 0 && (
          <Button
            variant="ghost"
            className="text-muted-foreground"
            onClick={() =>
              ask({
                title: "Limpar o roteiro?",
                description: "Todas as músicas saem do roteiro desta reunião.",
                confirmLabel: "Limpar roteiro",
                action: () => void run(() => clearSetlist(meeting.id)),
              })
            }
          >
            <Trash2 /> Limpar
          </Button>
        )}
      </div>}

      {ai && (
        <AiSetlistDialog
          open
          onOpenChange={setAi}
          meeting={meeting}
          songs={allowed}
          hasSetlist={entries.length > 0}
          onApply={(songIds, mode) => {
            // Only songs linked to this meeting ever enter its roteiro.
            const ids = songIds.filter((id) => allowed.has(id));
            if (mode === "replace") {
              void run(() => replaceSetlist(meeting.id, ids));
              return;
            }
            const present = new Set(entries.map((e) => e.song.id));
            const fresh = ids.filter((id) => !present.has(id));
            if (fresh.length === 0) {
              toast("Essas músicas já estão no roteiro.");
              return;
            }
            void run(() => addSetlistItems(meeting.id, fresh, nextPosition));
          }}
        />
      )}

      {swap && <SongPickerDialog open meeting={meeting} title="Trocar música" addedIds={[swap.song_id]}
        onOpenChange={open => { if (!open) setSwap(null); }}
        onPick={song => {
          setSwap(null);
          if (allowed.has(song.id)) void run(() => saveSetlistOrder(setlist.map(row => row.id === swap.id ? {...row,song_id:song.id} : row)));
        }}
        onCreateNew={() => {
          const id = swap.id;
          setSwap(null);
          openForm({song:null,category:"",onSaved:song => {
            if (song.meetings.includes(meeting.id)) void run(() => saveSetlistOrder(setlist.map(row => row.id === id ? {...row,song_id:song.id} : row)));
          }});
        }} />}
      {picker && (
        <SongPickerDialog
          open
          onOpenChange={setPicker}
          meeting={meeting}
          title="Adicionar ao roteiro"
          addedIds={entries.map((e) => e.song.id)}
          onPick={(song) => {if(allowed.has(song.id)) void run(() => addSetlistItems(meeting.id, [song.id], nextPosition)); else toast("Esta música fica fora do roteiro oficial.");}}
          onCreateNew={() => {
            setPicker(false);
            openForm({
              song: null,
              category: "",
              onSaved: (song) => {
                if (song.meetings.includes(meeting.id) && stageIds.has(song.category)) {
                  void run(() => addSetlistItems(meeting.id, [song.id], nextPosition));
                }
              },
            });
          }}
        />
      )}
    </section>
  );
}

function HistoryTab({ meeting, ask }: { meeting: Meeting; ask: (confirm: Confirm) => void }) {
  const queryClient = useQueryClient();
  const { data: history } = useSuspenseQuery(historyQuery(meeting.id));
  return (
    <section aria-label="Histórico de reprodução" className="rounded-2xl border border-border bg-card p-4">
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Histórico de reprodução</h2>
          <p className="text-sm text-muted-foreground">O que foi tocado nesta reunião.</p>
        </div>
        {history.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() =>
              ask({
                title: "Limpar o histórico?",
                description: "O registro do que foi tocado nesta reunião será apagado.",
                confirmLabel: "Limpar histórico",
                action: () =>
                  void clearHistory(meeting.id)
                    .catch(() => toast.error("Não foi possível limpar o histórico."))
                    .finally(() => queryClient.invalidateQueries({ queryKey: keys.history(meeting.id) })),
              })
            }
          >
            <Trash2 /> Limpar
          </Button>
        )}
      </div>
      {history.length > 0 ? (
        <ul className="mt-4 divide-y divide-border">
          {history.map((h) => (
            <li key={h.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <ListMusic className="size-4 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <p className="whitespace-normal [overflow-wrap:anywhere] font-medium">{h.song_title}</p>
                <p className="whitespace-normal [overflow-wrap:anywhere] text-xs text-muted-foreground">{h.artist || "—"}</p>
              </div>
              <time className="text-xs tabular-nums text-muted-foreground" dateTime={h.played_at}>
                {format(new Date(h.played_at), "dd/MM/yy 'às' HH:mm", { locale: ptBR })}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
          Nada foi tocado nesta reunião ainda.
        </p>
      )}
    </section>
  );
}
