# Leitura dos golpes no Hoste 3D

## Referências e limites

- [Fiore dei Liberi, início do século XV](https://wiktenauer.com/wiki/Fiore_de%27i_Liberi). Na defesa contra a ponta, Fiore descreve sair um pouco da linha, cruzar as armas e passar de lado. O primeiro requisito para representar isso é reconhecer uma ponta que entra e interceptar a trajetória. Ainda falta escolher uma saída lateral livre entre aliados.
- [Joachim Meyer, 1570](https://www.wiktenauer.com/wiki/Joachim_Meyer). A separação entre entrada, trabalho com a arma e retirada ajuda a ler preparo, ação e recuperação. É uma comparação posterior a 1415. Os tempos do jogo são parâmetros experimentais.
- Fotografias de HEMA com [sabre](https://commons.wikimedia.org/wiki/File:Historical_fencing_sabre_bout.jpg) e [espada e broquel](https://commons.wikimedia.org/wiki/File:Historical_fencing_with_single_sword_and_buckler.jpg). Comparei a cobertura da cabeça e a separação dos oponentes em guarda. São imagens estáticas e armas diferentes da espada longa.
- [Esgrima esportiva, vídeo de espada](https://commons.wikimedia.org/wiki/File:Epeefence.ogv). Observei a distância entre os pés e a extensão do braço em quadros sucessivos. A dinâmica de uma arma leve de competição tem aplicação limitada ao combate em armadura.
- [A Marca do Zorro, 1920](https://commons.wikimedia.org/wiki/File:The_Mark_of_Zorro_1920.webm). Examinei trechos por quadros, incluindo a corrida com espada e a mudança de apoio em exterior. A silhueta permite ler o deslocamento mesmo no plano aberto. Referência de encenação, sem extrair velocidades ou poses para o jogo.
- [Half Sword, trailer](https://store.steampowered.com/app/2397300/Half_Sword/) e [entrevista sobre a simulação](https://store.epicgames.com/en-US/news/how-half-sword-makes-bloody-brutal-medieval-combat-feel-real). Nos quadros da arena, a arma se abre lateralmente e atravessa a linha entre os lutadores. O contato precisa poder interromper o movimento. No Hoste a IA escolhe a intenção e o motor físico resolve o contato.

## O que conferir

No duelo automático com espada, pausar no preparo e avançar por quadro. Na estocada, a ponta deve seguir o alvo durante a extensão. Se ele já passou pela mão, a arma não deve inverter para persegui-lo. No corte, a mão descreve uma curva à frente do peito. Na guarda, verificar em câmera lateral se o defensor responde à entrada e se uma lâmina em retirada deixa de iniciar um aparo.

Na batalha só de espadas, comparar a segunda fila e os combatentes da frente. O passo adicional depende da pegada e da distância que falta. Colisões, marcha e pressão da tropa continuam podendo aproximar os corpos. Ao cair, conferir se o punho livre contorna a bacia. Repetir com as sementes 9 e 10 de ferramentas/autocolisao.cjs.

A amostragem de duas posições da lâmina extrapola a velocidade instantânea por até 220 ms. Pode errar quando a lâmina muda de direção rapidamente. A decisão de aparar por previsão é exclusiva dos corpos Rapier. A multidão leve mantém seu próprio controlador.
