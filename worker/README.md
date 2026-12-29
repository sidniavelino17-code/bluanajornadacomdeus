# Catálogo do BluAna

O Worker aceita só a sessão do titular do BluAna e filtra mensagens privadas do Telegram pelo ID do remetente. Ele sincroniza títulos e links de Canções IURD, sem transferir o áudio. A autenticação continua no projeto atual.

1. Na Cloudflare, abra Workers & Pages e conecte apenas este repositório. Selecione main, nome bluana-catalogo, diretório raiz do repositório, sem comando de build e comando de implantação `npx wrangler@4 deploy --config worker/wrangler.jsonc`. Desative builds de branches de prévia.
2. No Worker, em Settings → Variables and Secrets, adicione como Secret TELEGRAM_BOT_TOKEN, TELEGRAM_OWNER_ID e BLUANA_OWNER_ID. Use os mesmos valores pessoais configurados antes. Não envie valores ao chat ou ao GitHub.
3. Publique o Worker. Confira /health na URL pública. Essa rota não testa credenciais e não consome mensagens.
4. Só depois de confirmar a origem no painel do proprietário, fixe a URL HTTPS sem barra final em workerOrigin, em src/lib/telegram.functions.ts. O servidor encaminhará o token de sessão do BluAna ao Worker para validação. Nunca use um domínio fornecido por terceiros. Até lá, a função anterior segue selecionada.
5. Atualize o site, encaminhe uma publicação com origem visível e sincronize no catálogo dentro de 24 horas. Use um único aparelho. Mantenha apenas um consumidor do bot ativo.
