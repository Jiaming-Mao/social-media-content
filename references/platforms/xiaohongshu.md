# Xiaohongshu Adapter

MVP scope: manual publishing packages for Xiaohongshu image posts.

## Post Types

### Viewpoint

Use when the idea can be expressed in a few strong sentences.

Output:

- One cover image
- Caption
- Hashtags

Cover text should carry the core viewpoint. Caption should add context and invite discussion without becoming a second full essay.

### Longform

Use when the idea needs sustained reasoning, a story, a framework, or a concrete breakdown.

Output:

- N continuous reading images
- Caption
- Hashtags

Do not force every page to have a heading and subtitle. Pages may contain paragraphs, emphasis blocks, transition lines, or section headings as the content requires.

## Image Rendering

Default output is 1080 x 1440 PNG. Keep text readable on mobile. Avoid dense paragraphs that look like screenshots of an article.

Use a stable personal brand footer and the Jiaming monogram/wordmark assets.

Production visual variants:

- `editorial`: light background, quiet logo layer. Default for viewpoint and longform.
- `dark`: dark statement cover. Use for stronger viewpoint covers or longform covers that need more contrast.

Longform defaults to an editorial light reading system. If `--variant dark` is used, keep the cover dark and body pages readable/light.

## Publishing

Publishing is manual in MVP. Do not automate browser posting or API submission unless the user explicitly expands scope.
