// junta eras.js + sim.js num módulo para rodar a simulação no Node (sem tela)
const fs = require('fs'), path = require('path'); const dir = path.join(__dirname, '..', 'js') + '/';
fs.writeFileSync(path.join(__dirname, '_simbundle.js'), fs.readFileSync(dir + 'eras.js', 'utf8') + '\n' + fs.readFileSync(dir + 'sim.js', 'utf8') + '\nmodule.exports={createSim};');
module.exports = require(path.join(__dirname, '_simbundle.js'));
