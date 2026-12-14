# Agincourt na câmera superior

| França | Inglaterra |
| --- | --- |
| ![Flores de lis](frances.png) | ![Cruz e faixa](ingles.png) |

Capturas do WebGL ampliadas para inspeção (360 pixels por metro). Os personagens ao redor pertencem à formação. O limite normal da câmera é 60, onde os pequenos bordados se fundem em manchas de cor.

Para conferir cada etapa, inicie o jogo no cenário da Guerra dos Cem Anos, escolha o lado a examinar e comece uma batalha de teste. Use o console na página do jogo para ativar a galeria de desenvolvimento. Recarregue a página depois do teste.

```js
__hoste.post({t:'gallery', x:0, y:240})
Object.assign(__hoste.cam, {x:0, y:240, z:360})
```

1. Em 46da5e6, compare o perfil frontal das viseiras e a faixa inglesa.
2. Em 586c185, compare a gola e o contraste entre os tecidos.
3. Na versão final, confira os discos, os emblemas e os pés em movimento. Para o passo, use a segunda linha da galeria com `Object.assign(__hoste.cam,{x:0,y:244,z:180})`. Volte para `__hoste.cam.z=60` para avaliar a escala de jogo.

As peças são geradas no carregamento em js/agincourt.js. O shader em js/gfx.js escolhe a região do atlas pela chave da facção. Os pontos de articulação, a simulação e a câmera do jogo permanecem os mesmos.
