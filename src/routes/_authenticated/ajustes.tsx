import {localDate} from "@/lib/bible";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, Loader2, LogOut, Smartphone, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Retro } from "@/components/retro";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createBackup, downloadBlob, restoreBackup } from "@/lib/backup";
import { pageHead } from "@/lib/head";
import { usePlayer } from "@/lib/player";

export const Route = createFileRoute("/_authenticated/ajustes")({
  head: () => pageHead("Ajustes", "Backup, restauração e conta."),
  component: SettingsPage,
});

function SettingsPage() {
  const { userEmail } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const player = usePlayer();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [ready, setReady] = useState<Blob | null>(null);
  const [pending, setPending] = useState<File | null>(null);

  const backup = async () => {
    setReady(null);
    setStatus("Preparando o backup…");
    try {
      setReady(await createBackup(setStatus));
      toast.success("Backup pronto para baixar.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível criar o backup.");
    } finally {
      setStatus(null);
    }
  };

  const restore = async (file: File) => {
    setStatus("Lendo o backup…");
    try {
      const count = await restoreBackup(file, setStatus);
      await queryClient.invalidateQueries();
      toast.success(`Backup restaurado: ${count} ${count === 1 ? "música" : "músicas"}.`);
    } catch (error) {
      await queryClient.invalidateQueries();
      toast.error(error instanceof Error ? error.message : "Não foi possível restaurar o backup.");
    } finally {
      setStatus(null);
    }
  };

  const [leaving,setLeaving]=useState(false);
  const signOut = async () => {
    if(leaving||status)return;
    setLeaving(true);
    player.pause();
    try {
      const {error}=await supabase.auth.signOut();
      if(error)throw error;
      await queryClient.cancelQueries();
      queryClient.clear();
      void navigate({ to: "/auth", replace: true });
    } catch {toast.error("Não foi possível sair. Confira a conexão e tente novamente.");}
    finally {setLeaving(false);}
  };

  const card = "min-w-0 [overflow-wrap:anywhere] rounded-2xl border border-border bg-card p-4 sm:p-5";
  return (
    <div className="mx-auto grid min-w-0 max-w-2xl gap-4">
      <h1 className="text-3xl font-bold md:text-4xl">Ajustes</h1>

      <section className={card} aria-label="Backup">
        <h2 className="text-lg font-semibold">Backup e restauração</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          O backup é um arquivo único com todas as músicas, fundos, refrões, letras, categorias,
          roteiros, mensagens, esboços e progresso bíblico. Guarde-o em um lugar seguro.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button className="min-h-11" onClick={() => void backup()} disabled={status !== null}>
            {status !== null ? <Loader2 className="animate-spin" /> : <Download />} Criar backup
          </Button>
          {ready && (
            <Button
              variant="secondary"
              className="min-h-11"
              onClick={() =>
                downloadBlob(ready, `bluana-backup-${localDate()}.zip`)
              }
            >
              <Download /> Baixar arquivo
            </Button>
          )}
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => fileRef.current?.click()}
            disabled={status !== null}
          >
            <Upload /> Restaurar backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".zip,application/zip"
            className="sr-only"
            aria-label="Arquivo de backup"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setPending(file);
              e.target.value = "";
            }}
          />
        </div>
        {status && (
          <p className="mt-3 text-sm text-muted-foreground" role="status">
            {status}
          </p>
        )}
      </section>

      <section className={card} aria-label="Instalar">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Smartphone className="size-5 shrink-0" aria-hidden="true" /> Instalar no celular ou
          computador
        </h2>
        <ul className="mt-2 grid gap-1.5 text-sm text-muted-foreground">
          <li>
            iPhone e iPad: no Safari, toque em Compartilhar e depois em "Adicionar à Tela de
            Início".
          </li>
          <li>Android: no Chrome, abra o menu e toque em "Instalar aplicativo".</li>
          <li>Computador: no Chrome ou Edge, clique no ícone de instalar na barra de endereço.</li>
        </ul>
      </section>

      <section className={card} aria-label="Jogos">
        <h2 className="text-lg font-semibold">BluAna Retro · GBA</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">
          Biblioteca local com senha a cada entrada. Importe um jogo .gba ou um .zip com um jogo.
          Os jogos e as partidas ficam fora do backup de músicas.
        </p>
        <Retro email={userEmail} onPlay={() => player.pause()} />
      </section>

      <section className={card} aria-label="Conta">
        <h2 className="text-lg font-semibold">Conta</h2>
        <p className="mt-1 whitespace-normal [overflow-wrap:anywhere] text-sm text-muted-foreground">
          {userEmail}
        </p>
        <Button variant="outline" className="mt-4 min-h-11" disabled={leaving||!!status} onClick={() => void signOut()}>
          <LogOut /> Sair
        </Button>
      </section>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title="Restaurar este backup?"
        description="As músicas voltam para a biblioteca e a organização das reuniões é substituída. Capítulos lidos e mensagens são acrescentados sem apagar os atuais; a data de início volta à do backup. Backups antigos não alteram o progresso bíblico nem as mensagens."
        confirmLabel="Restaurar"
        onConfirm={() => {
          const file = pending;
          setPending(null);
          if (file) void restore(file);
        }}
      />
    </div>
  );
}
