# Workflow

## Idea Discussion

Clarify the idea only as much as needed:

- Core thesis: what should the reader remember?
- Audience: who is this useful or interesting for?
- Post type: `viewpoint`, `longform`, `mixed`, or `undecided`.
- Desired response: discussion, save, share, follow, or private follow-up.
- Personal context: what specific experience, observation, or constraint makes this the user's view?

Do not force a template. A viewpoint can be one image. A longform idea can become as many images as the content needs.

If the user says "finalize", "定稿", "直接出", or an equivalent command, use the conversation so far and produce a finalized copy preview. Do not ask for a rigid outline unless there is a real blocker.

## Finalization

Finalized preview should contain only the pieces that are useful for the next step:

- `Post Type`
- `Final Thesis`
- `Cover Text`
- `Caption`
- `Hashtags`
- `Slides JSON` only when multiple pages are useful
- Voice/tone notes if the preview teaches a reusable preference

Do not make the preview look like a rigid template. Keep it readable and editable.

Before rendering, write the relevant fields into the `Posts` record:

- `Idea Title`
- `Post Type`
- `Status`
- `Raw Idea`
- `Final Thesis`
- `Cover Text`
- `Caption`
- `Hashtags`
- `Slides JSON`
- `Brand Version`

Set `Status` progressively:

- `idea`: raw idea exists
- `discussing`: still clarifying
- `drafting`: content is being written
- `finalized`: content is approved for rendering
- `rendered`: PNG package exists
- `ready_to_publish`: manual publishing package is checked
- `published_manual`: user manually posted it
- `archived`: no longer active

## Asset Generation

For MVP, use `xiaohongshu` only:

- viewpoint: one cover PNG plus caption and hashtags
- longform: N PNG pages plus caption and hashtags
- mixed: choose the simplest structure that preserves the idea

After rendering, write a local `manifest.json` and patch `Output Manifest` in the `Posts` record.

Use `Generated Assets` to register output files and attach rendered PNGs when a complete package is requested.

Use `Platform Outputs` for platform-specific state once a post is adapted for Xiaohongshu, X, LinkedIn, or any future platform.

## Voice Updates

When the user gives a correction like "这不像我", "更像这样", or "以后不要这么写", add a small `Brand Profile` record:

```bash
npm run social -- brand:add --key "voice_avoid_empty_viral_hooks" --value "Avoid hooks that sound like generic viral content." --category voice --notes "Learned from user correction."
```

Keep voice memory incremental. Store reusable lessons, not every one-off edit.
