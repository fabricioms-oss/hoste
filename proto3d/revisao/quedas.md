# Tropeço, queda e retomada

No [laboratório](../locomocao.html?modo=tropeco), use o seletor para comparar Tropeço e apoio, Queda e retomada e Queda com fadiga. Os cenários provocam o desequilíbrio e fixam a variação da animação para facilitar a comparação. A altura de obstáculo é simulada, sem objeto visível. Na batalha, a tentativa usa o terreno e o estado do personagem.

O personagem redireciona o passo em andamento ou avança com o pé de trás. Ao pousar, compara a qualidade do apoio com o desequilíbrio, a velocidade, a lama, a diferença de altura e a condição das pernas. Quedas diretas e perdas graves de equilíbrio podem pular a tentativa. A carga é uma aproximação por categoria de vestimenta.

O ajuste ao chão vale para quedas conscientes de frente e para levantar. As alturas mínimas representam os centros das articulações. A superfície visível da roupa e da armadura ainda pode se sobrepor ao chão. A postura é procedural, sem simulação de músculos ou colisão contínua de toda a malha.

Execute `node ferramentas/quedas.cjs` em proto3d. O teste percorre três cenários a 30, 60 e 120 Hz, confere as alturas de punhos, joelhos e tornozelos, verifica o retorno à posição de pé e compara o tempo da fase de levantar. A espera no chão é contabilizada separadamente pelo motor.
