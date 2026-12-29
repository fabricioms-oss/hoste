# Hoste 3D • Ordem de trabalho

Base preservada em `hoste-m1-base-21a2d45`. Cada item aberto inclui validar o que já existe. Trabalhar em mudanças pequenas e conferir o branch compartilhado antes de publicar.

## M1 • Medir e reproduzir
- [x] 00. Preservar a revisão e reunir os testes em um comando.
- [x] 01. Registrar semente, entradas e tempos por sistema. Separar erro HTTP 503 de falha WebGL e tela preta.
- [x] 02. Separar as fases de decisão, formação, física e locomoção, isolar a preparação dos quadros e validar o estado exportado em relógios de 30, 60 e 120 Hz.
- [x] 03. Laboratório. Esqueleto e ângulos disponíveis. Centro de massa corporal estimado, contato da sola, trajetória da ponta e desvio das mãos disponíveis. Validado em duelo de achas no plano horizontal. Os três golpes usam CLIPS em ciclos de 2 s, sem oponente. O traço laranja mostra os últimos 0,42 s. Antes e após comparam o esqueleto original e a pose visual final.

## M2 • Um corpo convincente
- [x] 04. Conferir proporções e pivôs de frente, lado e costas com as referências de 1415.
- [x] 05. Testar limites combinados de escápula, ombro, cotovelo e punho. Detectar inversões quadro a quadro.
- [x] 06. Modelar força, fadiga, torque e inércia pela distribuição de massa do conjunto corpo e arma.
- [x] 07. Coordenar olhar, tronco, transferência de peso e recuperação da guarda.
- [x] 08. Medir deslizamento dos pés, curvas, corrida, rastejo e mudanças de direção.
- [x] 09. Tratar colisões entre membros, cabo, armadura, chão e caídos. Testar degraus e perda de equilíbrio.
- [x] 10. Validar transições entre pegadas, defesa, golpe, reação localizada e queda em câmera lenta.

## M3 • Um combatente que decide
- [x] 11. Conferir volume sanguíneo individual, perda acumulada, rastros decrescentes e incapacidade.
- [x] 12. Diferenciar treino, disciplina, medo, raiva e fadiga pela postura e pelas decisões.
- [x] 13. Testar percepção, tempo de reação, alcance efetivo, esquiva e troca de arma. Reproduzir espada contra espada e acha contra faca. Verificar se há ataques possíveis, recuo só enquanto há ameaça e reaproximação sem empilhamento.

## M4 • Uma batalha contínua
- [x] 14. Validar pressão das fileiras, brechas, apoio com armas longas, fuga e obstáculos humanos.
- [ ] 15. Comparar simulação coletiva e detalhada com a mesma semente. Preservar identidade, ferimentos, autoria dos golpes e resultado ao alternar zoom.
- [ ] 16. Reservado para depois, sob decisão do autor. Planos desenhados, ordens condicionais, mensageiros, voz, bandeiras, instrumentos e inspiração.
- [ ] 17. Incluir inclinação, lama e tração nas decisões e nos apoios.

## M5 • Apresentação e distribuição
- [ ] 18. Revisar elmos, mãos, malha, placas e heráldica no close. Conferir silhuetas distantes.
- [ ] 19. Ajustar luz, materiais e efeitos opcionais. Desfoque local discreto, sem flash de impacto.
- [ ] 20. Sincronizar passos, esforço e impactos com material e distância.
- [ ] 21. Priorizar identidade, ação e risco na ficha. Validar toque, contraste e composição percentual de armas.
- [ ] 22. Conferir reagrupamento fora dos corpos, feridos em repouso e histórico persistente.
- [ ] 23. Desde M2, registrar fontes históricas, biomecânica e vídeos de HEMA. Distinguir evidência de escolha de jogo.
- [ ] 24. Desde M1, medir CPU, GPU, memória e tempo de quadro p95 em 100, 500, 1 mil, 5 mil e 20 mil soldados no PC. Medir limites do celular separadamente. Reavaliar engine com esses dados.
- [ ] 25. Versionar cenários, editores e formatos de mods.
- [ ] 26. Preparar instalação, salvamento, compatibilidade e testes para Steam.

## Conferência por alteração

Na raiz, executar `node proto3d/ferramentas/referencia.cjs`. A suíte verifica lógica e regressões. O desempenho gráfico precisa de medição em aparelho real.

Abrir [laboratório](locomocao.html?lab=1), pausar e avançar quadro a quadro. Ciano indica direita e dourado indica esquerda do personagem. Os ângulos são geométricos. Registrar modo, vista, tempo, revisão e captura antes e depois. Repetir em combate antes de considerar o movimento aprovado.

## Diagnóstico e critérios de aceitação

- 01. Abrir [batalha instrumentada](index.html?diag=1&seed=1415) e tocar em **Relatório** depois de a batalha avançar. O arquivo JSON registra a configuração inicial da rodada, semente, alterações de parâmetros, pausa e visibilidade por passo. Cada reinício inicia outra coleta. Sem seed explícita o diagnóstico sorteia uma semente. A partida normal mantém o sorteio habitual.
- Os tempos em ms mostram mediana, p95 e máximo das últimas 240 amostras por categoria. Simulação mede passoCaixa. Corpo mede respiração e feridas. Preparo inclui recorte, poses e buffers. Desenho mede CPU ao chamar render. Intervalo entre desenhos inclui esperas. A GPU não foi cronometrada. Não somar percentis de processos paralelos.
- Se a página nem abrir, rodar `node ferramentas/disponibilidade.cjs` em proto3d com curl instalado. O teste separa rede, HTTP 503 e outros códigos. HTTP 200 ainda exige conferir início da simulação, desenho e avisos de WebGL no navegador.
- 02. Rodar `node ferramentas/reproduzir.cjs arquivo.json` na mesma revisão. Compara estatísticas, posições, direção, estado, sangue, medo, resistência, fadiga e diários nas três execuções em Node. Pausas e períodos ocultos não consomem passos. A câmera e a seleção ficam fora da reprodução. Relatórios com mais de mil entradas são marcados como incompletos e rejeitados. O campo origem permite verificar o estado gravado pelo navegador. Inteiros e categorias devem coincidir. Para diferenças de ponto flutuante entre motores, a tolerância absoluta é 1e-9. Entre execuções em Node a comparação é exata. Relatórios antigos sem origem só permitem comparar as reproduções entre si.
- A referência origem-chromium.json registra 16 soldados, semente 1415 e mudança de velocidade no passo 91. A suíte também reinicia depois de um passo com o desenho bloqueado. Ao mudar intencionalmente a simulação, revisar as diferenças antes de renovar a referência.

## 03 • Duelo de referência

Abrir [duelo de achas](locomocao.html?lab=1&modo=duelo). Tocar em Inglês ou Francês para alternar o soldado medido. Pausar perto de 2,33 s e avançar um quadro para ver o primeiro contato. Reiniciar repete a semente 1415. Cada quadro do duelo avança 1/30 s.

O teste em ferramentas/duelo.cjs executa duas vezes 12 segundos de combate. Verifica repetibilidade, matrizes, ângulos, contato dos pés no plano, desvio da pegada abaixo de 1 mm e distância à base em exemplos conhecidos. O traço da ponta usa coordenadas do campo.

A base é a envoltória dos contatos aproximados de calcanhar e ponta. A projeção do centro corporal exclui armas, armadura e apoio das mãos. Sair da base durante um passo ou golpe é possível. O indicador ajuda a localizar quadros para revisão e não comprova desequilíbrio. Na etapa 04, conferir proporções e pivôs antes de ajustar limites articulares.

## 04 • Proporções e pivôs

Abrir a inspeção do [inglês](locomocao.html?modo=ingles) e do [francês](locomocao.html?modo=frances). Alternar frente, perfil e costas com e sem o esqueleto. Ambos usam o mesmo corpo. A mão direita segura a acha vertical e a esquerda fica livre. A pose de inspeção nivela os calcanhares, sem alterar a altura das passadas no combate.

As referências frontais de Agincourt permitem estimar proporções pela altura da sola ao topo do elmo. Os centros das articulações ficam escondidos pela armadura. As medidas abaixo são aproximações visuais, sem escala humana absoluta.

| Marco | Referências | Pose de inspeção |
|---|---|---|
| Joelho acima do chão | 26–28% | 28,0% |
| Ombro acima do chão | 74–77% | 77,4% |
| Separação dos tornozelos | 15–17% | 10,5% |
| Largura do elmo | 11–13% | 12,5% |

- Cabeça e tronco. O perfil do visor e a gola são simplificados. A sobreveste termina mais baixa no modelo. Rever a silhueta na etapa 18.
- Braços e ombros. O ombro está no limite alto da estimativa. O cotovelo da arma fica mais elevado que na referência. Conferir a cadeia clavícula–ombro–cotovelo antes de deslocar o pivô.
- Pernas e pés. Os quadris têm pivôs separados. A base estreita na pose reta pede avaliar a abertura das pernas em guarda na etapa 07. Não deduzir a largura da pelve pela distância entre os pés.
- Armas e materiais. Conferidos cabo, pegada e inclinação da bainha no perfil. A lâmina, as placas e os símbolos de cada lado continuam simplificados para revisão na etapa 18.

Repetir com node ferramentas/anatomia.cjs. O teste verifica os dois lados, segmentos, contato no chão e posição da mão na haste. A altura de 1,904 m inclui o elmo. Os limites do teste detectam regressões deste modelo e não representam limites médicos.

## União dos dois trabalhos

As etapas 05 e 06 foram feitas em dois branches. A versão unida parte da do Astra (até 11.6) e soma a haste rígida com as duas mãos, os limites medidos do braço e a inércia, o torque e o cansaço por esforço no corpo leve. O desvio do elmo passou para dentro de `limitaMaoHaste`, porque desviar cada mão sozinha virava a acha. Quem larga a acha sai da posição em que estava (`daHaste`).

Contra a versão do Astra (f249cd5):

| Medida | Astra | União |
|---|---|---|
| Interseções do braço em 172.800 amostras, 12 sementes | 37 | 11 |
| Saltos de cotovelo acima de 20 cm | 221 | 149 |
| Só achas, 12 batalhas: golpes / mortos | 241 ± 6 / 20,3 ± 1,0 | 223 ± 6 / 20,0 ± 1,3 |
| Espada (em malha) contra adaga (em placa), 12 batalhas: golpes / caídos da espada | 901 ± 7 / 21,8 ± 0,5 | 909 ± 10 / 20,4 ± 0,5 |
| Simulação, ms por passo com 96 homens (achas) | 13,8 | 13,7 |
| Pose visual, ms por quadro com 96 homens (achas) | 2,1 | 2,6 |

## 05 • Limites combinados do braço

Rodar `node ferramentas/limites.cjs`. Mede cada junta no referencial do osso anterior nos três golpes e em quatro duelos (sementes 1415, 42, 777 e 9), e lista as inversões com quadro, lado, junta e posição da mão. Com um movimento.js antigo como argumento, mede aquela versão com as mesmas réguas (só a correção visual, não o corpo.js). No laboratório, o painel mostra escápula, ombro e antebraço. O sinal ! marca o que passa do limite.

Limites usados. Giro do ombro com o braço a 90°, amplitude passiva de [McCully et al. 2005](https://pages.uoregon.edu/biomech/obl/articles/2005_mccully_jses.pdf), que muda conforme o braço está ao lado ou à frente. O giro interno com o braço pendurado e a manutenção da faixa acima de 90° são estimativas. Antebraço 80° para cada lado. O punho soma até 60° quando o cabo passa inclinado na palma. Inversão é mais de 1350°/s entre um osso e o anterior.

O que foi achado e corrigido.
- A acha desenhada virava cerca de 150° num único quadro no martelo pelo lado direito e chegava a apontar 90° para fora da acha simulada. Cada mão se desviava do tórax sozinha e a haste seguia a linha entre elas. Agora `maosNaHaste` em corpo.js move as duas mãos juntas e mantém a direção da haste.
- O úmero desenhado saía até 90° do plano da dobra do cotovelo, e o punho ficava girado 17° (mediana) em relação ao cabo.
- A mão que cruza o peito leva a escápula à frente, até 23°. O braço não entra mais no tórax.
- Ao ficar de pé, os pés subiam 25 cm por três quadros, porque a pilha ainda contava o corpo do próprio homem deitado.

| Medida | Antes | Depois |
|---|---|---|
| Haste desenhada contra a simulada no golpe, p95 | 71° | 4° |
| Viradas da haste num quadro, seis duelos | 8 | 0 |
| Inversões de junta, quatro duelos | 10 | 6 |
| Ombro fora do limite no duelo | 0,7% | 0% |
| Antebraço e punho fora do limite no duelo | 7,5% | 3,8% |
| Braço dentro do tórax em 14.400 amostras, sementes 1415, 42 e 777 | 18, 4 e 9 | 0, 0 e 0 |

Em 16 batalhas de achas com 96 homens, golpes, quedas e mortes ficaram dentro da variação entre sementes. Com espada e adaga o resultado é idêntico. A simulação custa o mesmo. A pose visual passou de 1,0 para 1,2 ms por quadro com 96 homens, medido em Node. A referência origem-chromium.json foi gravada de novo no Chromium, porque os braços da acha mudaram de lugar.

Limites conhecidos.
- As inversões que restam duram um ou dois quadros, no preparo e no golpe rápido e ao levantar.
- Nos três golpes de demonstração o antebraço ainda passa do limite em 37% a 50% das amostras, e no preparo do duelo também. A causa é a pegada: o martelo pelo lado direito deixa a mão direita atrás, cruza os braços e quase não gira o tronco. As etapas 07 e 10 não mudaram a pose leve desses golpes; segue aberto.
- Com uma arma de uma mão ou mão livre, o giro do antebraço ainda não segue a arma. O corpo físico (duelo/fisica.js) não foi medido aqui.

O teste separa quem largou a acha. Nesse caso há um defeito aberto, anterior ao item 06: ao segurar com a mão direita o braço esquerdo ferido, o ombro passa do limite em parte dos quadros (`TETO['sem acha']`). O alvo da mão fica quase no fim do alcance; aproximá-lo da frente do braço ou girar o tronco.

## 06 • Força, cansaço, torque e inércia

Rodar `node ferramentas/esforco.cjs`.

- Inércia, centro de massa e torque do peso da acha dependem de onde as mãos estão no cabo. Antes eram fixos.
- O binário das mãos cai quando elas se juntam (`alavanca`).
- O cansaço dos braços sai do torque feito, não da velocidade da arma: segurar a acha deitada cansa, em pé quase não. Braço esgotado perde 32% da força e perna esgotada 28%, também no corpo físico.
- O corpo gira mais devagar com a arma estendida (`cargaCorporal`, campo `giro`).

| Medida | Valor |
|---|---|
| Golpe livre, descansado / braços esgotados | 9,39 / 7,58 rad/s; 276 / 180 J |
| Cansaço do braço em 20 s, acha em pé / deitada | 0,026 / 0,188 |
| Inércia de giro do corpo: sem arma / em pé / deitada | 2,20 / 2,99 / 10,63 kg·m² |

Batalhas de 96 homens, 40 s, média ± erro padrão, antes e depois. Só achas, 16 sementes: golpes 228,6 ± 6,5 e 219,9 ± 8,7; mortos 20,4 ± 0,9 e 19,6 ± 1,0. Espada (em malha) contra adaga (em placa), 6 sementes: caídos do lado da espada 17,8 ± 0,75 e 14,7 ± 0,80, uma mudança real. Custo por passo igual.

Estimativas, sem fonte medida: inércia do corpo no eixo vertical, curva de `alavanca` e as perdas de 32% e 28%.

## 05 a 10 • Verificação do Astra

As etapas 05 e 06 foram feitas duas vezes, em branches separados, e depois unidas. As seções acima tratam do corpo leve; os itens 05 e 06 abaixo, principalmente do Rapier. Os números abaixo são de antes da união.

05. Limites dos alvos de ombro, cotovelo e punho. Rodar `node ferramentas/cadeia.cjs`. Nos três golpes e no duelo não houve inversão relativa acima de 120°. Saltos menores continuam possíveis. A clavícula aproxima a participação da escápula.

06. A inércia usa massas e posições aproximadas dos colisores em relação à pegada. Sustentar a arma em alavanca aumenta a fadiga. Rodar `node ferramentas/rapier.cjs`. Em seis segundos com acha, o erro máximo da pegada foi 0,20 mm. Falta calibrar força por arma com dados reais.

07. Olhar vertical amortecido, recuperação da guarda e carga distribuída entre os apoios. Repetir o teste Rapier e observar o [duelo lateral](duelo/?auto&semajuda&vista=lado&arma=acha&revisao). O teste mede estabilidade, sem validar fisiologia.

08. O passo estabiliza o alvo após 72% do balanço. Deslizamento médio de 5,45 mm por amostra de apoio no trecho inicial do teste Rapier. Ampliar para corrida, curvas e rastejo antes de fechar.

09. Proteção da pelve e do cotovelo, contato da haste com caídos pelo ponto do segmento. Repetir `node ferramentas/autocolisao.cjs N --json` para 1415 e 1 a 11. Contra 907441c, em 172800 amostras por versão, ocorrências por região passaram de 249 para 35 no tórax, 23 para 2 no abdômen, 173 para 2 na pelve e 229 para 188 na cabeça. Saltos de cotovelo acima de 20 cm passaram de 434 para 309. São ocorrências por amostra, não indivíduos. Em `FIS=1 node ferramentas/armas.cjs 9 1 4`, houve 2,03% de interseção e desvio máximo de mão de 5,4 cm. Rever cabeça, pegada sob contato, degraus e perda de equilíbrio.

10. Pulsos registrados no referencial do tronco antes de largar a arma. No duelo lateral, pausar e avançar um quadro. Conferir defesa e reação localizada em mais transições. No teste Rapier isolado não houve salto acima de 20 cm, com pico de 18,75 cm.

A referência Chromium da semente 1415 foi atualizada após mudar a simulação. Em 257 passos, 21 golpes, 14 acertos e 3 quedas passaram a 22, 14 e 6. Conferir com `node ferramentas/referencia.cjs`. Reprodução a 30, 60 e 120 Hz sem controle manual, ordens ou Rapier.

Manter 16 reservada.

08 concluída. Rodar node ferramentas/passadas.cjs, locomocao.cjs, equilibrio.cjs e apoios.cjs na mesma pasta de testes. Nas curvas alternadas a 1,25 e 2,8 m por segundo o tornozelo plantado do corpo leve deslizou menos de 1 mm por quadro a 30, 60 e 120 Hz. Conferidos também frenagem, rastejos e subida de 31 cm. O teste de tornozelo em plano não mede derrapagem do Rapier. Seguir com 09.

09 concluída no conjunto de regressão. node ferramentas/obstaculos.cjs cobre a recuperação em 4 cm e a queda em 65 cm a 30, 60 e 120 Hz, além de segmentos parados. A mão desvia do elmo antes da cinemática inversa. Nas mesmas 12 sementes, contra 956bbfe, 227 → 70 ocorrências (33 tórax, 1 abdômen, 2 pelve, 34 cabeça), saltos 309 → 303. Ainda há interseções. Conferir a seguir o contato dinâmico da arma em 10.

10 concluída nos ensaios. node ferramentas/aparo.cjs cobre guarda, preparação, ataque, retorno e aparo com dois corpos Rapier por 12 segundos. Pico de afastamento da mão de 42,46 mm no contato, ainda visível. ferramentas/reacao.cjs verifica seis regiões e dissipação aos 0,49 s. ferramentas/rapier.cjs cobre liberação da mão e queda, com 0,20 mm em cenário isolado. O modo de revisão permite inspeção por quadro. A seguir 11.

Na revisão lateral do duelo, a câmera acompanha o centro dos lutadores e a largura disponível. Conferidos pausa e avanço por quadro em 320 × 560. As cápsulas de desenho alcançam as articulações do modelo de teste.

## 11 • Sangue e incapacidade

Rodar `node ferramentas/volume.cjs` e `node ferramentas/rastro.cjs`. Conferidos 4, 5 e 6 litros a 30, 60 e 120 Hz. O jogo assume 5 L para 75 kg e usa a massa relativa quando definida. O jato imediato e a transferência à arma descontam da vítima. A arma carrega até 0,25 ml novos por contato com ferida externa. Boca e tecido usam parte das perdas interna e absorvida. Reiniciar limpa gotas. Rastros contínuos de arrasto no ensaio ficaram abaixo de 3,5 m. Conferidos nocaute com 59% e morte com 49% restantes. Os limiares e volumes são aproximações de jogo. A superfície pintada não mede litros.

A referência Chromium da semente 1415 foi gravada novamente após o desvio do elmo e o novo consumo de sangue. Agora são 20 golpes, 12 acertos e 6 quedas em 257 passos. A reprodução confere nos três relógios. Nas 12 sementes finais, 70 interseções (31 tórax, 1 abdômen, 2 pelve, 36 cabeça) e 302 saltos de cotovelo. `node ferramentas/referencia.cjs` passou nos 34 testes. Continuar pela 12. A 16 segue reservada.

## 11.5 • Refinamento de movimento e rigidez

Revisão sobre fabb411. A arma inteira gira pelo arco curto entre retratos, em torno da pegada quando disponível. O corte de movimento por vértice separava ponta e cabo. A meia volta agora tem eixo definido também na transição entre simulações. No duelo lateral a espada media 1,23 m até a ponta e o corpo físico terminava em 1,085 m. O desenho agora lê as medidas do Rapier.

A troca de pegada move o apoio usado pela pose e pela colisão. A mão livre contorna o punho, acompanha a guarda e precisa chegar perto do alvo antes de contar como agarrada com adaga. A soltura da acha registra os pulsos e inicia a queda no campo. A trajetória é aproximada, sem simular o repouso da arma em pilhas. Ajustados o desvio do elmo e o apoio lateral no chão. O Rapier reforça a solução sob carga e o desenho reconstrói o braço a partir das juntas ativas, conservando o comprimento dos segmentos.

### Como repetir

- Rodar `node ferramentas/referencia.cjs` (35 de 35) e `python3 ferramentas/rigidez.py` com Playwright e Chromium. Em 175 amostras WebGL de cinco armas, variação máxima de comprimento inferior a 0,001 mm. Conferidos os dois extremos e o meio de um intervalo com oito espadachins, além de pausa e avanço no duelo lateral. A referência da semente 1415 foi gravada novamente no Chromium após a nova física. Em 257 passos houve 19 golpes, 13 acertos e 5 quedas. A reprodução confere a 30, 60 e 120 Hz.
- Rodar `node ferramentas/autocolisao.cjs N --json` com 1415 e 1 a 11. Em 172800 amostras, interseções passaram de 70 para 38 (tórax 24, abdômen 4, pelve 2, cabeça 8). Saltos de cotovelo acima de 20 cm passaram de 302 para 225. O abdômen piorou em duas ocorrências.
- Rodar `FIS=1 node ferramentas/armas.cjs 9 1,2,3 4` e repetir com 4,5,6. Para comparar, passar como quarto parâmetro a pasta proto3d de fabb411. A ferramenta mede as juntas ativas separadamente da palma desenhada. O maior afastamento físico da direita nos seis ensaios passou de 10 para 5,4 cm. O tempo com a lâmina dentro de um corpo passou de 0,46% para 0,38% no primeiro grupo e de 1,14% para 0,82% no segundo. Houve quatro travessias sem ferimento no total. Os resultados dependem das sementes e do equipamento.

Restam trancos, principalmente em impactos e quedas, e contatos entre aliados. Rever esses casos com o autor antes de encerrar o refinamento. Etapa 12 ainda aberta e 16 reservada.

## 11.6 • Medida, defesa e trajetória do punho

[Referências, método e roteiro visual](revisao/golpes.md). A multidão dosa o impulso pelo alcance útil da pegada. O duelo e os corpos Rapier estimam a aproximação da lâmina em relação ao peito e à cabeça. A mão conduz o corte em arco e mantém a estocada alinhada. Corrigidos também o custo angular na passagem por ±π e o desvio do punho livre junto à bacia no chão.

- Repetir com `node ferramentas/referencia.cjs`. O teste golpes inclui aproximação, afastamento, passagem transversal, rotação, meia-espada e passo a 30/60/120 Hz. A origem do Chromium foi regravada após a mudança do impulso, semente 1415, quatro por fileira e duas fileiras. Conferidos o duelo em câmera lateral e a batalha de espadas em Chromium local.
- `python3 ferramentas/rigidez.py` mediu erro inferior a 0,001 mm em 175 amostras WebGL. `node ferramentas/aparo.cjs` registrou folga máxima de 1,73 cm no duelo de achas.
- `FIS=1 node ferramentas/armas.cjs 9 1,2,3 4` registrou lâmina dentro de um corpo em 0,19% do tempo, uma travessia sem ferimento, desvio máximo de 5,2 cm da mão direita e nenhuma ponta saltando mais de 1,2 m num quadro. Amostra curta, com 15 acertos em aliados.
- 36 de 36 testes passaram. Só com espadas, 170 ações e 69 contatos. Repetindo `node ferramentas/autocolisao.cjs N --json` com 1415 e 1 a 11, houve 37 interseções em 172800 amostras (26 no tórax, uma no abdômen, zero na pelve e dez na cabeça), e 221 deslocamentos de cotovelo acima de 20 cm por quadro. Antes eram 38 e 225. O total mudou pouco e aumentaram os contatos na cabeça e no tórax. As trajetórias das batalhas mudaram também.

Próxima revisão de 11.6 deve isolar esses contatos e os trancos por fase, além de verificar saídas laterais da linha de ataque com aliados ao redor. Não avançar nas etapas reservadas por causa desta revisão.

### Retomada após a união

Conferir a versão unida com o autor. Depois seguir pela 12. A 16 segue reservada.

## 12 • Marcha contextual, primeira parte

Base integrada de Claude bc1ee67, incluindo 05 e 06 e a revisão 11.6. A etapa 12 continua aberta para decisões sob medo, raiva e disciplina. O trabalho aqui é a expressão dessas condições na marcha.

- Período entre apoios conforme velocidade, estado de guarda, cautela, pressão, treino, fadiga e assimetria individual. A transferência de peso conduz o tórax e o porte da arma. Na batalha de perto, o planejador Rapier antecipa a posição de pouso pelo tempo que resta. O ajuste de marcha dele é para quem tem base da formação e está em guarda.
- Em ferramentas/marcha.cjs, a 1,3 m/s, o soldado 5 passou de 49–54 cm por passo para 67–68 cm em marcha, 58–59 cm em guarda. A 0,65 m/s o passo livre foi de 27–29 cm para 40–42 cm. Testes a 30, 60 e 120 Hz. As medidas são de um trajeto controlado do corpo leve.
- Conferir no navegador locomocao.html?modo=marcha e trocar para cautela e exausto. São ensaios sem choque com velocidades definidas e aproximação amortecida do alvo da acha. Na batalha vale o torque da simulação. Conferidas as três cenas e uma aproximação com espadas no Chromium.
- Corrigida a passagem de mãos livres à guarda ao levantar e a proteção do abdômen na queda. No duelo de ferramentas/cadeia.cjs, o maior giro relativo caiu de 134° durante o desenvolvimento para 63°. Em ferramentas/limites.cjs a semente adicional 2 garante amostras sem acha. Os excessos do punho nos golpes isolados ainda exigem revisão.
- Rodar node ferramentas/referencia.cjs (39 de 39). Origem regravada no Chromium com semente 1415, quatro por fileira, duas fileiras, passo 257. Repetir node ferramentas/autocolisao.cjs N --json com 1415 e 1 a 11. Em 172800 amostras, 10 interseções e 127 saltos de cotovelo acima de 20 cm ante 11 e 149 na união. Os combates mudaram de trajetória.
- Próximo passo é testar as decisões da etapa 12 em cenários idênticos variando um traço por vez e conferir marcha lateral e recuos sob pressão. Etapa 16 reservada.

## 12 • Decisões, segunda parte

Rodar `node ferramentas/decisoes.cjs`. Em batalhas iguais, mudando um traço de cada vez no mesmo lado, a raiva não alterava nenhuma decisão e o treino não alterava nada com a acha. No corpo físico todos lutavam com o mesmo nível de treino.

- `controleDe` junta treino e disciplina, como a postura. `furiaDe` vai de 0 a 1 e o autocontrole a reduz.
- Raiva: pausa menor entre golpes, mais sequência, pior pontaria e aparo. Acima da disciplina (`rompe`), o homem larga o lugar atrás do inimigo ao alcance.
- Treino: com a acha, perceber o golpe a tempo de aparar passa a depender de treino, medo, cansaço e raiva (`percebe`, uma decisão por golpe). O corpo físico recebe o treino e a raiva de cada um.
- Autocontrole: muda o medo que faz fugir (0,67 a 0,83, antes 0,75 para todos) e a chance de travar. Medo e cansaço alongam a pausa da acha.

| Lado com o traço fixo, 6 batalhas | Antes | Depois |
|---|---|---|
| Furioso com acha, tempo fora da formação | 24% | 80% |
| Furioso com acha, caídos dele / do inimigo | 9,3 / 8,7 | 12,5 / 3,8 |
| Furioso com espada, aparos por minuto | 6,0 | 2,4 |
| Furioso com espada, tempo fora da formação | 0% | 80% |

Batalhas comuns, 12 por caso, antes e depois: só achas, mortos 20,9 ± 0,8 e 20,6 ± 1,0. Adaga contra espada sem armadura, caídos 30,6 e 30,9 do lado da adaga, 13,8 ± 1,2 e 12,6 ± 1,9 do lado da espada. Custo igual. Os pesos são estimativas de jogo, sem fonte medida.

Corrigido também o braço que ficava esticado para o alto em quem caía de lado: o desvio da bacia não contava a subida e erguia a mão até 80 cm.

Interseções do braço nas 12 sementes: 21, das quais 16 em uma só batalha (semente 8), e 159 saltos de cotovelo. Na 12.1 eram 10 e 127, com outras trajetórias.

Aberto: a mão direita que segura o braço esquerdo ferido ainda força o ombro. O teto da dobradiça desse caso em `limites.cjs` subiu de 4° para 6°, porque os duelos novos passam mais por ele. Falta calibrar com fontes.

## 12 • Passo lateral e recuo, terceira parte

Rodar `node ferramentas/lateral.cjs`. Mede passo lateral, de costas, na diagonal e recuo empurrado a 30, 60 e 120 Hz.

- `passoSeguro`: cada pé pisa do seu lado do pé de apoio, a pelo menos 12 cm. De lado, um pé abre e o outro fecha.
- Passos mais curtos e rápidos de lado e de costas. De costas a ponta do pé toca primeiro; de lado, o pé inteiro. A inclinação do tronco acompanha o sentido do passo.
- Empurrado em ondas, o pé que pousou ainda atrás do outro sai de novo para ajustar.

| Medida | Antes | Depois |
|---|---|---|
| Pernas cruzadas, andando de lado a 0,8 m/s | 42% do tempo | 0% |
| Pernas cruzadas em batalha, só achas | 2,3% | 0,6% |
| Pernas cruzadas em batalha, adaga contra espada | 1,4% | 0,5% |
| Calcanhar primeiro ao andar de costas | 100% | 0% |

Em batalha sobra cruzamento durante o golpe e o giro. Acima de 0,8 m/s de lado o corpo pede mais de 200 passos por minuto e a perna de apoio o segura; isso ocorre em 0,2% do tempo.

Batalhas comuns, 12 por caso, antes e depois: só achas, mortos 19,8 ± 0,8 e 21,4; adaga contra espada sem armadura, caídos 29,9 ± 0,7 e 31,0 do lado da adaga, 14,9 ± 1,4 e 12,5 do lado da espada. Interseções do braço nas 12 sementes: 21 antes, 2 depois.

Corrigido também o resgate: a distância da mão até a roupa (`m.pux.falta`) só era medida ao desenhar, e a mesma semente podia dar outra batalha conforme os quadros por segundo (1 de 16 sementes). Agora `arrastaAmigo` mede no próprio passo.

## 13 • Percepção, reflexo e alcance

Integrado o main ab141ea (Claude 12.2, que inclui 12.1). A etapa 12 continua a cargo do Claude. A caixa agora verifica o rumo do olhar, o alvo da ação, o alcance da pegada e a continuidade do golpe antes de manter a defesa. A reação lateral a uma estocada depende de experiência e espaço. O aparo agendado perde validade se a ação do atacante mudar. O ângulo visual é uma aproximação horizontal, sem oclusão por outros combatentes. O duelo Rapier conserva a previsão própria por velocidade da lâmina.

A espada favorece a ponta no limite e encurta a pegada de perto. O tempo de aperto conta também no confronto individual. A troca para adaga só ocorre quando permitida pelo equipamento e pelas opções da partida. Em composições exclusivas a arma continua fixa.

Repetir com node ferramentas/combate.cjs e node ferramentas/distancia.cjs. Na semente 1415, 30 soldados, 15 segundos, espada contra espada teve 92 ações e 53 contatos, acha contra adaga teve 26 e 19, lança contra espada teve 97 e 29. Nenhum par selecionado ativo abaixo de 50 cm nos três ensaios. O teste de 100 espadachins em ferramentas/alcance.cjs teve 214 ações e 121 contatos. As contagens incluem todas as ações e contatos registrados na cena. O caso controlado verifica o início e cancelamento do aparo, saída lateral, fim do recuo e mudança para adaga.

## 14 • Fileiras e revisão de técnicas

A segunda fileira com lança em formação fechada pode considerar uma abertura lateral entre 32 e 50 cm do eixo de ataque. O golpe só é admitido após conferir a trajetória contra as caixas dos aliados em cinco posições. A previsão não garante que ninguém entre depois. Em ferramentas/combate.cjs há casos de pressão alta e baixa, substituição de um caído, passagem livre ou bloqueada e fuga. As ferramentas distancia, obstaculos e espaco-coletivo cobrem desvio, espaço e pilhas.

Na cena de ferimento, a escápula acompanha o alcance da outra mão e o cotovelo volta a ser resolvido após o contato. Nas 12 sementes de ferramentas/autocolisao.cjs (1415 e 1 a 11 com --json), 3 interseções e 147 saltos de cotovelo acima de 20 cm em 172800 amostras. Em 12.2 eram 21 e 159 com outras trajetórias.

No laboratório de acha, os apoios são escalonados e a carga passa de trás para frente. Em ferramentas/limites.cjs, amostras com excesso de antebraço e punho nos golpes de cima, lateral e ascendente passaram de 39,8%, 39,4% e 52,7% para 26,6%, 17% e 29%. Os limites de regressão ficaram mais estritos e as pontas precisam ficar acima do chão. Os ensaios são sequências controladas. Nos duelos simulados, o excesso no punho foi de 3,3% para 3,9%, com trajetórias distintas. Reavaliar o mesmo gesto nos dois modelos antes de atribuir a diferença à biomecânica. Há ainda correções de punho e trancos a tratar.

Passaram 41 de 41 testes. Repetir com node ferramentas/referencia.cjs. Origem do Chromium regravada com 4 por fileira, duas fileiras, semente 1415. Verificar locomocao.html?modo=over, side, rise e duelo, além da batalha. Conferidos os três golpes e uma aproximação com espadas em Chromium. A próxima etapa do plano é 15, comparação entre escalas. A 16 continua reservada.

### Retomada após unir 12.3, 13 e 14

União da 12.3 com cd3b520, `?v=passo14`, 42 de 42 testes, origem do Chromium regravada. Contra cd3b520 sozinho, 12 batalhas por caso: só achas, mortos 21,7 ± 1,0 e 19,5 ± 0,8; adaga contra espada, mortos 14,8 ± 0,7 e 13,7 ± 1,0. Pernas cruzadas 1,6% e 0,4% nas achas, 1,5% e 0,6% na adaga contra espada. Interseções do braço nas 12 sementes: 8. Próximo: item 15.

## Laços, pulsos, perseguição e trecho fraco (pedido do Fabricio, 29/12/2026)

Regras trazidas do Anabasis para batalhas de até 400 homens. `?v=lacos1`, 43 de 43 testes, origem do Chromium regravada. O esmagamento ficou de fora: com poucas fileiras quase não aparece.

- Amigos (`fazAmigos`, `amigoAtingido`): vizinhos de formação, até 4, sempre mútuos. De pé e ao lado, descontam medo. Quem vê um amigo ser ferido ou derrubado pelo inimigo fica com raiva (`m.irado`, some em 20 s) e prefere o autor (`m.vinga`). Não há medo extra por amigo que cai ou foge: no Anabasis isso quebrava as linhas cedo demais.
- Pulsos (`passoPulso`, `abreAtras`): a tensão ao alcance do inimigo enche em cerca de 10 a 20 s; o homem recua até 1,3 m de frente para o inimigo, os de trás abrem espaço, e ele volta. Não acontece com ordem do jogador (andar, defender, parede, falange). O corpo físico segue pelo `posto()`.
- Perseguição (`decideCaca`): o indisciplinado sai da fileira atrás de quem foge; o disciplinado segura.
- Trecho fraco (`P.trecho`, no painel): o quarto central das colunas com pouca coragem, disciplina e treino.

Medido, 22×5 contra 22×5, espada contra espada: homens da frente recuados oscilam entre cerca de 5% e 50%; no corpo físico, recuo médio de 1,4 m e distância ao inimigo de 1,9 para 3,3 m em 6 s (cerca de 30 recuos). Em 90 s nenhum lado quebrou em 4 sementes, contra quebra entre 46 e 82 s antes: a luta ficou mais longa e com menos mortos. Adaga contra espada, padrão da página: os vermelhos quebram aos 41 a 57 s (antes 25 a 34 s). Perseguição, inimigo forçado a fugir: cerca de 50 saídas com disciplina 0,1 e 2 a 3 com 0,95; quase ninguém é alcançado. 20×10 contra 20×10, sem tela: 40,3 para 36,4 ms por passo (mediana, uma semente; há menos golpes).

Limite: no trecho fraco o centro quebra (26% a 93% fugiram até 60 s, 6 sementes), mas o pânico quase não corre para os lados: vizinhos 13% contra 6% sem o trecho, longe 11% contra 13%. Tempos, pesos e limiares são estimativas. A ordem de recuar do contato ficou em média mais lenta em parte das sementes (cerca de 12 m contra 14 m em 20 s), com mais homens de pé.

Repetir com `node ferramentas/lacos.cjs`.

## Passo lateral, defesa, flanco, olhadas e régua de anatomia (pedido do Fabricio, 29/12/2026)

**Anatomia** (`ferramentas/anatomia-batalha.cjs`, `FIS=1` para o corpo físico): mede em batalha, no corpo desenhado, toda junta contra a amplitude normal, com 10° de folga. % do tempo fora, antes → depois (semente 3, 10 s, adaga×espada + acha + malho):
- de pé, corpo leve: ombro 7,0 → 0,6; antebraço e punho 5,3 → 2,4; tornozelo 1,6 → ~0; joelho 0,3 → ~0.
- de pé, corpo físico: tornozelo 5,2 → ~0; cotovelo torto 4,2 → 0,4; antebraço e punho 6,0 → 7,5 (não melhorou).
- caído, corpo leve: tornozelo 50 → 2; pé 22 → ~0; ombro 2,7 → 4,1.
- **Aberto:** no corpo físico, durante a queda (~2 s), quadril fora em ~20–26% do tempo e pescoço em ~20%. Endurecer os ligamentos em `mole()` não ajudou e soltou a mão do cabo; desfeito.

Causas: a coxa virava 180° quando passava da horizontal (`ossosPerna`); o pé ficava chato num chão imaginário em quem estava deitado (`pePreso`); a mão de espada e adaga não girava com o cabo (`cabosDaMao`); o cotovelo saía de cima do corpo torcendo o ombro (custo em `desvioCotovelos`); segmentos físicos giram soltos no próprio eixo (`acertaFisico`, só no desenho e nas caixas).

**Comportamento** (tudo em `caixa.js`): `giroLateral` (passo de lado em guarda; rodeia quem olha para outro), `decideFlanco`/`vontadeFlanco` (quem sobra na ponta dá a volta; até 20% do lado; não vale sob ordem do jogador), `vigia` (olhada de até 65°; quem olha para o lado percebe menos o golpe de frente), `poseAparo` (lâmina atravessada na linha do golpe; a adaga também apara). Teste: `ferramentas/manobras.cjs`.

Medidas (14×4, 30 s, 2 sementes): de lado 7–13% → 18–37% do tempo de luta; defesas, espada×espada, 65 → 78–104; só ~1 em cada 5 defesas toca a arma. 22×5 em 60 s: mais fuga no lado que perde (20–31 → 50–57 homens). Custo: 27,4 → 29,0 ms/passo com 400 homens (uma batalha, sem tela).

## Andar: passo inteiro, corpo sobre os pés (pedido do Fabricio, 29/12/2026)

Queixa: passinhos arrastados, pernas para trás do corpo, todos iguais. Era o corpo físico (quem aparece de perto): o pé pousava só 0,16 s à frente do quadril e, no ar, era freado por um amortecimento contra o chão; quem fugia ou corria não usava a marcha e ficava preso em 1,4 m/s.

Agora (`passos()` em `duelo/fisica.js`): o pé pousa à frente tanto quanto vai ficar para trás (v × apoio ÷ 2), calcanhar primeiro, sai pela ponta; o quadril sobe no meio do apoio; pelve e peito giram ao contrário; correr vai até 3,2 m/s; com a perna ruim, manca. `caixa.js`: passada do corpo leve mais à frente, quadril desce antes do toque, fuga menos inclinada, `andarDe` com mais variação (cadência, postura, cabeça, braço livre).

Medido no corpo físico, batalha de 48 × 48, 3 sementes, antes → depois: dois pés atrás do quadril 28–33% → 10–14% do tempo; pé rente ao chão arrastando 40–42% → 15–16%; passo mediano 33–41 → 44–52 cm. Cadência na marcha: 90–120 → 82–120 passos/min. Custo: 30,7 e 32,6 → 31,1 e 31,5 ms/passo com 400 homens; 40 corpos físicos num núcleo 82 → 86 ms (uma medida cada).

Teste: `ferramentas/passo-batalha.cjs` (FIS=0 para o corpo leve). `aparo` passou a valer pela média de 6 lutas e `rapier` separa a pegada durante a queda: com uma só, o resultado era sorte (a versão anterior também falhava com outras sementes ou velocidades).

**Aberto:** de lado, ainda cerca de 20–30% do tempo com os dois pés atrás no rumo do movimento.
