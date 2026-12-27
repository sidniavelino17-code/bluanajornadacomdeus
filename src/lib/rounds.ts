export const levels=["Fácil","Médio","Difícil","Extremo"];
export const families=["Mímica","História","Desenho","Conversa","Equipe","Improviso","Memória","Cálculo"];
export const size=225;
export type Card={id:string; title:string; question:string; answer?:string; group:string};
const subjects=[
  "abrir um guarda-chuva|preparar um sanduíche|montar uma barraca|tirar uma foto|embrulhar um presente|procurar uma chave|regar uma planta|passear com um cachorro|trocar uma lâmpada imaginária|dobrar uma camisa|pintar uma parede|conduzir uma orquestra|arrumar a mochila|construir um castelo de areia|pescar",
  "um mapa sem nomes|uma carta atrasada|uma semente dourada|uma mochila falante|um relógio parado|um bilhete no chão|uma árvore azul|uma equipe perdida|um convite secreto|um caderno vazio|um barquinho de papel|uma melodia esquecida|um telefone antigo|uma lanterna piscando|um caminho novo",
  "um barco|uma bicicleta|uma ponte|uma casa|um foguete|uma árvore|um guarda-sol|uma escola|uma mala|uma montanha|um relógio|um castelo|uma praça|uma barraca|uma janela",
  "paciência|gratidão|respeito|coragem|escuta|amizade|confiança|cooperação|criatividade|generosidade|esperança|honestidade|humildade|perseverança|acolhimento",
  "acolher uma visita|organizar livros|montar um mural|preparar um convite|dividir tarefas|ensinar uma brincadeira|organizar uma roda|apresentar uma peça|ensaiar uma fala|montar um calendário|criar um clube de leitura|planejar uma ação solidária|comemorar uma conquista|integrar duas turmas|organizar um encontro",
  "um lápis|uma garrafa|uma caixa|um chapéu|um envelope|um banco|uma colher|um livro|uma bola|um copo|uma almofada|uma meia|uma lanterna|uma sacola|uma toalha",
  "sol|lua|mar|flor|céu|pão|trem|gato|voz|sal|luz|cor|paz|mel|rio"
].map(row=>row.split("|"));
const scenes=[
  "em câmera lenta|com muito vento|como robô|com sono|em gravidade zero|na chuva|com luvas enormes|como detetive|num barco balançando|sem fazer barulho para acordar o bebê|com pressa|como se tudo fosse gigante|dentro de uma caixa apertada|em clima de festa|como se estivesse no gelo",
  "na escola|no museu|na praia|na feira|num acampamento|num jogo|na biblioteca|na igreja|numa ilha|na fazenda|na praça|no ônibus|num aniversário|na montanha|na estação espacial",
  "sob a chuva|ao luar|com uma bandeira|perto do rio|com um gato ao lado|na neve|num planeta distante|entre nuvens|num deserto|com uma sombra enorme|junto a um tesouro|ao nascer do sol|próximo a uma cachoeira|no meio da floresta|com um pássaro escondido",
  "numa competição|diante de um erro|na família|ao dar uma notícia|num trabalho em dupla|no primeiro dia de aula|ao receber uma crítica|numa conversa online|num projeto demorado|na igreja|ao liderar uma equipe|quando muda o plano|na hora de pedir ajuda|diante de uma discordância|quando alguém chega atrasado",
  "com cinco voluntários|sem gastar dinheiro|com pouco tempo de preparo|num espaço pequeno|com pessoas que ainda não se conhecem|sem usar celular|com materiais reciclados|num dia de chuva|com participantes de várias idades|sem microfone|com metade da equipe ausente|com duas equipes de apoio|sem usar papel|com alguém participando a distância|com pessoas que preferem observar",
  "no fundo do mar|numa nave espacial|num reino de gigantes|numa expedição polar|num desenho animado|no palco de um teatro|num laboratório imaginário|numa corrida de tartarugas|em uma ilha deserta|na cidade dos brinquedos|num festival de pipas|numa viagem no tempo|num jardim mágico|numa fábrica de sonhos|num castelo de areia"
].map(row=>row.split("|"));
const rules=[
 ["O grupo adivinha a ação.","Mostre também a circunstância.","Mude de ator na metade sem combinar gestos.","A dupla representa em espelho, sem ensaio."],
 ["Conte em três frases.","Inclua um pedido de ajuda e uma surpresa.","Conte de trás para frente.","Alternem uma palavra por vez e terminem com uma pergunta."],
 ["Use formas simples.","Sem tirar o lápis do papel.","Use apenas dez traços.","Uma pessoa descreve sem dizer o objeto e outra desenha."],
 ["Dê um exemplo.","Mostre duas atitudes diferentes.","Explique dois pontos de vista em conflito.","Debatam as alternativas e proponham um acordo concreto."],
 ["Proponham uma ideia.","Distribuam três papéis.","Criem um plano e uma alternativa.","Apresentem duas soluções, comparem custos e negociem um acordo em um minuto."],
 ["Invente outra utilidade.","Demonstre sem dizer o nome.","Venda a ideia sem pronunciar o nome nem a função original.","Dois inventores alternam falas e respondem a três objeções."],
];
export function variation(f:number,l:number,n:number):Card{
  const a=Math.floor(n/15), b=n%15;
  const id=`v:${f}:${l}:${n}`;
  const base={id,title:families[f]+" · "+levels[l],group:"Variações"};
  if(f===7){
    const x=16+a,y=2+b;
    const pairs:[string,number][]=[[`${x} + ${y}`,x+y],[`${x+20} − ${y}`,x+20-y],[`${x} × ${y}`,x*y],[`(${x} × ${y}) + ${x-3}`,x*y+x-3]];
    return {...base,question:"Quanto é "+pairs[l][0]+"?",answer:String(pairs[l][1])};
  }
  if(f===6){
    const words=subjects[f];
    const seq=[words[a],words[b],...Array.from({length:l+2},(_,i)=>words[(a*3+b*7+i*4+1)%15])];
    return {...base,question:"Leia em voz alta e peça a sequência de memória. "+seq.join(" · "),answer:seq.join(" · ")};
  }
  const x=subjects[f][a],y=scenes[f][b];
  const task=[`Represente sem falar a ação de ${x} ${y}.`,`Crie uma história com ${x} ${y}.`,`Desenhe ${x} ${y}.`,`Como praticar ${x} ${y}?`,`Como vocês podem ${x} ${y}?`,`Imagine ${x} ${y}.`][f];
  return {...base,question:task+" "+rules[f][l]};
}
export function draw<T extends {id:string}>(pool:T[],used:string[]){
  const seen=new Set(used);
  const choices=pool.filter(c=>!seen.has(c.id));
  return choices[Math.floor(Math.random()*choices.length)] as T|undefined;
}
export function escapeText(s:string){
  return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
}
