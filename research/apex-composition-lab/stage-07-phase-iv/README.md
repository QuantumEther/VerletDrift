# APEX Stage 07 · Phase IV

Open [the dashboard](index.html) to find the synthesizer, experiments and importable graphs. The [technical report](report.html) links the contracts, regressions, numerical results and remaining work.

The research ZIP uses a repository-shaped directory tree. Open its root **index.html** after extraction. If your browser blocks local files, serve the extracted root with `python3 -m http.server 3996 --bind 127.0.0.1`, then open http://127.0.0.1:3996/. The standalone labs run from the ZIP. Native links open the deployed application. To run tests against the native application, use a complete checkout with Node, Playwright and Chromium. Set `NODE_PATH` if Playwright is installed outside the checkout.

The generated audio files have labelled provenance. Historical engine and private instrument samples are loaded through the normal library or the appropriate native picker. The experiments use explicit opt-in routes.
