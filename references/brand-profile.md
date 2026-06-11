# Brand Profile

Read `Brand Profile` from Base before drafting or rendering.

## Voice

Use `voice_principles` as positive direction and `voice_avoid` as negative constraints.

Default MVP direction:

- Direct, thoughtful, personal, concrete
- Prefer specific observations over generic advice
- Keep the user's natural cadence
- Avoid empty viral hooks, inflated certainty, marketing slogans, and generic AI phrasing

When drafting, ask for or infer personal context. A personal brand post should reveal a point of view, not just summarize a topic.

## Visual

Use `visual_format`, `visual_palette`, and `visual_signature`.

Default MVP direction:

- 1080 x 1440 vertical PNG
- Warm off-white background
- Charcoal text
- One muted accent
- Stable margins and footer signature
- Text-first layout with generous readability

The renderer uses these values as text inputs. If a user later stores concrete tokens such as `#F7F1E8`, `#222222`, or a handle, prefer those concrete values.

## Versioning

Write the active `brand_version` to each `Posts` record when generating content. This lets future posts preserve which brand profile was used.

## Continuous Updates

Treat voice and tone as living data. Add small records when the user corrects a draft:

- `voice_prefer_first_principles`: user often frames claims from first principles.
- `voice_prefer_tradeoff_framing`: user likes explicit tradeoffs rather than one-sided claims.
- `voice_avoid_marketing_cadence`: avoid viral, motivational, or sales-like phrasing.
- `voice_prefer_direct_disagreement`: user is comfortable with measured disagreement and sharper distinctions.

Use `brand:add` from the workspace root:

```bash
npm run social -- brand:add --key "voice_prefer_tradeoff_framing" --value "Frame claims through tradeoffs and boundary conditions." --category voice
```

Do not infer permanent voice changes from a single post unless the user confirms the preference should persist.
