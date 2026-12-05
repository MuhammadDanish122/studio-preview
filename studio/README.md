# Studio: 36 agent products (local)

Open `index.html` in Chrome (double-click), or run `python3 -m http.server` in `/workspace/agent-products` and go to http://localhost:8000/studio/.

- `index.html` + `hall.js` + `catalog-data.js`: the catalog as one Three.js scene. A cascade of glass documents opens the page, then scrolling flies the camera down a gallery of 36 agent monoliths (damped spline camera, pointer parallax, hover a card to light its monolith). Filters, search and links work as normal HTML.
- 32 agent dashboards, one folder each, built from `data.js` by `_build.py`. The 4 original products (Pennyleak, Cited, Front Desk, Relay) are linked, not copied.
- `shared/studio.css`, `shared/engine.js`, `shared/bg3d.js`: the shared dashboard. Glass panels over a live 3D layer in each agent's colour; a scan sweep runs while the agent works and a soft pulse marks approval. Approving only marks the draft approved in this browser; nothing is sent.
- `vendor/three.min.js`: Three.js r170 (MIT), local. No CDN, no backend, no API keys.
- `prefers-reduced-motion`: one still 3D frame, no camera flight, no animation.
- Screenshot URL params on dashboards: `?auto=0`, `&prerun=1,2`, `&approve=2`, `&scroll=110`.
- `screens/v3-*.png`: current screenshots (v2 and older kept beside them) at 1440×900. Older shots are kept beside them.

All companies, people and figures are fictional. Docket and Adjust are not legal, tax or insurance advice; Screen uses job-related criteria only.
