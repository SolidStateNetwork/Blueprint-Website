---
name: higgsfield-web-assets
description: "Credit-guarded workflow for generating, editing, layering, and optimizing website visuals with Higgsfield MCP or CLI and Nano Banana 3."
license: MIT
invocation: user
---

# Higgsfield & Nano Banana 3 Web Asset Pipeline (`higgsfield-web-assets`)

Load this skill before calling Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) or Higgsfield CLI to generate, edit, upscale, or animate any website visual. Do not load for pure CSS/SVG code edits that spend zero credits.

## 1. Mandatory Credit-Protection Sequence

1. **Zero-Credit Planning First:** Read `docs/BRIEF.md` and `DESIGN.md`. Populate the shotlist table in `docs/BRIEF.md` with exact brand HEX colors from `DESIGN.md`, font names, aspect ratios (`16:9` hero, `4:3` feature, `1:1` product, `9:16` vertical), target format, and estimated credit cost.
2. **Explicit Approval Gate:** Present the planned shotlist and total estimated credits to the user in German. Wait for explicit approval before invoking any credit-spending generation tool.
3. **Low-Res Concepts First (`1K` or `2K`):**
   - Check available credit balance before starting generation jobs.
   - Use **Nano Banana 3** with `Thinking: Medium` (default) or `High` for complex multi-object compositions.
   - Request `Format: PNG` or `WEBP` with `Background: Transparent` for cutouts and foreground layers, and `Format: SVG` for crisp flat marks.
4. **Targeted Single-Object Edits:** Refine existing winners via single-object edits with exact HEX codes rather than regenerating entire scenes.
5. **Layer Splitting, Upscaling & Video (Approved Winners Only):** Only upscale approved winners to `4K`/`8K` or animate an approved still frame into video.

## 2. Static Performance, LCP & Provenance

- **CLS-Safe Media (`src/components/media_stage.blood`):** Store static assets in `public/media/` and render single images, stacked Nano Banana 3 transparent layers, or poster-backed videos through `render_media_image`, `render_media_layers`, or `render_media_video` with explicit `width`, `height`, and descriptive `alt` text.
- **LCP & Motion Hygiene:** Pass `priority: true` (`loading="eager"`, `fetchpriority="high"`) strictly on the single primary above-the-fold hero visual; keep below-the-fold media lazy-loaded. Always provide `poster_src` so `prefers-reduced-motion: reduce` displays a static frame.
- **Verified Manifest (`assets/manifest.json`):** Log every generated or edited asset (`id`, `slot`, `model`, `prompt`, `references`, `format`, `background`, `resolution`, `credits`, `outputPath`, `createdAt`) and keep `totalCreditsSpent` equal to the exact sum of logged `credits` (enforced by `./ssn verify-lexicon`). Never commit API keys, session tokens, or `.higgsfield/` files.
