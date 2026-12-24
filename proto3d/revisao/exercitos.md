# Exércitos e indivíduos

Abra [Exércitos](../exercitos.html) com a raiz do repositório servida por HTTP. O cenário começa com dois exércitos controlados pela IA. Alterar o efetivo inicia outra batalha. Toque numa fileira e escolha **Seguir**. Use **Campo** para voltar e o número da ficha para reencontrar alguém. Arraste para mover a câmera. Use pinça, roda ou os botões para mudar o zoom.

## Uma simulação, quatro níveis de desenho

A cena usa o próprio worker de [sim.js](../../js/sim.js) e o gerador de [nomes](../../js/nomes.js). O identificador é o índice do soldado durante a batalha. O número exibido começa em 1. A câmera nunca altera a física, a IA ou o tempo simulado. A seleção tem prioridade na distribuição das poses individuais.

| Altura de referência na tela | Representação |
|---|---|
| Menos de 15 px | Mapa com uma marca por pessoa, campos de medo e pressão disponíveis |
| 15 a 39 px | Geometria simplificada e poses compartilhadas |
| 40 a 109 px | Malha intermediária e fases da passada do motor de multidão |
| A partir de 110 px | Malha completa e até 80 poses exclusivas com apoio dos pés, coluna, ombros e respiração |

A altura de referência usa 1,8 m e pixels CSS. O mapa mostra o medo médio de cada lado em células de 8 m. Pressão exibe a resposta suavizada ao aperto local. As cores indicam intensidade relativa. A simulação de agentes mantém a vizinhança, a difusão de medo e as decisões do motor 2D. Não resolve equações completas de um fluido.

O motor conserva dez eventos recentes por pessoa. A página consulta transições para queda ou saída e monta o histórico inverso a partir das atribuições explícitas nas fichas. Eventos sem autor, ocorridos entre duas atualizações ou já descartados pelo motor podem ficar de fora. Não se atribui automaticamente uma morte posterior por hemorragia. Não há persistência após reiniciar.

## Escopo visual

Esta vista experimental usa os modelos das duas facções como representantes. A ficha é a fonte para a classe real. Montarias, equipamentos por classe, relevo e algumas ações ainda não têm representação própria. A vista ampla é um mapa, com troca de representação ao aproximar. A física detalhada da [caixa de areia](../index.html) continua separada. O estado físico usado para o desenho individual nunca é devolvido ao motor da multidão.

## Referências consultadas

- [Crowd Flows, Universidade de Washington](https://grail.cs.washington.edu/projects/crowd-flows/) para comparar a modelagem coletiva com os campos de densidade e medo já presentes em Hoste.
- [AMASS](https://amass.is.tue.mpg.de/) para organização de sequências de movimento humano. Nenhuma sequência foi incorporada.
- [OpenSim](https://opensim.stanford.edu/) para distinguir cinemática inversa e estimativas de força muscular. A animação é procedural, sem calibração muscular ou por vídeo.

## Reprodução

Em proto3d, execute `node ferramentas/escala.cjs 20000 20` para medir 400 segundos de simulação em intervalos de 20 segundos. Cada intervalo abrange 300 passos sem renderização, transferência de quadros ou custo da interface. A composição arredondada resultou em 20.002 indivíduos. Os resultados variam com a máquina e as decisões aleatórias.

Para testar o navegador, execute `python ferramentas/exercitos.py http://localhost:3000/proto3d/exercitos.html` com Playwright, Chromium em /usr/bin/chromium e a raiz do repositório servida na porta 3000. O teste usa uma janela de 390 × 800 e verifica os quatro níveis, a identidade, as camadas e o histórico. Se o evento esperado não ocorrer na simulação pequena, o teste identifica explicitamente o uso de uma mensagem de controle.

Na execução de referência em Node, os primeiros três intervalos ficaram entre 10,94 e 11,36 ms por passo. De 240 a 400 s, com contatos registrados, as médias por intervalo variaram de 13,83 a 25,56 ms. Aos 320 s, foram registrados 876 indivíduos em contato. Parte da execução coincidiu com testes de navegador na mesma máquina. Esses números não medem FPS.
