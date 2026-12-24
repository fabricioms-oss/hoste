# Locomoção de corpo inteiro

Abra [o laboratório](../locomocao.html) pelo servidor do jogo. De frente, observe a transferência lateral de peso. De perfil, pause e avance um quadro por vez para comparar o contato, a passagem e o próximo apoio. A demonstração libera as mãos e usa velocidades fixas. Em batalha, tarefas das mãos têm prioridade.

## Diagnóstico e escolhas

O deslocamento dos pés já afetava a altura da pelve. O giro relativo da coluna cancelava boa parte da rotação do quadril e as clavículas reagiam principalmente à posição das mãos. Na corrida, a escolha do mesmo pé em passos sucessivos podia deixar a outra perna longe demais. A correção de alcance então baixava bruscamente a pelve.

- **Apoio e esqueleto.** A escolha do próximo pé considera a perna que ficou atrás e o deslocamento previsto. A diferença entre os pés orienta a pelve. A transferência de carga inclina a cintura, enquanto o tórax gira em sentido oposto com um pequeno atraso. As clavículas participam desse movimento. A cabeça compensa parte da inclinação para manter o olhar mais estável.
- **Função muscular.** A flexão na recepção representa o amortecimento dos extensores do joelho e do quadril. A inclinação lateral limitada representa a estabilização pelos abdutores do quadril durante o apoio unilateral. A contrarrotação aproxima o efeito combinado dos oblíquos e da cintura escapular. A corrida aumenta a inclinação para frente e inclui uma breve suspensão visual.
- **Coordenação nervosa.** O estado do apoio e a velocidade alimentam sinais suavizados compartilhados pelo corpo. Isso aproxima a coordenação rítmica e a resposta sensorial à troca de apoio. A cabeça recebe compensação parcial para evitar que fique rígida ou repita toda a oscilação do tronco.
- **No chão.** Ao engatinhar, a mão e o joelho oposto avançam juntos. De bruços, o tronco fica mais baixo e o alcance muda. A mão descreve um arco na recuperação e permanece apoiada durante a tração. Com um braço, o corpo só avança durante a tração disponível. De costas, a flexão das pernas acompanha a trajetória dos calcanhares.

É animação procedural com cinemática inversa. Forças musculares, equilíbrio dinâmico, reflexos e atrito não são simulados individualmente. Curvas, colisões e terreno irregular ainda podem produzir deslizamento.

## Verificação

Execute `node ferramentas/locomocao.cjs` e `node ferramentas/movimento.cjs` em proto3d. O primeiro testa seis ciclos em linha reta a 30, 60 e 120 Hz, incluindo estabilidade da mão de apoio nos ciclos de frente e imobilidade durante a recuperação com um braço.

Amplitude vertical da pelve em quatro segundos a 60 Hz, descartando o primeiro segundo, com o mesmo percurso antes e depois da revisão de 024626d.

| Movimento | Antes | Depois |
|---|---:|---:|
| Caminhada a 1,25 m/s | 4,6 cm | 3,6 cm |
| Corrida a 2,8 m/s | 20,5 cm | 7,7 cm |

Essas medidas descrevem o modelo no teste. A validação em multidões e a medição de desempenho em celular continuam pendentes.
