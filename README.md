# Prince Kumar · Portfolio

https://princeportfolio2026.vercel.app/

This repository holds two versions of the site.

| Version | Where | Status |
| :-- | :-- | :-- |
| 3D microscope portfolio (React Three Fiber, a bacterium you scroll through) | `portfolio-3d/` | **live** |
| Ghibli-inspired static site | the repository root (`index.html`, `css/`, `js/`, `assets/`) | kept, not served |

`vercel.json` decides which one Vercel builds: it installs and builds `portfolio-3d/` and serves `portfolio-3d/dist`.

To bring the static site back, remove `installCommand`, `buildCommand` and `outputDirectory` from `vercel.json` (or redeploy the `classic-v1` tag), and Vercel serves the root again. Nothing else changes.
