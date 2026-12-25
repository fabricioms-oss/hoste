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
- [ ] 06. Modelar força, fadiga, torque e inércia pela distribuição de massa do conjunto corpo e arma.
- [ ] 07. Coordenar olhar, tronco, transferência de peso e recuperação da guarda.
- [ ] 08. Medir deslizamento dos pés, curvas, corrida, rastejo e mudanças de direção.
- [ ] 09. Tratar colisões entre membros, cabo, armadura, chão e caídos. Testar degraus e perda de equilíbrio.
- [ ] 10. Validar transições entre pegadas, defesa, golpe, reação localizada e queda em câmera lenta.

## M3 • Um combatente que decide
- [ ] 11. Conferir volume sanguíneo individual, perda acumulada, rastros decrescentes e incapacidade.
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
- Nos três golpes de demonstração o antebraço ainda passa do limite em 37% a 50% das amostras, e no preparo do duelo também. A causa é a pegada: o martelo pelo lado direito deixa a mão direita atrás, cruza os braços e quase não gira o tronco. Tratar o tronco na etapa 07 e a troca das mãos na etapa 10.
- Com uma arma de uma mão ou mão livre, o giro do antebraço ainda não segue a arma. O corpo físico (duelo/fisica.js) não foi medido aqui.

### Retomada após 05

Seguir a primeira etapa aberta. Para 06, `cargaCorporal` já soma corpo e arma: conferir torque e inércia contra a pegada (m.pgap, m.troca) antes de mudar. Deixar a etapa 16 reservada até o autor retomá-la.
