/* Runs the data and logic files as plain scripts, the way the page does:  const DR = require('./load.cjs')(['ui']) */
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
module.exports = extra => {
  globalThis.DR = globalThis.DR || {};
  for (const f of ['lessons-1', 'lessons-2', 'lessons-3', 'lessons-4', 'lessons-5', 'lessons-6', 'lessons-7', 'problems', 'bugs', 'engine', ...(extra || [])]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), { filename: f + '.js' });
  return globalThis.DR;
};
