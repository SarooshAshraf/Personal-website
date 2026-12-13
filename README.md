# Saroosh Ashraf

[Live website](https://sarooshashraf.com/) · A hand-built static portfolio with a luminance-based ASCII portrait, a change detection simulator and a particle swarm optimizer.

![Portfolio cover](site/edition/social.jpg)

## Run locally

From the repository root, run `python3 -m http.server 4137 --bind 127.0.0.1 --directory site` and visit http://127.0.0.1:4137/. No build step or runtime dependencies. Publish only the contents of `site/` from the domain root, with both directory indexes enabled. Keep the previous assets available during a release and switch HTML last.

## Verify

With Node.js, Playwright, axe-core and Chromium available, run `node tests/check.cjs` while the local server is running. Set `CHROMIUM_PATH` to use an existing Chromium executable. An optional first argument sets a different base URL, including its trailing slash.

The checks cover responsive layout, keyboard controls, native disclosures, JavaScript-free content, project interactions, accessibility and the legacy experience link. Automated checks only cover a subset of accessibility requirements.

## Content and credits

The portrait belongs to Saroosh Ashraf. The signature is decorative typography. Anton, Manrope, Mrs Saint Delafield and IBM Plex Mono are bundled locally under the accompanying SIL Open Font License files. The GitHub mark identifies the profile link.

The manufacturing example uses synthetic measurements. The optimization demo is a browser adaptation of the [MATLAB project](https://github.com/SarooshAshraf/Assignment_2_Advanced_Optimization) and uses a random initial population. Neither example discloses employer data.
