# Covers — *The Ferryman's Bargain*

Status: **concept drafts** (2026-11-04). Not yet approved by the author.

| File | Concept | Verdict |
|---|---|---|
| `drafts/concept-B2-feather.jpg` | Black swan feather inside a frost ring (the bargain mark on Lumi's wrist), violet night, gold type | **Recommended.** Strongest and readable as a thumbnail |
| `drafts/concept-B-feather.jpg` | First version of B | Superseded by B2 |
| `drafts/concept-A-swan.jpg` | Black swan with spread wings on the river | Rough; swan shape reads poorly; would need real artwork |
| `drafts/concept-C-river.jpg` | Boat on a black river through ice under auroras | Rough; composition unclear; would need real artwork |

All covers are **1600 × 2560 px** (KDP's recommended ebook size), drawn natively at 3200 × 5120 and downsampled, with no upscaling. Thumbnails (`*-thumb.jpg`, 200 × 320) are for checking legibility at Amazon search size.

## Provenance and rights
- Artwork: **generated procedurally by Python code written by Claude (AI)**, with no stock photos, no third-party art and no AI image model. Scripts: `tools/make_covers.py` and `tools/feather_b2.py` (re-run to edit).
- **KDP disclosure:** because an AI tool produced the image, disclose the cover as **AI-generated** when publishing (KDP counts content "created by an AI-based tool" as AI-generated).
- Fonts (in `fonts/`): Cinzel, Cinzel Decorative and Cormorant Garamond, all under the **SIL Open Font License 1.1** (licence files included), which allows commercial use on book covers.
- Research basis: general 2025–26 romantasy cover guidance (symbolic central object, dark brooding palette, glowing or shimmering effects for magic, ornate type). No competitor cover was copied.

## Re-render
```
python3 tools/feather_b2.py fonts drafts x
python3 tools/make_covers.py fonts drafts abc
```
