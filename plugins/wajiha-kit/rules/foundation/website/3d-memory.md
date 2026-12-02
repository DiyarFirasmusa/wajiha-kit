---
paths:
  - 'src/**/*.lazy.tsx'
  - 'src/**/*.lazy.ts'
  - 'src/**/*3d*'
  - 'src/**/*scene*'
  - 'src/**/*canvas*'
  - '**/*.glb'
  - '**/*.gltf'
---

# 3D and memory

3D (three.js, React Three Fiber):
- Client only, in a `*.lazy.tsx` file loaded by `import()` after idle or when it scrolls into view.
- The box has a reserved `aspect-ratio`, and a still poster picture is what the visitor sees first.
- The poster stays (no canvas) with no WebGL, reduced motion, Save-Data, low device memory or a lost context
  (`webglcontextlost`). Never a blank box or an endless fallback.
- `<Canvas>` sets `frameloop` (`"demand"` unless it must animate) and a `dpr` range such as `[1, 2]`.
- In `useFrame`: no `setState`, no new vectors, matrices or colours. Change refs.
- Dispose the geometries, materials, textures and render targets you create yourself.
- Repeated shapes use instancing; keep textures at 2048 px or less and models small (a starting guess: 1-2 MB).

Memory (any page):
- An effect undoes what it did: listener, timer, observer, socket, request (`AbortSignal`), object URL.
- No cache at module level that only grows.
