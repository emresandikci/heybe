# Heybe promo

Remotion project that renders the Heybe demo video and the social preview. The mockups use the real `@heybejs/ui` components and tokens, so they look like the dashboard.

## Compositions

| Id              | Size      | Length       | Output                                                |
| --------------- | --------- | ------------ | ----------------------------------------------------- |
| `Demo`          | 1920x1080 | 20 s, 30 fps | Terminal, create a collection, hook, client, end card |
| `SocialPreview` | 1280x640  | still        | Logo, name, one-line pitch, dashboard glimpse         |

## Commands

`@heybejs/ui` has to be built first: `pnpm --filter @heybejs/ui build`.

```bash
pnpm --filter @heybejs/promo studio                         # preview in the browser
pnpm --filter @heybejs/promo render Demo out/demo.mp4       # one composition
pnpm --filter @heybejs/promo still SocialPreview out/social.png
pnpm --filter @heybejs/promo render:assets                  # everything below
pnpm --filter @heybejs/promo type-check
```

`render:assets` needs `ffmpeg` and writes:

- `docs/assets/demo.gif` (960 px wide, 15 fps)
- `docs/assets/social-preview.png`
- `apps/docs/docs/public/demo.mp4`
- `apps/docs/docs/public/demo-poster.png`

Renders go to `out/`, which is git-ignored.

## License

Remotion is free for individuals and companies of up to 3 people. Larger companies need a [Remotion license](https://www.remotion.dev/license).
