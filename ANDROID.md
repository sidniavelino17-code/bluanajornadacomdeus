# BluAna Android

A versão de teste do pacote br.app.bluana.teste corresponde ao [APK da execução 52559784473](https://github.com/sidniavelino17-code/bluanajornadacomdeus/actions/runs/52559784473/artifacts/18160936738). Os artefatos do GitHub expiram em 14 dias. Extraia o ZIP e abra BluAna-debug.apk. Não remova a instalação web nem limpe os dados do Chrome.

A aplicação abre o site publicado. Depois de publicar o site com public/.well-known/assetlinks.json, confira se o endereço https://bluanajornadacomdeus.lovable.app/.well-known/assetlinks.json entrega o JSON sem redirecionamento. Até a validação, o navegador pode mostrar sua barra e o recebimento de arquivos pode falhar. Abra uma vez com conexão e entre na conta. Teste primeiro com um áudio pessoal e depois com dois selecionados no gerenciador de arquivos. Confira títulos e destino antes de importar.

Cada compilação de teste usa uma chave temporária distinta. Para testar outra compilação, atualize a associação com o arquivo gerado e remova apenas o pacote de teste anterior se houver conflito de assinatura. Faça backup dos dados locais antes. O arquivo assetlinks.json não contém chaves privadas.

## Versão definitiva

Use uma chave própria permanente com alias bluana, senha igual para chave e armazenamento e backup seguro. Cadastre BLUANA_KEYSTORE_BASE64 e BLUANA_STORE_PASSWORD nos segredos de Actions. Não use a chave do Telegram. Execute BluAna Android na main com assinatura definitiva marcada. O pacote br.app.bluana é separado do teste. Substitua a associação de teste pela de produção fornecida junto ao APK e publique o site. Preserve essa chave nas atualizações.
