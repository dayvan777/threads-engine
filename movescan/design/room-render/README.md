# Hero room render

Source of `public/scan/room.webp`, the living room shown in the phone on the landing page and the capture screen.
It is a three.js scene rendered once in headless Chromium; `render.cjs` also prints the projected bounding boxes
that `src/components/landing/CameraView.tsx` uses for the detection frames.

    npm i --no-save three@0.170.0
    python3 -m http.server 8765 --bind 127.0.0.1 &   # from this folder
    node render.cjs 1080 1800 room.png               # then convert to webp

Extra modes (query string as the 4th argument of `render.cjs`):

    node render.cjs 1080 1800 phone-mask.png "mode=mask"         # flat ID colours, red = 20·(i+1)
    node render.cjs 1920 1080 wide.png "cam=wide"                # public/scan/room-wide.webp
    node render.cjs 1920 1080 wide-mask.png "cam=wide&mode=mask"
    node render.cjs 600 600 item-sofa.png "mode=item&item=sofa"  # transparent cut-out → public/scan/items/

The masks are traced (OpenCV `findContours` + `approxPolyDP`) into `src/content/roomScene.ts`:
outline paths and boxes per object, used for the "AI paints the furniture" overlays.
