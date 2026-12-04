# Hero room render

Source of `public/scan/room.webp`, the living room shown in the phone on the landing page and the capture screen.
It is a three.js scene rendered once in headless Chromium; `render.cjs` also prints the projected bounding boxes
that `src/components/landing/CameraView.tsx` uses for the detection frames.

    npm i --no-save three@0.170.0
    python3 -m http.server 8765 --bind 127.0.0.1 &   # from this folder
    node render.cjs 1080 1800 room.png               # then convert to webp
