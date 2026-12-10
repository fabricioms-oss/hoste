/* Hoste — nomes e textos da ficha de cada soldado.
   Os nomes seguem os padrões da época: prenomes mais comuns, sobrenomes por ofício, lugar, pai ou apelido,
   como aparecem nos registros de convocação (Medieval Soldier Database, 1369–1453). São gerados, não copiados:
   nenhum nome corresponde a uma pessoa real identificada. */
var HosteNomes = (function () {
  const EN = {
    m: [['John', 23], ['William', 14], ['Thomas', 9], ['Richard', 8], ['Robert', 7], ['Henry', 3], ['Walter', 3], ['Roger', 3], ['Nicholas', 3], ['Adam', 2], ['Hugh', 2], ['Geoffrey', 2],
      ['Simon', 2], ['Ralph', 2], ['Peter', 2], ['Stephen', 1], ['Gilbert', 1], ['Laurence', 1], ['Philip', 1], ['Edmund', 1], ['Alan', 1], ['Reginald', 1], ['Andrew', 1], ['Matthew', .5], ['James', .5], ['Ellis', .5]],
    occ: ['Smyth', 'Taillour', 'Wright', 'Carter', 'Cook', 'Bakere', 'Webbe', 'Walker', 'Fletcher', 'Bowyer', 'Turnour', 'Mason', 'Barker', 'Tanner', 'Glover', 'Thacker', 'Fissher', 'Milner', 'Shepherde', 'Hunte', 'Cartwright', 'Chapman', 'Draper', 'Skynner', 'Couper', 'Spenser'],
    place: ['Thornton', 'Ashby', 'Bradley', 'Holme', 'Fenton', 'Northwode', 'Brook', 'Grene', 'Hill', 'Bentley', 'Ashton', 'Clifton', 'Dalton', 'Halton', 'Marton', 'Sutton', 'Morton', 'Warton', 'Kirkby', 'Pole'],
    atte: ['atte Wode', 'atte Welle', 'atte Hulle', 'atte Brigge', 'atte Grene', 'atte Style', 'atte Mille'],
    patr: ['Johnson', 'Wilkynson', 'Dawson', 'Robynson', 'Thomson', 'Hobson', 'Watson', 'Richardson', 'Dicson', 'Hudson', 'Jakson', 'Wilson'],
    nick: ['Broun', 'Whyte', 'Long', 'Yonge', 'Litle', 'Kyng', 'Gode', 'Blak', 'Rede', 'Bonde', 'Grey', 'Swift'],
    welsh: ['Dafydd', 'Llywelyn', 'Hywel', 'Gruffydd', 'Ieuan', 'Madog', 'Rhys', 'Owain', 'Tudur', 'Cadwgan', 'Einion', 'Gwilym'],
    // lugares com o condado certo; Cheshire e Lancashire pesam mais, como entre os arqueiros de Henrique V
    towns: [['Macclesfield', 'Cheshire', 3], ['Knutsford', 'Cheshire', 2], ['Nantwich', 'Cheshire', 2], ['Chester', 'Cheshire', 3], ['Warrington', 'Lancashire', 2], ['Wigan', 'Lancashire', 2],
      ['Preston', 'Lancashire', 2], ['Lancaster', 'Lancashire', 2], ['Bolton', 'Lancashire', 1], ['Kendal', 'Westmorland', 1], ['Ludlow', 'Shropshire', 1], ['Shrewsbury', 'Shropshire', 1],
      ['Hereford', 'Herefordshire', 1], ['Leominster', 'Herefordshire', 1], ['Stafford', 'Staffordshire', 1], ['Derby', 'Derbyshire', 1], ['York', 'Yorkshire', 2], ['Pontefract', 'Yorkshire', 1],
      ['Canterbury', 'Kent', 1], ['Maidstone', 'Kent', 1], ['Norwich', 'Norfolk', 1], ['Ipswich', 'Suffolk', 1], ['Londres', 'Middlesex', 2], ['Winchester', 'Hampshire', 1],
      ['Southampton', 'Hampshire', 1], ['Gloucester', 'Gloucestershire', 1], ['Lincoln', 'Lincolnshire', 1], ['Leicester', 'Leicestershire', 1]],
    wales: ['Flint', 'Brecon', 'Monmouth', 'Carmarthen', 'Denbigh', 'Kidwelly'],
    knight: 'Sir', esq: 'escudeiro'
  };
  const FR = {
    m: [['Jean', 20], ['Guillaume', 10], ['Pierre', 8], ['Jacques', 4], ['Robert', 4], ['Thomas', 3], ['Colin', 3], ['Guillot', 2], ['Perrin', 2], ['Jacquet', 2], ['Raoul', 2], ['Simon', 2], ['Philippe', 2],
      ['Étienne', 2], ['Huguet', 1], ['Gilet', 1], ['Louis', 1], ['Charles', 1], ['Henri', 1], ['Mathieu', 1], ['Bertrand', 1], ['Regnault', 1], ['Thibault', 1], ['Enguerrand', .4], ['Baudouin', .4], ['Gauvain', .2]],
    sur: ['Le Fèvre', 'Le Clerc', 'Le Roux', 'Le Grant', 'Le Petit', 'Le Moine', 'Boulanger', 'Charpentier', 'Mercier', 'Tisserand', 'Pelletier', 'Barbier', 'Cordier', 'Morel', 'Martin', 'Bernard',
      'Durand', 'Lefranc', 'Dubois', 'Delamare', 'Dupont', 'de la Rue', 'Masson', 'Fournier', 'Le Vasseur', 'Caron', 'Leleu', 'Lecat', 'Le Sueur', 'Hardi', 'Le Boucher', 'Poissonnier'],
    places: [['Hesdin', 'Artois'], ['Montreuil', 'Artois'], ['Ardres', 'Artois'], ['Béthune', 'Artois'], ['Bapaume', 'Artois'], ['Lens', 'Artois'], ['Abbeville', 'Ponthieu'], ['Saint-Riquier', 'Ponthieu'],
      ['Gamaches', 'Picardia'], ['Airaines', 'Picardia'], ['Doullens', 'Picardia'], ['Picquigny', 'Picardia'], ['Beauquesne', 'Picardia'], ['Lucheux', 'Picardia'], ['Auxi', 'Picardia'], ['Frévent', 'Artois'],
      ['Fécamp', 'Normandia'], ['Caudebec', 'Normandia'], ['Lillebonne', 'Normandia'], ['Montivilliers', 'Normandia'], ['Arques', 'Normandia'], ['Aumale', 'Normandia'], ['Évreux', 'Normandia'],
      ['Vernon', 'Normandia'], ['Lisieux', 'Normandia'], ['Gisors', 'Normandia'], ['Senlis', 'Île-de-France'], ['Pontoise', 'Île-de-France'], ['Beauvais', 'Beauvaisis'], ['Laon', 'Laonnois']],
    knight: 'messire', esq: 'escudeiro'
  };
  const OCC = ['lavrador', 'lavrador', 'lavrador', 'lavrador', 'ferreiro', 'tecelão', 'carpinteiro', 'curtidor', 'moleiro', 'pastor', 'pedreiro', 'sapateiro', 'carroceiro', 'pescador', 'padeiro',
    'criado de casa senhorial', 'carvoeiro', 'tanoeiro', 'alfaiate', 'açougueiro'];
  function mul(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pick = (L, r) => L[(r() * L.length) | 0];
  function pickW(L, r) { let tot = 0; for (const e of L) tot += e[1]; let x = r() * tot; for (const e of L) { x -= e[1]; if (x <= 0) return e[0]; } return L[0][0]; }
  // um soldado: nome, título, lugar de origem, ofício
  function make(i, key, rank, orig, kitType, battleSeed) {
    const r = mul((i + 1) * 2654435761 ^ (battleSeed * 97)), fr = key === 'franceses', C = fr ? FR : EN;
    const noble = orig >= 4, knight = noble && (rank >= 3 || r() < .3);
    let nome, lugar, oficio = '', titulo = '';
    if (!fr && !noble && kitType === 1 && r() < .08) { // arqueiros galeses
      nome = pick(EN.welsh, r) + ' ap ' + pick(EN.welsh, r); lugar = pick(EN.wales, r) + ' (País de Gales)';
    } else if (fr) {
      const g = pickW(FR.m, r);
      const pl = pick(FR.places, r);
      if (noble) { nome = (knight ? 'messire ' : '') + g + (/^[AEIOUÉ]/.test(pl[0]) ? " d'" : ' de ') + pl[0]; lugar = pl[0] + ' (' + pl[1] + ')'; }
      else { nome = g + ' ' + pick(FR.sur, r); lugar = pl[0] + ' (' + pl[1] + ')'; }
    } else {
      const g = pickW(EN.m, r), k = r();
      const sn = noble ? pick(EN.place, r) : k < .35 ? pick(EN.occ, r) : k < .6 ? pick(EN.place, r) : k < .72 ? pick(EN.atte, r) : k < .87 ? pick(EN.patr, r) : pick(EN.nick, r);
      const tw = pickW(EN.towns.map(t => [t, t[2]]), r); nome = (knight ? 'Sir ' : '') + g + ' ' + sn; lugar = tw[0] + ' (' + tw[1] + ')';
    }
    if (noble) titulo = knight ? 'cavaleiro' : C.esq;
    else oficio = kitType === 1 && orig >= 2 && r() < .5 ? 'arqueiro de ofício' : pick(OCC, r);
    return { nome, lugar, oficio, titulo };
  }
  return { make };
})();
