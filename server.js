const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Hardcoded Credentials ──
const USER_ID = 'ashutoshs_29052005';
const EMAIL_ID = 'as8256@srmist.edu.in';
const COLLEGE_ROLL_NUMBER = 'RA2311028020056';

// ── Middleware ──
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── POST /bfhl ──
app.post('/bfhl', (req, res) => {
  try {
    const { data } = req.body;
    const result = processData(Array.isArray(data) ? data : []);
    res.json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      ...result,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// ══════════════════════════════════════════════════════════════
//  CORE PROCESSING
// ══════════════════════════════════════════════════════════════

function processData(edges) {
  const invalidEntries = [];
  const duplicateEdgesSet = new Set();
  const seenEdges = new Set();
  const allNodes = new Set();
  const nodeOrder = []; // preserve insertion order for component ordering
  const parentOf = {};  // child → parent
  const childrenOf = {}; // parent → [children]

  // ── Step 1 — Validate, deduplicate, resolve multi-parent ──
  for (const raw of edges) {
    if (typeof raw !== 'string') {
      invalidEntries.push(String(raw));
      continue;
    }

    const trimmed = raw.trim();
    const match = trimmed.match(/^([A-Z])->([A-Z])$/);

    if (!match) {
      invalidEntries.push(raw);
      continue;
    }

    const [, X, Y] = match;

    // Self-loop → invalid
    if (X === Y) {
      invalidEntries.push(raw);
      continue;
    }

    // Duplicate detection
    const edgeKey = `${X}->${Y}`;
    if (seenEdges.has(edgeKey)) {
      duplicateEdgesSet.add(edgeKey);
      continue;
    }
    seenEdges.add(edgeKey);

    // Track all nodes (even if edge is discarded by multi-parent)
    if (!allNodes.has(X)) { allNodes.add(X); nodeOrder.push(X); }
    if (!allNodes.has(Y)) { allNodes.add(Y); nodeOrder.push(Y); }

    // Multi-parent resolution — first parent wins, others silently discarded
    if (parentOf[Y] !== undefined) {
      continue;
    }

    parentOf[Y] = X;
    if (!childrenOf[X]) childrenOf[X] = [];
    childrenOf[X].push(Y);
  }

  // ── Step 2 — Build undirected adjacency from resolved edges ──
  const undirAdj = {};
  for (const node of allNodes) undirAdj[node] = new Set();
  for (const parent of Object.keys(childrenOf)) {
    for (const child of childrenOf[parent]) {
      undirAdj[parent].add(child);
      undirAdj[child].add(parent);
    }
  }

  // ── Step 3 — Find connected components (insertion-order) ──
  const visited = new Set();
  const components = [];

  for (const node of nodeOrder) {
    if (visited.has(node)) continue;
    const comp = [];
    const queue = [node];
    visited.add(node);
    while (queue.length > 0) {
      const curr = queue.shift();
      comp.push(curr);
      for (const nb of undirAdj[curr]) {
        if (!visited.has(nb)) { visited.add(nb); queue.push(nb); }
      }
    }
    comp.sort(); // sort within component for consistent root selection
    components.push(comp);
  }

  // ── Step 4 — Process each component ──
  const allChildren = new Set(Object.keys(parentOf));
  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = null;
  let maxDepth = 0;

  for (const comp of components) {
    // Find roots — nodes that never appear as a child
    const roots = comp.filter((n) => !allChildren.has(n)).sort();
    const root = roots.length > 0 ? roots[0] : comp[0]; // comp[0] = lex smallest

    const hasCycle = detectCycle(comp, childrenOf);

    if (hasCycle) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
      totalCycles++;
    } else {
      const tree = {};
      tree[root] = buildTree(root, childrenOf);
      const depth = calcDepth(root, childrenOf);
      hierarchies.push({ root, tree, depth });
      totalTrees++;

      if (
        depth > maxDepth ||
        (depth === maxDepth && (largestTreeRoot === null || root < largestTreeRoot))
      ) {
        maxDepth = depth;
        largestTreeRoot = root;
      }
    }
  }

  return {
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: [...duplicateEdgesSet],
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot,
    },
  };
}

// ── Cycle Detection (DFS coloring) ──
function detectCycle(componentNodes, childrenOf) {
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = {};
  for (const n of componentNodes) color[n] = WHITE;

  function dfs(node) {
    color[node] = GRAY;
    for (const child of childrenOf[node] || []) {
      if (!(child in color)) continue;
      if (color[child] === GRAY) return true;
      if (color[child] === WHITE && dfs(child)) return true;
    }
    color[node] = BLACK;
    return false;
  }

  for (const n of componentNodes) {
    if (color[n] === WHITE && dfs(n)) return true;
  }
  return false;
}

// ── Build nested tree object ──
function buildTree(node, childrenOf) {
  const obj = {};
  for (const child of (childrenOf[node] || []).sort()) {
    obj[child] = buildTree(child, childrenOf);
  }
  return obj;
}

// ── Depth = nodes on longest root-to-leaf path ──
function calcDepth(node, childrenOf) {
  const children = childrenOf[node] || [];
  if (children.length === 0) return 1;
  let mx = 0;
  for (const c of children) mx = Math.max(mx, calcDepth(c, childrenOf));
  return 1 + mx;
}

// ── Start ──
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
