# Midnight Art Nouveau Tarot Artwork

Copyright (c) 2026 Morax

The original visual assets in the following locations are distributed under
the same MIT License as this repository:

- `assets/cards/`
- `assets/artwork/`
- `ui/src/art/` and the gallery thumbnails generated at build time

To the extent that copyright or related rights subsist in these assets, the
copyright holder grants the permissions stated in the repository's root
`LICENSE` file. The copyright notice and permission notice must be retained in
copies or substantial portions of the asset collection.

## Provenance

The artwork was created specifically for this project from project-authored
prompts, then normalized and framed by the deterministic scripts in
`scripts/art/`. No card image, scan, colorization, font artwork, or
other visual asset was downloaded from the web or copied from a third-party
tarot deck.

The deck uses general tarot names and traditional symbolic vocabulary as
descriptive subject matter. Its compositions, palette, frame, card back, and
rendered scenes are original to this asset set.

### Second edition (`midnight-art-nouveau-v2`)

The original v2 style board and the 76 unchanged faces were generated with
`gpt-image-2.5-sunburst` through the OpenAI Images API. The original faces
use the style board as a reference and the relevant card's `promptSpec` in
`src/tarot/canon/data/`.

For revision r3, OpenAI's built-in `image_gen` tool produced new illustrations
for The Star and The Moon, a new back and the original landscape in
`ui/src/art/`. The artwork record documents each prompt, source hash and
generation method in `assets/artwork/v2/provenance.json`. The published faces
and backs are identified by their hashes in `assets/cards/v2/manifest.json`.
The lossless masters are kept separately.

The project adds the arched frame, the rank and the suit emblem to each face
during post-processing. The back includes its own ornamental border. Rotating
one half around its central star ensures exact symmetry under a 180-degree
turn. Both sizes of the back use lossless WebP. The web build derives the
gallery thumbnails from the finished faces.

### First edition (`midnight-art-nouveau-v1`)

The first edition is retired and is no longer part of this asset collection. It
was created for this project with OpenAI's built-in `image_gen` tool. Its
artwork, sources, prompts and pipeline remain in the repository history and are
complete at commit `37e8a22`.

## No warranty

The artwork is provided "AS IS", without warranty of any kind, express or
implied, including but not limited to merchantability, fitness for a
particular purpose, and noninfringement.
