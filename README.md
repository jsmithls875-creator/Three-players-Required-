# Three Players Required — The Invitation

A browser-based 3D fantasy-horror adventure prototype built with Three.js and Vite.

## Run locally
Install Node.js LTS, then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Controls
- Desktop: WASD or arrow keys to move; mouse to look; E to interact.
- Mobile: use the on-screen directional pad to move; drag the scene to look; tap INTERACT when it appears.

## Build
```bash
npm run build
```
The production site is generated in `dist/`.

## Publishing
GitHub Actions is configured to build and deploy the `dist/` folder to GitHub Pages when changes are pushed to `main`. The workflow is included in `.github/workflows/deploy.yml`.

## Prototype scope
The first scene uses original procedural geometry and placeholder lighting. Detailed character models, authored chapter dialogue, sound, save data, and expanded branching chapters are future milestones.
