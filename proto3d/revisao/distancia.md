# Espaço e pressão na batalha detalhada

Em [Enguerrand de Monstrelet, Crônicas, volume IV, capítulo XXXI, tradução de Thomas Johnes](https://www.gutenberg.org/cache/epub/52889/pg52889.txt), o relato de Azincourt descreve pausas dos ingleses para recuperar o fôlego, franceses recuando alguns passos e uma aproximação que restringiu o movimento de muitos. A crônica descreve episódios coletivos. Não estabelece uma distância individual típica nem quantifica o papel da experiência.

[Helbing, Johansson e Al-Abideen, Dynamics of crowd disasters, 2007](https://arxiv.org/abs/physics/0701203) analisaram gravações de uma multidão em Mina em 2006. Observaram interrupções do fluxo e deslocamentos involuntários associados à pressão. A comparação com a batalha medieval se limita à movimentação em alta densidade.

No jogo, primeiro se ajusta a velocidade que a pessoa deseja. Depois se aplicam os contatos entre corpos. A distância preferida, a margem de frenagem, o tempo de reação e a preferência lateral são hipóteses de animação. O personagem pode hesitar diante de corpos caídos e ainda assim ser deslocado por terceiros.

Para reproduzir o teste, execute `node ferramentas/distancia.cjs` dentro de `proto3d`. São três simulações de dez segundos, com vinte personagens cada. A contagem de proximidade representa amostras de personagem por passo de simulação. Não é uma contagem de pessoas diferentes. O teste considera alvos em pé a até 2,5 m e exclui personagens caídos ou fugindo.

## Distância ao vizinho mais próximo

Na batalha detalhada, a opção de distância fica ligada por padrão. Para comparar com o comportamento anterior, desmarque a opção no painel ou use `?distancia=0`.

Execute `node ferramentas/espaco-coletivo.cjs 1415 60` para simular 100 personagens por um minuto. O primeiro argumento é a semente, o segundo é a duração em segundos. O teste procura o adversário em pé mais próximo, mesmo quando não é o alvo atual. Conta amostras até 2,5 m e registra quantas ficaram abaixo de 1 m ou 1,4 m. Os valores são indicadores de proximidade entre os centros dos personagens, não limites rígidos nem distâncias históricas.
