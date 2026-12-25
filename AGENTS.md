# Hoste — guia para quem continuar (Astra, Codex, Claude)

Responder em português do Brasil, direto. O `CLAUDE.md` descreve o jogo 2D (`js/`) e as regras de economia; **o trabalho atual é a caixa de areia 3D, em `proto3d/`**. Não mexer no jogo 2D sem pedido.

## Regras do Fabricio
- Perguntar antes de começar a produzir algo que ele não pediu.
- Física manda, animação mostra: a pose desenhada é o estado da simulação. Nada atravessa nada.
- Multidão nasce dos indivíduos, nunca de efeito programado.
- Qualidade máxima sempre: nada de reduzir malha, sombra ou resolução por zoom ou FPS.
- Arma nova vem com o repertório completo de golpes e o corpo inteiro se movendo.
- Nada sincronizado ou repetido (quedas, golpes, andar). Sangue parece sangue na terra.

## Branches
`main` reúne todos os branches da caixa de areia 3D até 24/12/2026; os `claude/project-thread-*` com `proto3d/` dessa data já estão contidos nele. Partir de `main`. Ficaram de fora os branches antigos só do jogo 2D (`7cvknt`, `05zpx5`, `uvogee`, `zs7hvq`, `ntwtvk`). Antes de mexer: `git fetch` e merge; nunca force push.

## Rodar
Na raiz, `python3 -m http.server 8765` e abrir `http://localhost:8765/proto3d/`. Sem compilação nem dependências.

## Arquivos de `proto3d/`
- `index.html` página · `render.js` WebGL2 · `malha.js` corpo e armaduras · `visual.js` estilos · `painel.js`, `fichas.js` ficha do homem.
- `caixa-worker.js` roda a simulação fora da página: `corpo.js` (ossos, limites, `bake`) e `caixa.js` (soldados, golpes, ferimentos, dor, disciplina, ordens; parâmetros em `P`).
- `duelo/` corpo físico (Rapier): `fisica.js` músculos e juntas, `ia.js` golpes, fintas e canhotos, `ponte.js` liga à batalha, meia-espada.
- `corpos.js` reparte os corpos físicos entre processos `corpo-worker.js`.
- `grupo.js` barra de comandos · `jogador.js` controle de um soldado e câmera.
- `quadro-worker.js` prepara o que vai para o desenho · `diagnostico.js` relatório e semente (`?diag=1&seed=N`).
- `locomocao.html?lab=1` laboratório de movimento (`laboratorio.js`, `duelo.js`, `apoio-lab.js`).
- `PLANO.md` ordem de trabalho · `revisao/` estudos · `ferramentas/` testes.

## Armadilhas
- Campo novo em soldado, arma ou pose entra na criação (`novo()`, `sacar`, `poseNova`), senão a simulação fica lenta.
- Campo do soldado usado em `duelo/ponte.js` entra também em `fichaFis()` de `corpos.js`, senão chega vazio.
- Golpe armado fora de `escolheGolpe` tem de chamar `carater()`, senão dá NaN.
- `m.toque` é da acha; mãos na ferida são `m.maosDor`. `m.gap` e `m.pgap` são coisas diferentes.
- Fio: espada em ±X do osso; lâmina da acha em +Z; face do malho em Z.
- Em `ponte.js`, não ler `h.alvo` do passo anterior: o corpo pode ter saído.
- Não usar `eval` nem `new Function` nos arquivos da página.
- Ao mudar um arquivo, trocar o `?v=` em `index.html` e nos workers, senão o navegador usa o antigo.

## Testes sem tela (`node proto3d/ferramentas/…`)
- `comandos.cjs [linha|igual|postura|acha]` e `ordem.cjs [0-7]` ordens de grupo.
- `armas.cjs 25 1 22` armas dentro de corpos, fio e ponta; `FIS=1` mede o corpo físico.
- `dor.cjs [semente]` mão na ferida · `arrasto.cjs` resgate.
- `referencia.cjs` roda 29 testes. `esforco.cjs` mede torque, inércia e cansaço da acha. `limites.cjs` mede escápula, ombro, cotovelo e punho e aponta inversões. `reproduzir.cjs [relatório.json]` repete uma batalha com semente; com `?diag=1` o corpo físico fica desligado, porque depende da câmera e dos núcleos.
- As medidas variam muito por batalha: comparar com 12 ou mais sementes.

## Pendente
- No chão, cotovelo, joelho ou pé do corpo físico às vezes salta 20 a 40 cm num passo.
- Fabricio ainda não avaliou: golpe de corpo inteiro com espada e adaga, troca do corpo leve para o físico, quedas e levantar, olhar de quem foge, comandos de grupo.
- Lança e escudo (hoplita): só a ordem Falange e a composição "Lança e escudo" armam alguém com eles. A cabeça fica sem proteção e o flanco da linha é o ponto fraco. Parede continua ombro a ombro, com a arma que cada um tem.
- Desempenho: com 500 homens a simulação é o gargalo, não a GPU. O corpo físico só cabe em parte dos homens na tela.
- Disciplina: na bateria histórica a profundidade da formação ainda vira só reserva.
