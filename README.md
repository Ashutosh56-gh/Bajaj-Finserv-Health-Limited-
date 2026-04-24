# BFHL Node Analyzer

A full-stack web application that analyzes directed graph edges, builds hierarchical trees, detects cycles, and validates input — all through a clean REST API and a modern dark-themed UI.

## Quick Start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For development with auto-reload:

```bash
npm run dev
```

## API Usage

### `POST /bfhl`

```bash
curl -X POST http://localhost:3000/bfhl \
  -H "Content-Type: application/json" \
  -d '{"data": ["A->B", "A->C", "B->D", "C->E", "E->F", "X->Y", "Y->Z", "Z->X", "P->Q", "Q->R", "G->H", "G->H", "G->I", "hello", "1->2", "A->"]}'
```

### Response

```json
{
  "user_id": "yourname_ddmmyyyy",
  "email_id": "youremail@srmist.edu.in",
  "college_roll_number": "RA2311028020056",
  "hierarchies": [
    { "root": "A", "tree": { "A": { "B": { "D": {} }, "C": { "E": { "F": {} } } } }, "depth": 4 },
    { "root": "X", "tree": {}, "has_cycle": true },
    { "root": "P", "tree": { "P": { "Q": { "R": {} } } }, "depth": 3 },
    { "root": "G", "tree": { "G": { "H": {}, "I": {} } }, "depth": 2 }
  ],
  "invalid_entries": ["hello", "1->2", "A->"],
  "duplicate_edges": ["G->H"],
  "summary": { "total_trees": 3, "total_cycles": 1, "largest_tree_root": "A" }
}
```

## Project Structure

```
.
├── server.js          # Express backend with all processing logic
├── public/
│   └── index.html     # Single-file frontend (HTML + CSS + JS)
├── package.json
├── .gitignore
└── README.md
```

## Frontend

Open the hosted URL in any browser. The UI provides:
- A textarea for entering JSON arrays or comma-separated edges
- ASCII tree rendering with box-drawing characters
- Cards for cycles, invalid entries, duplicates, and summary stats

## Deployment (Render / Railway)

1. Push this repo to GitHub.
2. Create a new Web Service on [Render](https://render.com) or [Railway](https://railway.app).
3. Connect your GitHub repository.
4. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
5. The `PORT` environment variable is read automatically.
