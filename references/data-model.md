# Data Model

The Base is the system of record. Configure it through `social-media-content.config.json`.

## Tables

### Posts

Each record is one idea/post.

Expected fields:

- `Idea Title`: short identifier for the idea
- `Post Type`: `viewpoint`, `longform`, `mixed`, `undecided`
- `Status`: workflow state
- `Raw Idea`: original user input
- `Final Thesis`: finalized core argument
- `Cover Text`: text for the cover image
- `Caption`: Xiaohongshu caption for manual publishing
- `Hashtags`: hashtags as plain text
- `Slides JSON`: structured image pages
- `Brand Version`: active brand config version
- `Output Manifest`: JSON string written after rendering
- `Review Notes`: human/AI checks or follow-up edits
- `Source Attachments`: optional attachments from the user

### Brand Profile

Stores reusable personal brand values as records:

- `Key`
- `Value`
- `Category`: `voice`, `visual`, `workflow`, `template`
- `Notes`

Read this table before content generation and rendering. Do not hardcode personal style in the skill.

### Generated Assets

Stores generated output files:

- `Asset Name`
- `Post ID`
- `Asset Type`: `cover_image`, `longform_image`, `caption`, `hashtags`, `manifest`
- `Asset File`
- `Generation Notes`

The MVP script creates records and uploads local PNG/JSON files to `Asset File`.

### Platform Outputs

Stores platform-specific adaptation state. This keeps `Posts` as the idea table and prevents future platforms from crowding the main record.

Expected fields:

- `Output Name`: readable platform output name
- `Post ID`: source `Posts` record id
- `Platform`: `xiaohongshu`, `x-twitter`, `linkedin`, `instagram`, `other`
- `Output Type`: `image_post`, `text_post`, `thread`, `carousel`, `video`, `other`
- `Status`: `draft`, `finalized`, `rendered`, `ready_to_publish`, `published_manual`, `archived`
- `Copy`: platform-specific caption/text
- `Hashtags`: platform-specific hashtags
- `Slides JSON`: platform-specific image/page structure
- `Manifest`: generated output manifest
- `Notes`: review notes and platform-specific constraints

## Profile

Use the configured Lark profile explicitly:

```bash
npx --yes @larksuite/cli --profile personal-feishu ...
```

Never assume the active profile is correct; this workspace may also contain a company profile.
