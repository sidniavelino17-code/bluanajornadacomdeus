import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => pageHead("Nova senha", "Defina uma nova senha para sua conta."),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <form
        className="grid w-full max-w-sm gap-4 rounded-2xl border border-border bg-card p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const { error } = await supabase.auth.updateUser({ password });
            if(error)throw error;
          } catch {
            toast.error("Não foi possível alterar a senha. Abra novamente o link do e-mail.");
            return;
          } finally {setBusy(false);}
          toast.success("Senha alterada.");
          void navigate({ to: "/", replace: true });
        }}
      >
        <Logo className="size-20 rounded-2xl" />
        <h1 className="text-xl font-semibold">Definir nova senha</h1>
        <div className="grid gap-1.5">
          <Label htmlFor="new-password">Nova senha</Label>
          <Input id="new-password" type="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
        </div>
        <Button type="submit" className="h-11" disabled={busy}>
          Salvar senha
        </Button>
      </form>
    </main>
  );
}
