const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
module.exports = function loadGraph() {
  const context = vm.createContext({ window: {}, console });
  for (const name of ['CampusData', 'CampusNode', 'CampusEdge', 'CampusGraph', 'MapManager']) {
    const file = path.join(__dirname, '..', 'js', name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  return vm.runInContext(`
    (() => {
      const manager = Object.create(MapManager.prototype);
      manager.graph = new CampusGraph();
      manager._buildGraph();
      return { graph: manager.graph, places: window.campusPlaces,
               paths: window.campusPaths, buildings: window.campusBuildings, CampusGraph, CampusEdge, CampusNode };
    })()
  `, context);
};