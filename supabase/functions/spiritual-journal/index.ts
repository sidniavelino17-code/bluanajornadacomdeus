import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Método não permitido." }, 405);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return respond({ error: "Sessão não encontrada. Entre novamente." }, 401);

    const lovableUrl = Deno.env.get("LOVABLE_SUPABASE_URL");
    const lovableAnonKey = Deno.env.get("LOVABLE_SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!lovableUrl || !lovableAnonKey || !serviceRoleKey) {
      console.error("Missing required server configuration for journal auth.");
      return respond({ error: "O Diário ainda está aguardando a configuração segura do servidor." }, 503);
    }

    const authClient = createClient(lovableUrl, lovableAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return respond({ error: "Sua sessão é inválida ou expirou. Entre novamente." }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const userId = authData.user.id;
    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === "list") {
      const { data, error } = await admin.from("spiritual_journal_entries")
        .select("id,user_id,title,scripture,learning,reflection,created_at,updated_at")
        .eq("user_id", userId).order("created_at", { ascending: false });
      if (error) throw error;
      return respond(data ?? []);
    }

    if (action === "create" || action === "update") {
      const entry = body?.entry ?? {};
      const title = typeof entry.title === "string" ? entry.title.trim() : "";
      const scripture = typeof entry.scripture === "string" ? entry.scripture.trim() : "";
      const learning = typeof entry.learning === "string" ? entry.learning.trim() : "";
      const reflection = typeof entry.reflection === "string" ? entry.reflection.trim() : "";
      if (!title || title.length > 120 || scripture.length > 120 || learning.length > 10000 || reflection.length > 10000) {
        return respond({ error: "Confira os campos do registro. Há limites de tamanho para cada campo." }, 400);
      }
      if (action === "create") {
        const { data, error } = await admin.from("spiritual_journal_entries")
          .insert({ user_id: userId, title, scripture, learning, reflection })
          .select("id,user_id,title,scripture,learning,reflection,created_at,updated_at").single();
        if (error) throw error;
        return respond(data, 201);
      }
      const id = typeof body.id === "string" ? body.id : "";
      if (!id) return respond({ error: "Registro inválido." }, 400);
      const { data, error } = await admin.from("spiritual_journal_entries")
        .update({ title, scripture, learning, reflection, updated_at: new Date().toISOString() })
        .eq("id", id).eq("user_id", userId)
        .select("id,user_id,title,scripture,learning,reflection,created_at,updated_at").maybeSingle();
      if (error) throw error;
      if (!data) return respond({ error: "Registro não encontrado." }, 404);
      return respond(data);
    }

    if (action === "delete") {
      const id = typeof body.id === "string" ? body.id : "";
      if (!id) return respond({ error: "Registro inválido." }, 400);
      const { data, error } = await admin.from("spiritual_journal_entries")
        .delete().eq("id", id).eq("user_id", userId).select("id").maybeSingle();
      if (error) throw error;
      if (!data) return respond({ error: "Registro não encontrado." }, 404);
      return respond({ success: true });
    }

    return respond({ error: "Operação não reconhecida." }, 400);
  } catch (error) {
    console.error("spiritual-journal request failed:", error);
    return respond({ error: "Não foi possível concluir a operação do Diário." }, 500);
  }
});
