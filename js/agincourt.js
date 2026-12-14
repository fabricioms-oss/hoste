// Desenha uma vez nos espaços livres do atlas 1024 × 512.
// Coordenadas locais em pixels, frente do soldado para cima.
function atlasAgincourt(image) {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 512;
  const c = sheet.getContext('2d');
  c.drawImage(image, 0, 0);
  function path(d, fill, edge, width = 2) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
  }
  function steel(x, w) {
    const g = c.createLinearGradient(x, 0, x+w, 0);
    ['#383637','#898784','#e9e7df','#a3a4a1','#656566','#393939'].forEach((s,i)=>g.addColorStop(i/5,s));
    return g;
  }
  const ink = '#292529';
  function helmet(english) {
    c.save();
    c.translate(328, english ? 272 : 8);
    path('M13 76 Q12 18 72 11 Q132 18 131 76 Q132 145 72 150 Q12 145 13 76Z',steel(13,118),ink,4);
    path('M16 98 Q72 168 128 98 L126 111 Q72 176 18 111Z','#73412a',ink);
    path('M72 11 V139',null,'#eee8dc',3);
    path('M19 65 L30 28 L72 4 L114 28 L125 65 Q72 89 19 65Z',steel(18,108),ink,3);
    path('M72 5 L114 28 L120 50 L72 39Z','#302f3366');
    path('M28 41 L68 32 L68 41 L28 50Z M76 32 L116 41 L116 50 L76 41Z','#100e10','#dbd6cc',1);
    path('M72 5 V69',null,'#fff9eb',2);
    for(let i=0;i<6;i++){
      c.beginPath(); c.arc(39+i%3*9,53+Math.floor(i/3)*8,2,0,7); c.fillStyle=ink; c.fill();
    }
    if(english){
      const band='M12 74 C12 150 132 150 132 74 C132 54 12 54 12 74Z';
      path(band,null,ink,19);
      path(band,null,'#e8d9b9',15);
      c.setLineDash([14,14]); path(band,null,'#a22224',15); c.setLineDash([]);
    }
    c.restore();
  }
  helmet(false);
  helmet(true);
  function body(english) {
    c.save();
    c.translate(656, english ? 272 : 8);
    const cloth = new Path2D('M40 96 Q45 8 160 7 Q275 8 280 96 L252 149 Q160 184 68 149Z');
    c.save();
    c.clip(cloth);
    c.fillStyle = english ? '#eee2c7' : '#153c75';
    c.fillRect(0,0,320,180);
    if (english) {
      c.fillStyle = '#aa2426';
      c.fillRect(147,0,26,180);
      c.fillRect(32,96,256,17);
    }
    const lily = 'M0 18 Q-5 13 -2 6 C-22 10 -16 -17 -3 1 Q-4 -4 -6 -8 Q-5 -14 0 -20 Q5 -14 6 -8 L3 1 C16 -17 22 10 2 6 Q5 13 0 18Z M-9 2 H9 V6 H-9Z';
    const lion = 'M-14 -5 L-18 -9 L-14 -12 L-14 -16 L-10 -13 L-6 -15 L-5 -7 Q1 -6 8 -4 C22 -5 8 -12 7 -9 C1 -10 7 -17 15 -13 C23 -8 18 -2 13 -1 L15 8 L10 12 L5 12 L11 6 L6 3 L1 10 L-5 10 L1 3 L-9 2 L-15 12 H-21 L-15 4 L-12 0 L-23 -2 L-23 -6Z';
    for (const x of [107,213]) for (const y of [75,137]) {
      c.save(); c.translate(x,y); if(english) c.scale(.82,.85);
      path(english ? lion : lily,english ? '#992225' : '#f0c465',english ? '#9b642b' : '#926633',1);
      c.restore();
    }
    if (!english) {
      c.save(); c.translate(160,146); path(lily,'#f6cf7d','#986526',1); c.restore();
    }
    const shade = c.createLinearGradient(40,0,280,0);
    ['#120e16a0','#ffdfb40d','#23172866','#ffffff05','#1b0e1999'].forEach((s,i)=>shade.addColorStop(i/4,s));
    c.fillStyle = shade; c.fillRect(0,0,320,180);
    c.restore();
    c.lineWidth = 3; c.strokeStyle = ink; c.stroke(cloth);
    c.drawImage(image,0,0,256,104,0,14,320,130);
    if (english) for (const x of [87,233]) {
      c.save(); c.translate(x,72);
      path('M-21 0 A21 21 0 1 1 21 0 A21 21 0 1 1 -21 0',steel(-21,42),ink,3);
      for(const [a,b] of [[0,0],[15,0],[-15,0],[0,15],[0,-15]]){
        c.beginPath(); c.arc(a,b,a||b?1.8:5,0,7); c.fillStyle=ink; c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  body(false);
  body(true);
  // Sapato articulado, mantendo a posição do tornozelo do atlas original.
  c.save();
  c.translate(480, 264);
  path("M23 4 Q47 23 43 99 Q40 124 23 125 Q6 124 3 99 Q-1 23 23 4Z",steel(0,46),ink,3);
  for (const y of [28,43,58,73,88]) {
    const x = y < 40 ? 9 : 4;
    path("M"+x+" "+y+" Q23 "+(y-17)+" "+(46-x)+" "+y,null,ink,3);
  }
  path("M8 101 Q23 77 38 101 Q35 121 23 121 Q11 121 8 101Z","#46342b",ink);
  c.restore();
  return sheet;
}
