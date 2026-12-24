# Hoste 3D • Ordem de trabalho

Base preservada em `hoste-m1-base-21a2d45`. Cada item aberto inclui validar o que já existe. Trabalhar em mudanças pequenas e conferir o branch compartilhado antes de publicar.

## M1 • Medir e reproduzir
- [x] 00. Preservar a revisão e reunir os 24 testes em um comando.
- [ ] 01. Registrar semente, entradas e tempos por sistema. Separar erro HTTP 503 de falha WebGL e tela preta.
- [ ] 02. Separar estado, decisão, física e desenho. Garantir passo fixo e reprodução do mesmo duelo com FPS diferentes.
- [ ] 03. Laboratório. Esqueleto e ângulos disponíveis. Centro de massa corporal estimado, contato da sola, trajetória da ponta e desvio das mãos disponíveis. Validar em duelos. Os três golpes usam CLIPS em ciclos de 2 s, sem oponente. O traço laranja mostra os últimos 0,42 s. Antes e após comparam o esqueleto original e a pose visual final.

## M2 • Um corpo convincente
- [ ] 04. Conferir proporções e pivôs de frente, lado e costas com as referências de 1415.
- [ ] 05. Testar limites combinados de escápula, ombro, cotovelo e punho. Detectar inversões quadro a quadro.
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
