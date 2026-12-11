# Prince Kumar · Portfolio

Live: https://princeportfolio2026.vercel.app/

The 3D bacterium at the heart of the site was handcrafted in code by me on **11 December 2026**.

```
.
├── portfolio-3d/     the live site: a 3D microscope portfolio (React Three Fiber)
│   ├── src/          scene (bacterium, camera, effects), page sections, content
│   └── public/       résumé PDFs, project screenshots, robots.txt, sitemap.xml
├── classic/          the previous site: Ghibli-inspired static HTML (kept, not served)
├── vercel.json       which site Vercel builds and serves
└── README.md
```

## Which site is live

`vercel.json` builds `portfolio-3d/` and serves `portfolio-3d/dist`. Both sites live
on `main`; there is no separate branch.

| Site | Folder | Status |
| :-- | :-- | :-- |
| 3D microscope portfolio | `portfolio-3d/` | **live** |
| Ghibli-inspired static site | `classic/` | kept, inactive |

**To make the classic site live again**, edit `vercel.json`: delete `installCommand` and
`buildCommand`, and set `"outputDirectory": "classic"`. Push, and Vercel serves it. The
commit just before the 3D site arrived is also tagged `classic-v1`.

## Working on the 3D site

```bash
cd portfolio-3d
npm install
npm run dev      # http://localhost:5173
npm run build    # what Vercel runs
```

All text (timeline, projects, awards, links) is in `portfolio-3d/src/data/content.ts`.
