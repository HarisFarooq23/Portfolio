# Haris Farooq's portfolio

A scroll-only 3D walk from the front of a GIKI hostel, up the stairs and into room 105.
Built with three.js, Lenis and Vite. The models are generated in code.

```
npm install
npm run dev
```

- `src/yard.js` hostel front
- `src/hall.js` stairs and corridor
- `src/room.js`, `src/bedroom.js` the desk and the rest of the room
- `src/books.js` the book carousel on the shelf
- `src/letter.js` the folding resume
- `src/screens.js`, `src/pages/` what the laptop shows
- `src/surface.js` materials: procedural noise baked to normal and roughness maps, light through thin things, rim light
- `src/render.js` how a frame is made: soft shadows, ambient occlusion, reflections, ACES, full-resolution refinement
- `src/main.js` camera path and scroll timeline

The earlier portfolio is on the `main` branch.
