import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Entrar", "Entre para acessar a central musical das reuniões."),
  component: AuthPage,
});

type Mode = "entrar" | "criar" | "recuperar";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  const submit = async () => {
    setBusy(true);
    try {
      if (mode === "recuperar") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        });
        if (error) throw error;
        toast.success("Enviamos um link para redefinir sua senha.");
        setMode("entrar");
      } else if (mode === "criar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) void navigate({ to: "/", replace: true });
        else toast.success("Conta criada! Confirme pelo link que enviamos ao seu e-mail.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        void navigate({ to: "/", replace: true });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toast.error(
        /invalid login/i.test(message)
          ? "E-mail ou senha incorretos."
          : /not confirmed/i.test(message)
            ? "Confirme seu e-mail pelo link que enviamos antes de entrar."
            : /already registered/i.test(message)
              ? "Este e-mail já tem uma conta. Tente entrar."
              : /password/i.test(message)
                ? "A senha precisa ter pelo menos 6 caracteres."
                : "Não foi possível concluir. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider: "google" | "lovable") => {
    if(busy)return;
    setBusy(true);
    try {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) {
      toast.error("Não foi possível entrar. Tente novamente.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/", replace: true });
    }catch{toast.error("Não foi possível conectar. Tente novamente.");}finally{setBusy(false);}
  };

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo className="size-32 rounded-3xl shadow-glow" />
          <h1 className="mt-4 text-3xl font-bold">Bluana</h1>
          <p className="mt-1 text-sm text-muted-foreground">Central musical das reuniões</p>
        </div>

        <form
          className="grid gap-4 rounded-2xl border border-border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <h2 className="text-lg font-semibold">
            {mode === "entrar" ? "Entrar" : mode === "criar" ? "Criar conta" : "Recuperar senha"}
          </h2>
          <div className="grid gap-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          {mode !== "recuperar" && (
            <div className="grid gap-1.5">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "criar" ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
            </div>
          )}
          <Button type="submit" className="h-11 text-base" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {mode === "entrar" ? "Entrar" : mode === "criar" ? "Criar conta" : "Enviar link"}
          </Button>

          {mode !== "recuperar" && (
            <>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                disabled={busy} onClick={() => void social("google")}
                className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-google-border bg-google-bg px-3 text-sm font-medium text-google-text"
              >
                <GoogleLogo />
                Continuar com Google
              </button>
              <Button type="button" variant="outline" className="h-11 w-full" disabled={busy} onClick={() => void social("lovable")}>
                <LovableMark className="size-[18px]" />
                Continuar com Lovable
              </Button>
            </>
          )}

          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <button
              type="button"
              className="text-primary underline-offset-4 hover:underline"
              onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")}
            >
              {mode === "entrar" ? "Criar uma conta" : "Já tenho conta"}
            </button>
            {mode === "entrar" && (
              <button type="button" className="text-muted-foreground underline-offset-4 hover:underline" onClick={() => setMode("recuperar")}>
                Esqueci minha senha
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
