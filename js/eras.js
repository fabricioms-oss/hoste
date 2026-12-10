/* Hoste — dados de época, facções, equipamento e fontes.
   Usado pela página e pela simulação (worker). Valores com base no documento de pesquisa:
   https://claude.ai/artifact/CAUm66LSCfMj5BDBYGVNLJ */
var HOSTE_DATA = (function () {
  // Armas de mão: energia do golpe em joules (Williams 2003, via Devereaux), alcance em metros, tipo de dano, intervalo base entre golpes (s)
  var armas = {
    espada:      { nome: 'espada',          e: [60, 130],  alcance: 1.3, dano: 'corte',  cd: 1.3 },
    espada_curta:{ nome: 'espada curta',    e: [45, 100],  alcance: 1.1, dano: 'ponta',  cd: 1.2 },
    lanca:       { nome: 'lança',           e: [40, 90],   alcance: 2.3, dano: 'ponta',  cd: 1.4 },
    machado:     { nome: 'machado',         e: [70, 150],  alcance: 1.4, dano: 'corte',  cd: 1.6 },
    acha:        { nome: 'acha de armas',   e: [90, 200],  alcance: 1.8, dano: 'contundente', cd: 1.8 },
    maca:        { nome: 'maça',            e: [60, 120],  alcance: 1.2, dano: 'contundente', cd: 1.4 },
    malho:       { nome: 'malho',           e: [50, 110],  alcance: 1.1, dano: 'contundente', cd: 1.5 },
    lanca_montada:{nome: 'lança de cavaleiro', e: [150, 300], alcance: 2.8, dano: 'ponta', cd: 3.0 }
  };
  // Armas de tiro: energia na saída (J), alcance máximo (m), segundos entre tiros, munição
  var tiro = {
    arco_longo: { nome: 'arco longo', e: [90, 120],  alcance: 230, intervalo: [10, 12], municao: 60, proj: 'flecha' },
    arco_curto: { nome: 'arco curto', e: [55, 75],   alcance: 160, intervalo: [8, 10],  municao: 40, proj: 'flecha' },
    besta:      { nome: 'besta',      e: [120, 180], alcance: 200, intervalo: [25, 32], municao: 30, proj: 'virote' },
    dardo:      { nome: 'dardos',     e: [40, 80],   alcance: 25,  intervalo: [3, 5],   municao: 2,  proj: 'dardo' }
  };
  // Armadura por região. Limiar em J para cada tipo de dano; "absorve" = fração de golpe contundente que a armadura segura.
  // Fontes: Williams 2003 (gambeson 50–80 J, malha >130 J contra corte, 80–120 J contra flecha, aço 2 mm ~175 J contra flecha)
  var armaduras = [
    { nome: 'nenhuma',             corte: 0,   ponta: 0,   flecha: 0,   absorve: 0,   peso: 0 },
    { nome: 'acolchoado',          corte: 80,  ponta: 50,  flecha: 55,  absorve: .25, peso: 4 },
    { nome: 'malha sobre acolchoado', corte: 140, ponta: 110, flecha: 105, absorve: .3, peso: 12 },
    { nome: 'placa',               corte: 400, ponta: 220, flecha: 150, absorve: .5,  peso: 25 }
  ];
  var elmos = ['sem elmo', 'elmo aberto', 'elmo fechado'];
  var escudos = ['sem escudo', 'escudo pequeno', 'escudo grande'];

  // Perfis de origem dos indivíduos na Idade Média: faixas de força, destreza, experiência, qualidade da arma, qualidade da armadura, moral, idade
  var origensMedieval = [
    { nome: 'Camponeses', forca: [.3, .6], destreza: [.2, .5], exp: [0, .15], qarma: [.1, .35], qarm: [0, .25], moral: [.3, .55], idade: [16, 45] },
    { nome: 'Milícia',    forca: [.4, .65], destreza: [.3, .55], exp: [.1, .3], qarma: [.3, .5], qarm: [.15, .35], moral: [.45, .65], idade: [18, 45] },
    { nome: 'Soldados profissionais', forca: [.5, .75], destreza: [.45, .7], exp: [.3, .6], qarma: [.5, .7], qarm: [.4, .6], moral: [.55, .75], idade: [20, 42] },
    { nome: 'Veteranos',  forca: [.55, .85], destreza: [.55, .8], exp: [.6, .85], qarma: [.6, .85], qarm: [.55, .8], moral: [.65, .85], idade: [26, 50] },
    { nome: 'Nobres',     forca: [.6, .9], destreza: [.6, .85], exp: [.6, .95], qarma: [.8, 1], qarm: [.8, 1], moral: [.7, .95], idade: [18, 50] }
  ];

  var faccoes = {
    ingleses: {
      nome: 'Ingleses', cor: [196, 40, 44], doutrina: 'defensiva',
      cultura: { perseguir: .35, piedade: .4, resgate: .8, brutalidade: .5 },
      origens: origensMedieval,
      unidades: [
        { id: 'arq', nome: 'Arqueiros', tipo: 'tiro', parte: 5 / 6, regimentos: 4, arma: 'malho', tiro: 'arco_longo',
          elmo: 1, tronco: 1, membros: 0, escudo: 0, cavalo: 0, origem: [.05, .2, .6, .15, 0], linha: 0, flanco: true, estacas: true },
        { id: 'maa', nome: 'Homens de armas', tipo: 'infantaria', parte: 1 / 6, regimentos: 3, arma: 'acha',
          elmo: 2, tronco: 3, membros: 3, escudo: 0, cavalo: 0, origem: [0, 0, .15, .45, .4], linha: 0 }
      ]
    },
    franceses: {
      nome: 'Franceses', cor: [40, 92, 200], doutrina: 'ofensiva',
      cultura: { perseguir: .5, piedade: .3, resgate: .9, brutalidade: .4 },
      origens: origensMedieval,
      unidades: [
        { id: 'maa', nome: 'Homens de armas a pé', tipo: 'infantaria', parte: .58, regimentos: 4, arma: 'acha',
          elmo: 2, tronco: 3, membros: 3, escudo: 0, cavalo: 0, origem: [0, .05, .25, .4, .3], linha: 0 },
        { id: 'cav', nome: 'Cavaleiros', tipo: 'cavalaria', parte: .12, regimentos: 2, arma: 'lanca_montada', arma2: 'espada',
          elmo: 2, tronco: 3, membros: 3, escudo: 0, cavalo: 1, armaduraCavalo: 1, origem: [0, 0, .1, .4, .5], linha: 0, flanco: true },
        { id: 'bst', nome: 'Besteiros', tipo: 'tiro', parte: .08, regimentos: 1, arma: 'espada_curta', tiro: 'besta',
          elmo: 1, tronco: 2, membros: 1, escudo: 1, cavalo: 0, origem: [.1, .3, .5, .1, 0], linha: 1 },
        { id: 'arq', nome: 'Arqueiros', tipo: 'tiro', parte: .22, regimentos: 2, arma: 'espada_curta', tiro: 'arco_curto',
          elmo: 1, tronco: 1, membros: 0, escudo: 0, cavalo: 0, origem: [.15, .35, .45, .05, 0], linha: 1 }
      ]
    }
  };

  // Regiões: perfil do terreno e do clima
  var regioes = {
    norte_franca: {
      nome: 'Norte da França, outono', relevo: 5, bosquesFlanco: true, afunila: .35, bosquesSoltos: 3,
      rioChance: .15, arado: true, chuva: .6, neblina: .2, vento: .35, cor: 'verde úmido'
    }
  };

  var DOC = 'https://claude.ai/artifact/CAUm66LSCfMj5BDBYGVNLJ';
  var epocas = [
    {
      id: 'grecia', nome: 'Grécia clássica', periodo: 'cerca de 500 a 338 a.C.',
      confrontos: [{ id: 'esparta', nome: 'Esparta contra coalizão grega', status: 'Etapa 3' }],
      ficha: []
    },
    {
      id: 'roma', nome: 'Roma', periodo: 'cerca de 200 a.C. a 200 d.C.',
      confrontos: [{ id: 'gauleses', nome: 'Romanos contra gauleses', status: 'Etapa 3' }],
      ficha: []
    },
    {
      id: 'medieval', nome: 'Idade Média', periodo: 'cerca de 1000 a 1500',
      confrontos: [
        { id: 'cem_anos', nome: 'Ingleses contra franceses', periodo: 'Guerra dos Cem Anos, 1337–1453', a: 'ingleses', b: 'franceses',
          razao: [1, 1.6], regiao: 'norte_franca', status: 'Prévia', saude: { ingleses: { parte: .12, doenca: 'disenteria' } },
          nota: 'Proporções de Agincourt: ingleses com cerca de 5/6 de arqueiros; franceses com cerca de 58% de homens de armas a pé, 12% montados nas alas e 30% de arqueiros e besteiros (plano de batalha francês; Waurin; Curry, 2005).' },
        { id: 'hastings', nome: 'Normandos contra saxões', status: 'Etapa 2' }
      ],
      ficha: [
        ['Ferimentos', 'Golpe de frente acerta mais cabeça e braços; de trás, nuca, costas e pernas. Com escudo grande sobram cabeça e pernas (Visby, 1361). Vários atacantes juntos derrubam a defesa; pancada no elmo atordoa ou apaga sem sangrar (Towton, 1461).'],
        ['Perda de sangue', 'Até 15%: quase normal; 15 a 30%: ansioso; 30 a 40%: confuso; acima de 40%: apagado (classes de choque hemorrágico do ATLS).'],
        ['Rendição e resgate', 'Quem se rende vira prisioneiro de um homem, que o leva para trás. Nobres e homens bem armados valem resgate; os demais costumam ser mortos. Em Agincourt, com medo de novo ataque, Henrique V mandou matar os prisioneiros.'],
        ['Doença', 'Depois do cerco de Harfleur a disenteria atingiu o exército inglês (Curry, 2005). No jogo, cerca de 1 em cada 8 ingleses começa doente: menos fôlego e força.'],
        ['Nomes', 'Gerados com os padrões da época: prenomes mais comuns e sobrenomes por ofício, lugar, pai ou apelido, como nos registros de convocação (Medieval Soldier Database, 1369–1453).'],
        ['Velocidade', 'Infantaria em forma anda a cerca de 1,3 m/s; cavalaria só galopa nos últimos 50 m (Vegécio; regulamento de cavalaria de 1904).'],
        ['Corpo a corpo', 'As linhas ficam fora do alcance e cada homem entra para golpear e sai; cerca de um quarto é agressivo (Sabin, 2000).'],
        ['Armadura', 'Golpe de espada leva de 60 a 130 J; malha sobre acolchoado aguenta mais de 130 J de corte; placa só cede nas brechas (Williams, 2003).'],
        ['Flechas', 'Arco longo sai com 90 a 120 J e perde cerca de 10% a cada 100 m; 5 a 6 tiros por minuto e 60 flechas por arqueiro.'],
        ['Cansaço', 'Andar de armadura custa 2,1 a 2,3 vezes mais energia (Askew e colegas, 2012).'],
        ['Ferimentos', 'Com escudo, mais golpes nas pernas; sem elmo, na cabeça; quem cai é golpeado (valas de Visby e Towton).'],
        ['Baixas', 'O vencedor perdia de 3% a 10%; o perdedor muito mais, sobretudo na fuga (Krentz, 1985; Sabin, 2000).'],
        ['Comando', 'Ordens por trombeta perto do general e por mensageiro longe dele; o barulho abafa a voz (Vegécio; Lívio).'],
        ['Estacas', 'Cada arqueiro inglês fincava uma estaca afiada à frente da linha ao começar a batalha; cavalos que investem contra elas caem ou recusam (Gesta Henrici Quinti; Monstrelet).'],
        ['Terreno', 'Em Agincourt o campo afunilava entre bosques e a chuva fez lama: homens de armadura caíam empurrados pelos de trás (National Archives, Agincourt). Andar na lama custa até 2 vezes mais energia na mesma velocidade (equação de Pandolf; Soule e Goldman, 1972).'],
        ['Aperto', 'Cada homem tem corpo: quem vem atrás empurra, e a força passa de fileira em fileira. Apertado, o homem não ergue a arma nem apara; empurrado, cai; quem cai é pisoteado e, sob outros corpos, morre sem ar. Monstrelet: os franceses estavam tão juntos que só a primeira fileira conseguia golpear. Gesta Henrici Quinti: os vivos caíam sobre os mortos e outros sobre eles, e as pilhas passaram da altura de um homem nos três pontos onde estavam os estandartes ingleses.'],
        ['Linha de tiro', 'A besta atira reto e não passa por cima dos próprios homens; o arco atira por cima, às cegas. Em Agincourt os arqueiros e besteiros franceses ficaram atrás dos homens de armas e quase não atiraram (Monstrelet nunca diz que atiraram).'],
        ['Carga fracassada', 'Dos cerca de 800 cavaleiros de Clignet de Brabant que atacaram os arqueiros, uns 140 voltaram; cavalos feridos dispararam para dentro da própria vanguarda (Monstrelet). No jogo, com menos de um terço montado, a cavalaria volta para se refazer.']
      ]
    }
  ];

  return { armas: armas, tiro: tiro, armaduras: armaduras, elmos: elmos, escudos: escudos, faccoes: faccoes, regioes: regioes, epocas: epocas, DOC: DOC };
})();
