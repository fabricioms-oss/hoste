# Hoste — instruções para cada sessão

Jogo de batalha no navegador, estilo Total War. Dezenas de milhares de soldados quase pixel, cada um com psicologia própria. Eras: Grécia, Roma, Idade Média. A massa (empurrão, aperto, pânico) precisa nascer dos indivíduos, nunca de regra por cenário.

Dono: Fabricio. Responder em português do Brasil, direto, sem introdução nem sugestão não pedida. Reconhecer erro sem rodeio.

## Economia de cota (regra principal)
- Uma sessão = um objetivo. Terminou, commit, push, publica e para.
- Nunca ler arquivo inteiro (sim.js ~124 KB, gfx.js ~49 KB). Usar `grep -n` e ler só o trecho.
- Testes rodam sem tela e imprimem uma linha por batalha. Não colar saída longa na conversa.
- Captura de tela só quando Fabricio apontar um problema visual.
- Não recapitular o que foi feito; resposta final curta.

## Arquivos
- `index.html` — página, menus, painel.
- `js/sim.js` — simulação num Web Worker, arrays por soldado (SoA). Multidão: contato duro + espaço pessoal, pressão passada fileira a fileira, braços presos, quedas por empurrão, tropeço em corpos, sufocamento sob pilhas. Física: massa, atrito com lama, aceleração limitada pela perna, raio de curva, impacto pela velocidade real. Mensageiros com A* (grade 5 m), trombeta, sucessão de comando, linha de tiro, fadiga de Pandolf.
- `js/gfx.js` — WebGL2, soldados instanciados desenhados por SDF no fragment shader (`man()`); IK de dois ossos `limb2` (cotovelo/joelho, só de perto); fase da passada vem da simulação; tabela de poses `PH/PB`.
- `img/homem_de_armas.png` — atlas 1024×512 com peças desenhadas (Gemini) do homem de armas: faixa de ombros, elmo, braço, antebraço, sabatão, acha. Em `gfx.js`, `SPR` liga as peças só de perto (AA < .02), a pé, com acha, placa e elmo fechado; o movimento continua por fórmula. Tabardo continua procedural (cor do lado).
- `img/arqueiro_ingles.png`, `arqueiro_frances.png`, `besteiro.png`, `cavaleiro.png`, `cavalo.png` — uma camada 1024×1024 por classe num `TEXTURE_2D_ARRAY` (camada 0 = homem de armas). Em `gfx.js` a classe `CL` (1 homem de armas, 2 arqueiro inglês, 3 francês, 4 besteiro, 5 cavaleiro) escolhe as peças `CB/CH/CU/CF/CP`; cavalo vivo e morto usam a camada 5 (`PT` pinta o pano cinza com a cor do lado).
- `img/poses.png` — camada 6: homem de armas caído inteiro (3 mortos, ferido, rastejando, tentando levantar, arrastado; tabardo gravado em magenta, `PF` pinta com a cor do lado), cabeças sem elmo, elmo e manopla entregues, armas largadas na diagonal (`dropped`), segundo cavalo morto. As folhas de ações em pé, ajoelhados e cavalo em ação são de frente/de lado e não servem vistas de cima.
- `img/sangue.png` — grade 6×5 (170 px): gotas, estouros, borrões, poças, jatos. Cada evento de sangue da simulação vira um decalque de perto (anel de 65536): golpe forte = jato no sentido do golpe; queda = poça que cresce 45 s; fresco vermelho, seca em 2–3 min.
- `js/main.js` — câmera, ordens, arrastar formação, mensageiros/trombeta na tela, registro de eventos, painel do soldado.
- `js/eras.js` — facções, kits, ficha da época com fontes. `js/nomes.js` — nomes.

### Dados por soldado enviados à GPU (16 bytes)
0 ângulo · 1 bits de estado · 2 fase · 3 ferimentos · 4 flags F2 · 5 atordoado/grito/choque · 6 128+giro·18 · 7 128+aceleração·15 · 8 ação (1 abaixar, 2 cavalo empinando) · 9 progresso/peso do abaixar · 10 peso de espremido · 11 peso de fôlego · 12 velocidade suavizada ×20 · 13 direção do movimento · 14 fase da passada ×256 · 15 1 + espaço livre à frente ×80 (m; a arma para no corpo ou sobe).

## Rodar
- Batalha sem tela: `cd tests && STEPS=12000 ./runm.sh TAG 20000 "chuva:1 seco:2"` → uma linha por batalha (vencedor, contato, % mortos, quedas, braços presos, esmagamento). Saída completa em `tests/out/r_*.txt`; causas de morte: `python3 cause.py out/r_*.txt`.
- Hoje o runner só monta o confronto `cem_anos` (Azincourt). A bateria de cenários ainda vai ser criada (ver abaixo).
- Tremor/oscilação: `node tests/jitter2.js js/sim.js 40`.
- Visual: na raiz `python3 -m http.server 8765`; depois `python3 tests/gallery.py` (poses) ou `python3 tests/walkcap2.py` (andar de perto). Playwright + Chrome com SwiftShader. Imagens vão para `out/`.

## Publicar
Artefato do jogo: slug `51e7bd45-8635-4dfa-b164-0327e7733f8d`. Chamar `list_files` para pegar a versão atual, depois `publish_files` (modo patch) só com os arquivos alterados (`index.html`, `js/*.js`).
Documento do plano (física e corpo, etapas A–H): https://claude.ai/artifact/EkitWRtkJBjPw56ZaxnQiL

## Plano atual — bateria de cenários
Mecânica geral, validada em várias batalhas. Uma mudança só entra se não piorar nenhuma. Cada batalha tem o cenário inverso (sem a causa histórica o resultado tem que mudar). Uma sessão por item:
1. Bateria sem tela + teste neutro (dois exércitos iguais em campo aberto ≈ 50/50).
2. Leuctra 371 a.C. — profundidade (50 fileiras tebanas contra 12 espartanas).
3. Cinoscéfalas 197 a.C. — terreno irregular desfaz a falange; manípulos nos buracos.
4. Canas 216 a.C. — cerco espreme os romanos.
5. Hastings 1066 — parede de escudos; fuga fingida.
6. Courtrai 1302 — cavalaria em valas e terreno mole.
7. Azincourt 1415 — aperto, lama, flechas.
8. Depois, uma mecânica por sessão. Primeira: fileiras de trás seguem o homem da frente e empurram por urgência individual, em vez de parar no lugar da formação.

Problema aberto: em Azincourt a pressão não chega à primeira fileira francesa; resultado ainda errado.

## Commits
Terminar a mensagem de commit com:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
