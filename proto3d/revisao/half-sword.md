# Half Sword: como o combate e o controle funcionam (e o que entrou no Hoste)

Data: 21/12/2026. Só fontes públicas; o jogo não foi aberto nem desmontado.

## Como um especialista pesquisaria

1. **Fonte primária do estúdio**: entrevistas e notas de versão (Epic, Steam). Elas dizem *o que* o jogo é, não os números.
2. **Controles oficiais**: tabela de teclas do jogo (Destructoid e guias copiam a tela de opções).
3. **Comunidade que joga muito**: fóruns da Steam e guias de jogadores. Mostram o que o sistema faz na prática (o que dá força, o que falha).
4. **Medição própria** (passo seguinte, se precisar de números): gravar o jogo a 60 quadros, marcar a ponta da arma e o mouse quadro a quadro (o mesmo método do vídeo de Meyer em `ferramentas/medidas_video.py`) e medir atraso mouse → mão, velocidade da ponta e efeito do passo. Aqui no contêiner não roda o jogo nem o YouTube; precisa de gravações do Fabricio.
5. **Separar fato de opinião**: só entra no Hoste o que tem física por trás e duas fontes que concordam.

## O que o Half Sword faz

| Tema | Como funciona | Fonte |
|---|---|---|
| Base | Simulação física completa (Unreal Engine 5): o corpo é ragdoll ativo, motores levam os ossos até a pose pedida. "Parei na simulação física completa como mecânica principal" (Togonidze). | Epic, Wikipédia |
| Mouse | Cada botão segura um braço (esquerdo = mão direita, direito = mão esquerda; os dois = duas mãos). Segurando, o mouse leva a mão; a arma segue com inércia. Quase tudo cabe num quadrado de ~13 cm de mouse; sensibilidade baixa. | Steam (fórum "How do you actually attack?") |
| Golpe | Não há botão de golpe pronto: puxar o mouse para um lado (preparo) e soltar no sentido contrário. Passar do ponto ("overswing") estraga o corte. | Steam, gamecritix |
| Embalo do corpo | Passo para o lado do golpe aumenta o embalo; passo à frente dá força à estocada e ao aparo; empurrar o corpo enterra a ponta. | Steam, gamerblurb |
| Estocada | Alt segurado: o mouse só controla o trajeto da ponta (para frente empurra). Duplo clique faz uma estocada rápida, com menos controle. Mirar pequeno: rosto, pescoço, axila, virilha. | Destructoid, gamerblurb, half-sword.pages.dev |
| Meia-espada | A mão de trás vai à lâmina: perde alcance, ganha estabilidade e controle no aperto. Com haste, um toque no botão troca a pegada de ataque/defesa. | half-sword.pages.dev, Steam |
| Agarrar | E/Q (toque) agarram com a mão direita/esquerda o que estiver ao alcance: arma do outro, corpo, a própria lâmina. Segurar a tecla guarda a arma. X troca a arma de mão. | Destructoid, gamecritix |
| Defesa | Postura (Shift) com a lâmina apontada para a arma do outro: o choque acontece quase sozinho (aparo passivo). Aparo ativo abre janela de resposta. | half-sword.pages.dev |
| Dano | Sem barra de vida: velocidade e massa no contato, gume × ponta × contusão, armadura por cobertura e material. Lâmina escorrega no aço e morde o pano; martelo de cima atordoa através do elmo; ponta pode ficar presa. Desmembramento sai da física, não de animação. | gamecritix, Epic, guias |
| Corpo | Tropeça em corpos, cai por empurrão; dá para se render (G). | gamecritix, Destructoid |
| Falhas apontadas | Ragdoll estranho em quedas, IA inconsistente, desempenho cai com muitos corpos, golpes difíceis de mirar. | Wikipédia, gamecritix, Steam |

## O que o Hoste já tinha igual

Mouse leva as mãos com força e torque limitados (18/12), acerto pela energia, Alt + mouse para a estocada, defesa que procura a arma que ameaça (= aparo passivo), Z trava no alvo, armadura por região, quedas pela física, pegadas da acha (`PEGA`) e meia-espada na IA (`PEG_E.meia`).

## O que entrou agora

- **Embalo do corpo para todos** (`embalo` em `caixa.js`): a velocidade no contato soma a arma em relação ao corpo, o corpo andando e o corpo girando (`m.yv`). Chega 60% (ombro e braço cedem) e só com a arma a 3 m/s ou mais; fator da energia limitado a 0,5–1,8. Exemplo com a ponta a 6 m/s: parado 1,00 · passo à frente 1,28 · passo atrás 0,76 · passo de lado junto com o golpe 1,28.
- **R**: pegada curta (acha na meia-haste, espada na meia-espada, malho curto, adaga com a mão no pomo).
- **X**: troca a mão da frente na acha.
- **G**: a mão esquerda agarra a gola ou a arma de quem estiver ao alcance (G de novo solta). Espada e malho passam a uma mão; com a acha não dá. Gola: puxar arrasta e tira o equilíbrio. Arma: o embalo dele morre na mão; ele arranca conforme força e fôlego. Custa fôlego; longe demais, escapa.
- **Duplo clique esquerdo**: estocada rápida (recolhe e empurra em 0,18 s).
- Agarrar e pegada respondem na hora (não esperam o tempo de reação da IA).

## Bateria (10×3 por lado, 6 sementes, 120 s; antes → depois)

| Confronto | Vitórias (time 0 / time 1 / empate) | Caídos (0 / 1) | Mortos |
|---|---|---|---|
| Adaga × espada, sem armadura | 0/0/6 → 0/0/6 | 45/18 → 84/28 | 26 → 35 |
| Acha × acha, malha | 3/2/1 → 5/1/0 | 76/88 → 71/80 | 111 → 100 |
| Acha placa × acha malha | 3/3/0 → 3/2/1 | 53/77 → 56/75 | 71 → 85 |

O combate de uma mão (adaga e espada) ficou mais letal, porque quem avança com a arma em movimento agora bate mais forte. Com a acha, o resultado fica dentro do ruído de 6 sementes.

## Fica para depois

Ponta presa no corpo depois de estocada funda (precisa puxar), escorregar no aço pelo ângulo de contato, render-se pelo jogador, controlar cada braço por um botão (o esquema atual foi escolhido pelo Fabricio), medição própria do jogo com gravações.

## Fontes

- https://store.epicgames.com/news/how-half-sword-makes-bloody-brutal-medieval-combat-feel-real
- https://en.wikipedia.org/wiki/Half_Sword
- https://www.destructoid.com/all-half-sword-controls-and-keybinds/
- https://steamcommunity.com/app/2397300/discussions/0/686368182958643937/
- https://steamcommunity.com/app/2397300/discussions/0/4629233123492645924
- https://gamerblurb.com/articles/half-sword-how-to-stab-guide-aiming-thrusts-consistently
- https://half-sword.pages.dev/blog/advanced-combat-tips
- https://gamecritix.co.uk/half-sword-review/
- https://www.pcgamesn.com/half-sword/physics-update
