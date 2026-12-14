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
      const band='M12 74 C12 150 132 150 132 74 C132 13 12 13 12 74Z';
      path(band,null,ink,19);
      path(band,null,'#e8d9b9',15);
      c.setLineDash([14,14]); path(band,null,'#a22224',15); c.setLineDash([]);
    }
    c.restore();
  }
  helmet(false);
  helmet(true);
  return sheet;
}
