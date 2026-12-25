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
- [ ] 12. Diferenciar treino, disciplina, medo, raiva e fadiga pela postura e pelas decisões.
- [ ] 13. Testar percepção, tempo de reação, alcance efetivo, esquiva e troca de arma. Reproduzir espada contra espada e acha contra faca. Verificar se há ataques possíveis, recuo só enquanto há ameaça e reaproximação sem empilhamento.

## M4 • Uma batalha contínua
- [ ] 14. Validar pressão das fileiras, brechas, apoio com armas longas, fuga e obstáculos humanos.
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

## 05 a 10 • Verificação após integrar o main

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
