---
name: social-media-content
description: Create, adapt, render, and package personal-brand social media content backed by Feishu/Lark Base. Use when discussing an idea for a social post, finalizing platform-specific copy, generating image/text assets, reading or updating the social content Base, or preparing manual publishing packages. MVP scope is Xiaohongshu image posts; future adapters may cover X, LinkedIn, Instagram, video, and automated publishing.
---

# Social Media Content

## Operating Model

Treat every post as one idea. Do not impose a fixed length, page count, or page structure before understanding the idea.

Keep the skill generic. Use platform adapters for platform-specific behavior. The current MVP adapter is `xiaohongshu`; do not rename core files, tables, or workflows around Xiaohongshu only.

Use Feishu/Lark Base as the system of record. The skill contains process logic and scripts; user data, brand profile, drafts, generated assets, and status live in Base.

## Workflow

1. Load workspace config from `social-media-content.config.json`.
2. Read `Brand Profile` before drafting or rendering.
3. Use the current conversation as the source of truth. Discuss only until the intent is clear enough.
4. When the user asks to finalize, stop asking structure questions and produce a finalized preview from the conversation.
5. Classify the post type as `viewpoint`, `longform`, `mixed`, or `undecided`.
6. Write or update one `Posts` record for the idea.
7. For MVP platform `xiaohongshu`, generate:
   - `Cover Text`
   - `Caption`
   - `Hashtags`
   - `Slides JSON` when the post needs multiple images
8. Render assets with `scripts/social-content.mjs render:xhs --record-id <rec_id>`.
9. Verify output locally, then upload/register assets in `Generated Assets` when requested or when the workflow calls for a complete package.

## Commands

Run commands from the workspace root.

```bash
npm run social -- brand:get
npm run social -- brand:add --key "voice_prefer_concrete_tradeoffs" --value "Prefer concrete tradeoffs over generic claims." --category voice
npm run social -- posts:list
npm run social -- post:create --title "Idea title" --idea "Raw idea" --type undecided
npm run social -- render:xhs --record-id rec_xxx --variant editorial
npm run social -- render:xhs --record-id rec_xxx --variant dark
npm run social -- upload:xhs --record-id rec_xxx --dir outputs/<post-folder>
```

Use `--config <path>` to point to another Base config. Use explicit Lark profiles; do not rely on whichever profile is active.

## References

Read only what is relevant:

- `references/workflow.md` for the idea-to-assets process.
- `references/data-model.md` for the Base schema and field expectations.
- `references/brand-profile.md` for voice and visual profile rules.
- `references/platforms/xiaohongshu.md` for the MVP platform adapter.

## Rendering Contract

`Slides JSON` should be a JSON array or object with a `pages` array. Each page supports blocks:

```json
{
  "pages": [
    {
      "kind": "text",
      "blocks": [
        { "type": "heading", "text": "..." },
        { "type": "paragraph", "text": "..." },
        { "type": "emphasis", "text": "..." }
      ]
    }
  ]
}
```

For short viewpoint posts, `Slides JSON` may be empty. Render one cover image from `Cover Text`, falling back to `Final Thesis`, then `Raw Idea`.

For longform posts, let the content rhythm decide page count. If `Slides JSON` is empty, the renderer creates readable pages from `Final Thesis` or `Raw Idea` as a fallback, but final production should prefer explicit page blocks.

## Quality Bar

The output should sound like the user's personal brand, not a generic social media template. Remove hollow virality, fake certainty, vague inspirational phrasing, and obvious AI cadence.

The visual style should remain stable across posts. Change content and layout density as needed, but preserve brand tokens, margins, typography hierarchy, and footer/signature behavior unless `Brand Profile` says otherwise.

## Voice Memory

When the user corrects tone, wording, structure, or visual preference, capture the reusable lesson in `Brand Profile`. Prefer small durable records over long summaries.

Use keys like:

- `voice_prefer_<topic>`
- `voice_avoid_<topic>`
- `voice_example_<topic>`
- `visual_prefer_<topic>`

Do not overwrite the user's voice based on one example. Add a record with notes when the preference is tentative.
