import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { categoriesFor, getMeeting } from "./meetings";
import { THEME_MAX, cleanSuggestions, type Suggestion } from "./setlist-ai";

interface Result {
  suggestions: Suggestion[];
  error: string | null;
}

const MAX_SONGS = 150;

/** Suggests a running order for one meeting from its theme and purpose, using only that meeting's songs. */
export const suggestSetlist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ meetingId: z.string().min(1).max(60), theme: z.string().trim().min(2).max(THEME_MAX), purpose: z.string().trim().max(240).default("") }).parse(d),
  )
  .handler(async ({ data, context }): Promise<Result> => {
    const meeting = getMeeting(data.meetingId);
    if (!meeting) return { suggestions: [], error: "Reunião não encontrada." };

    const { data: rows, error } = await context.supabase
      .from("songs")
      .select("id,title,artist,category,notes,lyrics")
      .contains("meetings", [meeting.id])
      .order("title")
      .limit(MAX_SONGS);
    if (error) {
      console.error("[setlist-ai] songs", error.message);
      return { suggestions: [], error: "Não foi possível ler as músicas desta reunião." };
    }
    const songs = rows ?? [];
    if (songs.length === 0) {
      return { suggestions: [], error: "Esta reunião ainda não tem músicas vinculadas. Cadastre algumas na biblioteca primeiro." };
    }

    const categories = categoriesFor(meeting);
    const categoryIds = categories.map((c) => c.id);
    const catalog = songs
      .map((s, i) => {
        const parts = [
          `${i + 1}. "${s.title}"`,
          s.artist && `intérprete: ${s.artist}`,
          s.category && `momento habitual: ${s.category}`,
          s.notes && `observações: ${s.notes.slice(0, 160)}`,
          s.lyrics && `trecho da letra: ${s.lyrics.replace(/\s+/g, " ").slice(0, 320)}`,
        ];
        return parts.filter(Boolean).join(" | ");
      })
      .join("\n");

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6.1-sol",
        instructions:
          "Você ajuda a equipe de música de uma igreja a montar o roteiro musical de uma reunião. " +
          "Escolha músicas SOMENTE da lista numerada recebida, pelo número. Nunca invente músicas. " +
          "Distribua as escolhas pelos momentos da reunião, na ordem dada, combinando letra e clima com o tema e o objetivo informados. " +
          "Considere o sentido bíblico do tema ou versículo sem inventar citações, e explique a conexão com a mensagem de forma simples. " +
          "Use de uma a três músicas por momento quando houver opções adequadas; deixe um momento vazio se nada servir. " +
          "Não repita músicas. Em 'reason', explique em uma frase curta, em português do Brasil, por que a música combina.",
        input: [
          {
            role: "user",
            content:
              `Reunião: ${meeting.name} (${meeting.day}).\n` +
              `Tema ou versículo do dia: ${data.theme}\n` +
              `Objetivo ou mensagem principal: ${data.purpose || "Não informado"}\n\n` +
              `Momentos (use o id em category_id):\n${categories.map((c) => `- ${c.id}: ${c.label}`).join("\n")}\n\n` +
              `Músicas disponíveis nesta reunião:\n${catalog}`,
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "roteiro",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["items"],
              properties: {
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["category_id", "song", "reason"],
                    properties: {
                      category_id: { type: "string", enum: categoryIds },
                      song: { type: "integer" },
                      reason: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      });

      let text = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
      }

      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        console.error("[setlist-ai] invalid JSON from model");
      }
      const suggestions = cleanSuggestions(
        parsed,
        songs.map((s) => s.id),
        categoryIds,
      );
      if (suggestions.length === 0) {
        return { suggestions: [], error: "A IA não encontrou músicas que combinem com esse tema. Tente descrever de outro jeito." };
      }
      return { suggestions, error: null };
    } catch (err) {
      if (err instanceof PaymentRequiredError) {
        return { suggestions: [], error: "Os créditos de IA acabaram. Adicione créditos para usar o montador." };
      }
      if (err instanceof RateLimitError) {
        return { suggestions: [], error: "Muitos pedidos em sequência. Aguarde um instante e tente de novo." };
      }
      if (err instanceof GatewayError) {
        console.error("[setlist-ai] gateway", err.code, err.httpStatus, err.ids);
        return { suggestions: [], error: "A IA não respondeu agora. Tente novamente em instantes." };
      }
      throw err;
    }
  });
