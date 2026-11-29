# City in Superposition — Design Specification

**Core Thesis:** *"Building Oneself" at 22* — an under-construction architectural city (**What I Build**: CV & Blog) with shimmering **Quantum Superposition future houses** (future skills not yet collapsed into reality), growing organically out of a luminous **Living Idea Cell Swarm** below (**What Builds Me**: Books, YouTube videos, Articles, and Hobbies).

---

## Locked Foundations

| Token | Value | Role |
| :--- | :--- | :--- |
| `--ink` | `#191719` | Primary dark void, crisp architectural ink outlines, body copy on paper |
| `--paper` | `#FFF8E9` | Lit architectural facades, Voronoi right-side glow, editorial drawers & cards |
| `--cobalt` | `#2146E8` | Shadow architectural facades, Voronoi left-side glow, primary accents & titles |
| `--yellow` | `#FFE347` | Lattice cranes, construction scaffolding highlights, active nodes, leader lines |
| `--pink` | `#FF4F9A` | Quantum superposition wireframe houses, hover/collapse accents, hobby cells |
| **Display Font** | `Medula One` | Tall condensed titles (`FRED KUIV`, `CITY IN SUPERPOSITION`, drawer headlines) |
| **Condensed UI** | `Sofia Sans Condensed` | Uppercase HUD labels, nav pills, timeline years, tags, zone markers |
| **Body Font** | `Sofia Sans` | Crisp editorial prose inside Warm Paper drawers & cards |
| **Framework** | **Astro** + **Three.js** | Static Content Collections + persistent 3D WebGL scene |

---

## Visual Reference Storyboard

All 6 North Star reference images live in `./images/`:

1. **Hero Sideview — City & Living Swarm** (`./images/05-hero-sideview-city-and-swarm.jpg`)
   - Default landing view: orthographic sideview of the cobalt/cream city + yellow cranes + two pink quantum superposition houses above, glowing curved Voronoi cellular underside in the middle, luminous idea cells with rising particle streams below.
2. **Underside Focus — Interactive Idea Swarm** (`./images/04-underside-swarm-interaction.jpg`)
   - Camera glides down to frame the Voronoi underside across the top 25%; glowing translucent cells (`BOOK`, `YOUTUBE`, `ARTICLE`, `HOBBY`) float below. Selecting a cell locks a circular reticle, shoots a glowing particle stream straight up into the city, and opens a crisp Warm Paper preview card.
3. **Macro Rooftop — Construction & Quantum Superposition** (`./images/02-macro-rooftop-superposition.jpg`)
   - Isometric close-up of finished `CV // 2024–2026` towers, exposed yellow scaffolding with lattice cranes hoisting glowing blocks, micro-bots climbing facades, and the shimmering pink wireframe superposition house (`[CLICK TO COLLAPSE]`).
4. **Isometric Floating City Island** (`./images/06-isometric-nanobot-island.jpg`)
   - Full isometric 3/4 view showing crisp black ink architectural linework, yellow cranes, pink superposition houses, and nanobot cubes rising into the foundation.
5. **Warm Paper Reading Drawer — CV & Blog** (`./images/01-drawer-cv-blog.jpg`)
   - Left half shows the dimmed 3D city with one highlighted cobalt tower connected by a dotted yellow leader line to a razor-sharp `#FFF8E9` Warm Paper editorial sheet on the right.
6. **Isometric Circuit / Elevation Reference** (`./images/03-isometric-circuit-reference.jpg`)
   - Reference for building proportions, double crane symmetry, and the `CITY / CORE / NANO` right-side depth rail + `2018 — 2022 — 2026 [NOW] — FUTURE` bottom time scrubber.

---

## 4-Milestone Build Roadmap

1. **Milestone 1 — The City & Superposition Look:** Modular 3D architectural city, crisp `#191719` ink outlines (`EdgesGeometry`), 2-tone `#FFF8E9`/`#2146E8` cel shader, yellow lattice cranes & scaffolding, custom GLSL pink quantum superposition houses, selective bloom, and minimal HUD shell.
2. **Milestone 2 — The Cellular Underside & Idea Swarm:** Curved glowing Voronoi cellular underside, custom GLSL translucent Fresnel idea cells with inner nuclei/wireframe cores, rising GPU particle streams, and circular reticle hover.
3. **Milestone 3 — Camera Choreography & Time Scrubber:** Smooth transitions between Sideview (`05`), Isometric Rooftop (`02`/`06`), and Underside Swarm (`04`), working `2018–FUTURE` Time Scrubber, hover-to-trace causality, and click-to-collapse superposition.
4. **Milestone 4 — Astro Content Collections & Warm Paper Drawers:** Real Markdown/JSON collections for CV, Blog, Links, and Hobbies powering the `01` and `04` Warm Paper editorial drawers with live dotted leader lines.
