// Server-only. The pilot catalog has 20 fixed Momento slots, not streaming service IDs.
const catalogSize = 20;
function picks(person) {
  const {consented, version, slots} = person.musicAffinity ?? {};
  if (consented !== true || version !== 1 || !Array.isArray(slots) || slots.length > catalogSize) return new Set();
  const unique = new Set(slots);
  if (unique.size !== slots.length) return new Set();
  for (const slot of unique) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= catalogSize) return new Set();
  }
  return unique;
}

// Keep exactly the people selected by the fair, maximum-size matching.
// Only change partners when this strictly improves the total shared-title count.
export function preferSharedMusic(left, right, graph, owner) {
  const n = owner.size;
  if (n < 2) return owner;
  const rows = [...owner.values()].sort((a,b) => a-b);
  const cols = [...owner.keys()].sort((a,b) => a-b);
  const theirPicks = cols.map(j => picks(right[j]));
  // Even one forbidden edge would cost more than any feasible assignment.
  const forbidden = n * catalogSize + 1;
  const costs = rows.map(i => {
    const allowed = new Set(graph[i]), mine = picks(left[i]);
    return cols.map((j,k) => {
      if (!allowed.has(j)) return forbidden;
      let cost = catalogSize;
      for (const slot of theirPicks[k]) if (mine.has(slot)) cost--;
      return cost;
    });
  });
  const original = cols.reduce((sum,j,k) => sum + costs[rows.indexOf(owner.get(j))][k], 0);
  if (costs.every(row => row.every(c => c >= catalogSize))) return owner;

  // Hungarian assignment. Arrays use 1-based indices; column zero roots each
  // augmenting path. Stable roster order resolves ties independently of SQL order.
  const zeros = () => Array(n+1).fill(0);
  const u = zeros(), v = zeros(), assigned = zeros(), predecessor = zeros();
  for (let i = 1; i <= n; i++) {
    assigned[0] = i;
    let j = 0;
    const visited = new Set(), slack = Array(n+1).fill(Infinity);
    do {
      visited.add(j);
      const row = assigned[j];
      let delta = Infinity, next = 0;
      for (let k = 1; k <= n; k++) {
        if (visited.has(k)) continue;
        const reduced = costs[row-1][k-1] - u[row] - v[k];
        if (reduced < slack[k]) {
          slack[k] = reduced;
          predecessor[k] = j;
        }
        if (slack[k] < delta) { delta = slack[k]; next = k; }
      }
      for (let k = 0; k <= n; k++) {
        if (visited.has(k)) { u[assigned[k]] += delta; v[k] -= delta; }
        else slack[k] -= delta;
      }
      j = next;
    } while (assigned[j] !== 0);
    do {
      const previous = predecessor[j];
      assigned[j] = assigned[previous];
      j = previous;
    } while (j !== 0);
  }
  const total = cols.reduce((sum,_,k) => sum + costs[assigned[k+1]-1][k], 0);
  if (total >= original) return owner;
  return new Map(cols.map((j,k) => [j,rows[assigned[k+1]-1]]));
}
