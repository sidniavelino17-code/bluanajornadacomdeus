import {catalogDraft,type CatalogDraft,type CatalogGroup} from "@/lib/catalog-draft";
import {identify} from "@/lib/song-parts";
import {LibraryFeed,TelegramRow,matchGroups,type Feed} from "@/components/library-feed";
import { AudioInbox } from "@/components/audio-inbox";
import { LyricLibrary } from "@/components/lyric-reader";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { SongFormDialog } from "@/components/song-form-dialog";
import { SongRow } from "@/components/song-row";
import { LibraryActions } from "@/components/library-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pageHead } from "@/lib/head";
import { deleteSong, songsQuery, type Song } from "@/lib/library";
import { ALL_CATEGORIES, LIBRARY_MEETINGS as MEETINGS, categoryLabel } from "@/lib/meetings";
import { usePlayer } from "@/lib/player";

export const Route = createFileRoute("/_authenticated/biblioteca")({
  validateSearch: (s: Record<string, unknown>): { q?: string; reuniao?: string; categoria?: string } => {
    const out: { q?: string; reuniao?: string; categoria?: string } = {};
    const q = s["q"];
    const r = s["reuniao"];
    const c = s["categoria"];
    if (typeof q === "string" && q) out.q = q;
    if (typeof r === "string" && r) out.reuniao = r;
    if (typeof c === "string" && c) out.categoria = c;
    return out;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(songsQuery),
  head: () => pageHead("Biblioteca", "Todas as músicas, fundos, refrões e letras cadastrados."),
  component: LibraryPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function LibraryPage() {
  const {userEmail,studioUserId} = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const player = usePlayer();
  const { data: songs } = useSuspenseQuery(songsQuery);
  const [form, setForm] = useState<{ song: Song | null; draft?: CatalogDraft } | null>(null);
  const [toDelete, setToDelete] = useState<Song | null>(null);

  const term = (search.q ?? "").trim().toLowerCase();
  const list = useMemo(()=>songs.filter(
    (s) =>
      (!term || s.title.toLowerCase().includes(term) || s.artist.toLowerCase().includes(term)) &&
      (!search.reuniao || s.meetings.includes(search.reuniao)) &&
      (!search.categoria || s.category === search.categoria),
  ),[songs,term,search.reuniao,search.categoria]);

  const [feed,publish]=useState<Feed|null>(null);
  const [pending,showPending]=useState(false);
  const [limit,more]=useState(20);
  const {attached,extra}=useMemo(()=>matchGroups(feed?.user===studioUserId?feed.groups:[],list,term,search.reuniao,search.categoria),[feed,studioUserId,list,term,search.reuniao,search.categoria]);
  const waiting=extra.filter(g=>!g.files.length);
  const groups=pending?waiting:extra.filter(g=>g.files.length);
  function register(group:CatalogGroup){
    const existing=songs.find(song=>identify(song.title).id===group.id);
    if(existing){
      toast.info("Título já cadastrado. Confira as reuniões da música existente.");
      setForm({song:existing});
      return;
    }
    setForm({song:null,draft:catalogDraft(group)});
  }
  const setFilter = (patch: { q?: string; reuniao?: string; categoria?: string }) => {
    const merged = { ...search, ...patch };
    const next: { q?: string; reuniao?: string; categoria?: string } = {};
    if (merged.q) next.q = merged.q;
    if (merged.reuniao) next.reuniao = merged.reuniao;
    if (merged.categoria) next.categoria = merged.categoria;
    void navigate({ to: ".", search: next, replace: true });
  };

  return (
    <div className="pb-20">
      <div className="grid grid-cols-1 items-end sm:grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold md:text-4xl">Biblioteca</h1>
          <p className="mt-1 text-muted-foreground">
            {songs.length === 1 ? "1 música cadastrada" : `${songs.length} músicas cadastradas`}
          </p>
        </div>
        <LibraryActions playing={!!player.current} create={()=>setForm({song:null})}/>
      </div>

      <details id="library-import" className="group/import scroll-mt-28">
        <summary className="hidden group-open/import:block cursor-pointer py-3 font-medium text-primary">Fechar importações ×</summary>
      <LibraryFeed.Provider value={publish}><AudioInbox key={studioUserId} user={studioUserId} titles={songs.map(s=>s.title)} initialMeeting={search.reuniao ?? ""} />
      </LibraryFeed.Provider></details>
      <LyricLibrary songs={songs} email={userEmail}/>
      <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_14rem]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar na biblioteca"
            placeholder="Buscar por música ou cantor"
            className="h-11 pl-9"
            value={search.q ?? ""}
            onChange={(e) => setFilter({ q: e.target.value })}
          />
        </div>
        <Select value={search.reuniao ?? "todas"} onValueChange={(v) => setFilter({ reuniao: v === "todas" ? "" : v })}>
          <SelectTrigger className="min-h-11" aria-label="Filtrar por reunião">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as reuniões</SelectItem>
            {MEETINGS.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.day} · {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={search.categoria ?? "todas"} onValueChange={(v) => setFilter({ categoria: v === "todas" ? "" : v })}>
          <SelectTrigger className="min-h-11" aria-label="Filtrar por categoria">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as categorias</SelectItem>
            {ALL_CATEGORIES.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex gap-1 rounded-2xl bg-muted p-1" role="group" aria-label="Exibir na biblioteca">
        {["Músicas","Pendentes · "+waiting.length].map((label,i)=><button key={i} type="button" aria-pressed={pending===(i===1)} onClick={()=>{showPending(i===1);more(20);}} className="min-h-11 flex-1 rounded-xl font-medium aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm">{label}</button>)}
      </div>
      {pending&&!groups.length&&<p className="mt-5 text-center text-muted-foreground">Nenhum link pendente para estes filtros.</p>}
      {groups.length>0&&<section aria-label="Músicas do Telegram" className="mt-5 grid gap-2">
        <h2 className="font-semibold">{pending?"Links sem áudio":"Áudios locais"} · {groups.length}</h2>
        {groups.slice(0,limit).map(group=><TelegramRow key={group.id} group={group} register={()=>register(group)}/>)}
        {groups.length>limit&&<Button variant="outline" onClick={()=>more(limit+20)}>Mostrar mais do Telegram</Button>}
      </section>}
      {pending?null:list.length > 0 ? (
        <ul className="mt-5 grid gap-1 rounded-2xl border border-border bg-card p-2">
          {list.map((song) => (
            <div key={song.id} className="min-w-0 [content-visibility:auto] [contain-intrinsic-size:auto_88px]">
              <SongRow
                song={song}
                number={null}
                active={player.current?.id === song.id}
                onPlay={() => player.playQueue([song], 0, null)}
                onUp={null}
                onDown={null}
                onEdit={() => setForm({ song })}
                removeLabel="Excluir música"
                onRemove={() => setToDelete(song)}
              />
              <p className="-mt-1 whitespace-normal [overflow-wrap:anywhere] pb-1 pl-16 pr-2 text-xs text-muted-foreground">
                {[
                  song.meetings.map((id) => MEETINGS.find(m=>m.id===id)?.name).filter(Boolean).join(", "),
                  categoryLabel(song.category),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {attached.has(song.id)&&<TelegramRow attached group={attached.get(song.id)!}/>}
            </div>
          ))}
        </ul>
      ) : groups.length ? null : (
        <div className="mt-5 rounded-2xl border border-dashed border-border px-4 py-14 text-center">
          <p className="font-semibold">
            {songs.length === 0 ? "Sua biblioteca está vazia" : "Nenhuma música encontrada"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {songs.length === 0
              ? "Cadastre a primeira música com o arquivo de voz e o fundo instrumental."
              : "Tente outra busca ou mude os filtros."}
          </p>
        </div>
      )}

      <SongFormDialog
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
        song={form?.song ?? null}
        draft={form?.draft}
        defaults={search.reuniao ? { meetings: [search.reuniao], category: "" } : null}
        onSaved={null}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Excluir "${toDelete?.title ?? ""}"?`}
        description="A música, o fundo, o refrão e a letra serão apagados de todas as reuniões. Isso não pode ser desfeito."
        confirmLabel="Excluir música"
        onConfirm={() => {
          const song = toDelete;
          setToDelete(null);
          if (!song) return;
          void deleteSong(song)
            .then(() => toast.success("Música excluída."))
            .catch(() => toast.error("Não foi possível excluir a música."))
            .finally(() => queryClient.invalidateQueries());
        }}
      />
    </div>
  );
}
