# Prince Kumar — 3D portfolio

A scroll-driven portfolio around one bacterium built entirely in code (React Three Fiber, no 3D model files).

- **Scroll** moves a microscope camera: a wide shot, then each timeline sticker on the cell, then a dive through the membrane to ride along the chromosome for the projects, then back out to the face and a wide closing shot.
- **Cursor**: the eyes follow it (and cross when it comes close), the membrane dents under it, the pili bristle, stickers light up; click a sticker to jump to its entry, click the body to squish it.
- **Scroll speed** makes the flagella beat faster and the cell lean into the motion.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Where things live

| What | Where |
| --- | --- |
| All text, timeline, projects, awards | `src/data/content.ts` |
| Sticker position on the cell | `sticker.x` / `sticker.theta` in `content.ts` |
| The bacterium and its interactions | `src/scene/Bacterium.tsx` |
| Camera shots and transitions | `src/scene/CameraRig.tsx` |
| Scroll → camera stop mapping | `src/scroll.ts` |
| Depth of field, bloom | `src/scene/Post.tsx` |
| Page sections and styles | `src/ui/Sections.tsx`, `src/styles.css` |

## Credit

The scroll-as-camera idea (anchors on the page, a dwell curve between stops, auto-focus depth of field that follows the subject, orbit-around-focus mouse parallax, eyes that cross when the cursor comes close) is inspired by [sen-3d-resume](https://github.com/dayinji/sen-3d-resume) by Sen Zheng (MIT). No code, model, text or artwork from that project is used here; the scene, bacterium and every asset are original.
