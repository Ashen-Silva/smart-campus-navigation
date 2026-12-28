const test = require('node:test');
const assert = require('node:assert/strict');
const loadGraph = require('./graph-helper.cjs');

test('named destinations are connected', () => {
  const { graph, places, paths } = loadGraph();
  assert.equal(graph.nodes.size, places.length, 'duplicate place ID');
  assert.equal(graph.edges.length, 2 * paths.length, 'missing endpoint');
  const ids = places.filter(p => p.name.trim()).map(p => p.id);
  const missing = [];
  let pairs = 0;
  for (const [i, a] of ids.entries()) {
    for (const b of ids.slice(i + 1)) {
      pairs++;
      if (!graph.dijkstra(a, b, false)) missing.push([a, b]);
    }
  }
  console.log({ pairs, missing: missing.length });
  assert.deepEqual(missing, []);
});