# BluAna • Catálogo privado

[Configurar na Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/sidniavelino17-code/bluanajornadacomdeus/tree/main/worker)

O link prepara uma cópia apenas desta pasta. Use uma conta sua, mantenha o nome bluana-catalogo e escolha um repositório privado para a cópia. Alterações futuras no projeto original não serão copiadas automaticamente.

Preencha os campos privados na Cloudflare. Nunca grave os valores em arquivos do GitHub.

- TELEGRAM_BOT_TOKEN é o token do BotFather.
- TELEGRAM_OWNER_ID é o número do usuário pessoal do Telegram.
- BLUANA_OWNER_ID está em Meu catálogo → Configuração privada.

Se algum campo faltar, abra Settings → Variables and Secrets no Worker e cadastre o valor como Secret. Publique e confira a rota /health. Ela identifica o serviço sem ler mensagens ou testar as credenciais.

O servidor do BluAna só deve enviar a sessão ao domínio confirmado pelo titular no painel da Cloudflare. Configure workerOrigin em src/lib/telegram.functions.ts no repositório do app com a origem HTTPS do Worker, sem barra final. Publique o site e teste a sincronização em até 24 horas. O catálogo guarda títulos e links no aparelho. O áudio permanece separado.
