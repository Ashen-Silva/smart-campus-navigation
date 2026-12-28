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
test('verified mode detours around stairs', () => {
  const { CampusGraph, CampusNode, CampusEdge } = loadGraph();
  const g = new CampusGraph();
  for (const id of ['A', 'B', 'C']) g.addNode(new CampusNode(id, id, 0, 0));
  g.addEdge(new CampusEdge('A', 'B', 10, false, null, 'stairs'));
  g.addEdge(new CampusEdge('A', 'C', 8, true, null, 'verified'));
  g.addEdge(new CampusEdge('C', 'B', 7, true, null, 'verified'));
  assert.equal(g.dijkstra('A', 'B', false).totalDistance, 10);
  assert.equal(g.dijkstra('A', 'B', true).totalDistance, 15);
});

test('verified mode rejects an unknown path', () => {
  const { CampusGraph, CampusNode, CampusEdge } = loadGraph();
  const g = new CampusGraph();
  for (const id of ['A', 'B']) g.addNode(new CampusNode(id, id, 0, 0));
  g.addEdge(new CampusEdge('A', 'B', 10, false, null, 'unknown'));
  assert.equal(g.dijkstra('A', 'B', true), null);
});

test('every edge matches its reverse', () => {
  const { graph } = loadGraph();
  for (const e of graph.edges) {
    assert.ok(graph.getNeighbours(e.to).some(r =>
      r.to === e.from && r.access === e.access && r.distance === e.distance));
  }
});
