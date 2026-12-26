# Arumbu maayai

Virtual flowers for phones: make a bouquet, write a letter or a poem on a card, send it as a link.

- `npm install`, then `npm run dev`
- `npm test`
- `npm run build` writes a static site to `out/`

The bouquet and note are kept inside the link, after the `#`. Nothing is stored on a server, so a sent link
cannot be deleted or expired.

Flower art, wraps and `components/BouquetArt.tsx` are copied from arumbu-web.

Pushing to `main` publishes to GitHub Pages (Settings → Pages → Source: GitHub Actions):
https://surendar1725.github.io/arumbu-maayai/
