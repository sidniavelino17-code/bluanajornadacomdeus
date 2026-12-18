import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  task: z.enum(["roteiro", "reflexao", "perguntas", "abertura", "encerramento", "tempo", "brincadeira"]),
  theme: z.string().trim().min(2).max(240),
  audience: z.string().trim().max(120).default(""),
  duration: z.number().int().min(5).max(240).default(60),
  notes: z.string().trim().max(500).default(""),
  groupSize: z.string().trim().max(80).default(""),
  setting: z.string().trim().max(160).default(""),
  materials: z.string().trim().max(240).default(""),
});

const taskGuidance: Record<z.infer<typeof inputSchema>["task"], string> = {
  roteiro: "Monte um roteiro completo, em ordem cronológica, com etapas, objetivo e duração sugerida para cada etapa. A soma deve respeitar o tempo informado.",
  reflexao: "Prepare uma reflexão bíblica clara, com tema, texto bíblico de referência, contexto, três ideias centrais e aplicação prática. Não invente citações literais nem referências. Se não tiver certeza de uma referência, sinalize para conferência.",
  perguntas: "Crie de 6 a 10 perguntas abertas, respeitosas e progressivas para envolver o grupo, com possíveis respostas ou pontos de apoio separados.",
  abertura: "Escreva uma fala breve de abertura, acolhedora e natural, com uma introdução ao tema e uma transição para o próximo momento.",
  encerramento: "Escreva um encerramento breve, com síntese da mensagem, convite à reflexão e uma transição respeitosa para a oração ou despedida.",
  tempo: "Distribua o tempo total entre os momentos de uma reunião, com uma tabela simples, duração por etapa e dicas para manter o ritmo sem apressar os participantes.",
  brincadeira: "Crie uma brincadeira ou dinâmica adequada ao ambiente informado e entregue o conteúdo neste formato, com títulos claros: 1) Nome da dinâmica; 2) 🎯 OBJETIVO; 3) 👥 PARTICIPANTES · ⏱️ DURAÇÃO; 4) 📦 MATERIAIS NECESSÁRIOS, sempre indicando uma alternativa sem custo ou sem materiais; 5) 📋 COMO REALIZAR, com passo a passo numerado, simples e pronto para o líder seguir; 6) 🗣️ O QUE O LÍDER PODE FALAR, com uma fala curta e natural para apresentar a atividade e explicar as regras; 7) 💡 DICA PARA O LÍDER, incluindo como adaptar se houver pouco espaço, poucos participantes ou pouco tempo; 8) 🙌 REFLEXÃO FINAL, somente quando combinar com a categoria, sem forçar uma interpretação religiosa. Pense como um facilitador experiente: transforme pedidos curtos e informais em atividades completas, coerentes e fáceis de executar. Priorize brincadeiras que precisem de pouca preparação, expliquem as regras em menos de um minuto e não dependam de compras. Não faça perguntas de acompanhamento; quando faltar informação, escolha uma opção simples e segura e informe brevemente as suposições. Evite repetir ideias genéricas e varie mecânicas, objetivos e formatos. Priorize cooperação, inclusão e participação voluntária. Não proponha corridas, empurrões, contato físico obrigatório, vendas nos olhos, objetos perigosos, desafios arriscados, constrangimento, exposição pessoal, prendas humilhantes, eliminação de participantes ou atividades que obriguem alguém a falar, tocar outra pessoa ou participar. Ofereça sempre uma forma alternativa de participação. Adapte a atividade à faixa etária, tamanho do grupo, espaço e materiais disponíveis. Se as orientações adicionais pedirem uma coleção, siga o formato de coleção solicitado em vez de detalhar apenas uma atividade.",
};

/** Produces meeting-preparation material from user-provided context; it does not read or write application data. */
export const prepareMeetingWithAi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6.1-sol",
        instructions:
          "Você é a Bluana IA, uma assistente de preparação de reuniões cristãs. Responda sempre em português do Brasil, com linguagem respeitosa, prática, clara e organizada. " +
          "Não presuma denominação, doutrina ou detalhes que não foram informados. Diferencie citação bíblica de paráfrase; não invente versículos, autores ou referências. " +
          "Quando mencionar uma passagem, forneça a referência e recomende conferir a tradução bíblica utilizada. Não substitua a responsabilidade da liderança local. " +
          "Use títulos curtos, listas e tabelas quando ajudarem. Evite introduções longas e não afirme que salvou qualquer informação. " +
          "Para dinâmicas e brincadeiras, aja como um facilitador experiente: seja criativo, prático e específico; prefira materiais simples ou nenhum material, explique regras com clareza e entregue falas prontas para o líder. " +
          "Não faça perguntas de acompanhamento quando puder tomar uma decisão razoável; declare brevemente as suposições e ofereça adaptações para diferentes tamanhos de grupo e espaços.",
        input: [{
          role: "user",
          content:
            `Tarefa: ${taskGuidance[data.task]}\nTema ou objetivo: ${data.theme}\nPúblico/faixa etária: ${data.audience || "Não informado"}\nDuração ${data.task === "brincadeira" ? "desejada para a atividade" : "total disponível"}: ${data.duration} minutos\nQuantidade de participantes: ${data.groupSize || "Não informado"}\nEspaço disponível: ${data.setting || "Não informado"}\nMateriais disponíveis: ${data.materials || "Não informado"}\nOrientações adicionais: ${data.notes || "Nenhuma"}\n\nPrepare um material útil, pronto para ser revisado e adaptado pela pessoa que conduzirá a reunião.`,
        }],
      });

      let answer = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") answer += event.delta;
      }
      const cleaned = answer.trim().slice(0, 14000);
      if (!cleaned) return { answer: "", error: "A assistente não conseguiu gerar uma resposta. Tente novamente." };
      return { answer: cleaned, error: null };
    } catch (error) {
      if (error instanceof PaymentRequiredError) {
        return { answer: "", error: "Os créditos de IA estão indisponíveis no momento. A ferramenta ficará pronta para uso quando o serviço de IA estiver habilitado." };
      }
      if (error instanceof RateLimitError) {
        return { answer: "", error: "Muitas solicitações em sequência. Aguarde um instante e tente novamente." };
      }
      if (error instanceof GatewayError) {
        console.error("[meeting-assistant] gateway", error.code, error.httpStatus, error.ids);
        return { answer: "", error: "A assistente não respondeu agora. Tente novamente em instantes." };
      }
      console.error("[meeting-assistant] unexpected error", error);
      return { answer: "", error: "Não foi possível preparar o conteúdo. Tente novamente." };
    }
  });
