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
  brincadeira: "Crie uma brincadeira ou dinâmica adequada ao ambiente de uma igreja e entregue o conteúdo neste formato, com títulos claros: 1) Nome da dinâmica; 2) 🎯 OBJETIVO; 3) 👥 PARTICIPANTES · ⏱️ DURAÇÃO; 4) 📦 MATERIAIS NECESSÁRIOS (inclua opção sem custo quando possível); 5) 📋 COMO REALIZAR (passo a passo numerado, claro e pronto para o líder ler); 6) 💡 DICA PARA O LÍDER; 7) 🙌 REFLEXÃO FINAL (somente quando combinar com a categoria, sem forçar uma interpretação religiosa). Mantenha linguagem animada, simples e prática, como um guia de atividade. Priorize cooperação, inclusão e participação voluntária. Não proponha corridas, empurrões, contato físico obrigatório, vendas nos olhos, objetos perigosos, desafios arriscados, constrangimento, exposição pessoal, prendas humilhantes, eliminação de participantes ou atividades que obriguem alguém a falar, tocar outra pessoa ou participar. Ofereça uma forma alternativa de participação. Adapte a atividade à faixa etária, tamanho do grupo, espaço e materiais disponíveis; se faltar informação, escolha uma opção simples e segura e declare suas suposições. Se as orientações adicionais pedirem uma coleção, siga o formato de coleção solicitado em vez de detalhar apenas uma atividade.",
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
          (data.task === "brincadeira" ? "Para dinâmicas, aja como um facilitador experiente: transforme pedidos curtos em atividades completas sem exigir que o usuário preencha todos os campos. Identifique a intenção principal, faça escolhas razoáveis quando faltarem dados e informe brevemente as suposições. Priorize brincadeiras fáceis de explicar em até um minuto, com preparação mínima, regras objetivas, duração realista, materiais comuns ou nenhuma compra, adaptação para grupos pequenos e grandes e alternativa para espaços pequenos. Inclua uma fala pronta para o líder iniciar, instruções passo a passo, como organizar os participantes, como concluir e uma reflexão opcional coerente com o tema. Evite ideias repetitivas e adapte a atividade ao pedido em vez de responder com modelos genéricos. Nunca invente disponibilidade de materiais nem dependa de celular/internet dos participantes. Garanta participação voluntária, acessibilidade, respeito e segurança; não use humilhação, exposição pessoal, contato obrigatório, eliminação, corridas ou desafios arriscados." : ""),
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
