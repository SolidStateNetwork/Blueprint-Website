---
name: higgsfield-web-assets
description: Credit-guarded workflow for generating, editing, layering, and optimizing website visuals with Higgsfield MCP or CLI and Nano Banana 3.
---

# Higgsfield & Nano Banana 3 Web Asset Pipeline

Load this skill before calling Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`) or `@higgsfield/cli` for any website asset.

## 1. Mandatory Credit-Protection Sequence

1. **Zero-Credit Planning First:** Read `docs/BRIEF.md` and `DESIGN.md`. Fill out the shotlist table in `docs/BRIEF.md` with exact brand HEX colors, font names, aspect ratios (`16:9` hero, `4:3` feature, `1:1` product, `9:16` vertical), format, and estimated credit cost.
2. **Explicit Approval Gate:** Present the shotlist and total estimated credits to the user in German. Wait for an explicit "go" before invoking any Higgsfield generation tool.
3. **Low-Res Concepts First (`1K` or `2K`):**
   - Check Higgsfield credit balance before starting.
   - Use **Nano Banana 3** with `Thinking: Medium` (default) or `High` for complex compositions.
   - For product cutouts, floating UI props, or parallax layers: set `Format: PNG` or `WEBP` and `Background: Transparent`.
   - For crisp logos, icons, or flat illustrations: request `Format: SVG`.
   - Pass up to 14 client reference images (`References`) to keep products, characters, and lighting consistent across every section.
4. **Targeted Edits Instead of Full Re-Runs:**
   - When the user asks to tweak a single object, color, shadow, or text line, pass the existing image as a reference and request a targeted Nano Banana 3 single-object edit (specify exact HEX codes and font names).
5. **Layer Splitting & Animation (Winners Only):**
   - Split approved hero scenes into 3-6 transparent layers (background + foreground objects) for scroll-driven parallax or React 19 interactive showcases.
   - Only upscale approved winners to `4K`/`8K` or pass an approved still as the start frame into a Higgsfield video model.

## 2. Web Integration & Provenance

- Save source images in `src/assets/` so Astro's `astro:assets` optimizes them into responsive AVIF/WEBP during `npm run build`, or place verified web-ready media in `public/media/`.
- Record every generated or edited asset in `assets/manifest.json` with:
  `id`, `slot`, `model`, `prompt`, `references`, `format`, `background`, `resolution`, `credits`, `outputPath`, and `createdAt`.
- Never commit Higgsfield API keys, session tokens, or `.higgsfield/` files.
