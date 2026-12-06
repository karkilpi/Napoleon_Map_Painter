# NMP

Vite-based map- and planning software. Currently work in progress. Only finnish map possible as of now, since data is got from Maanmittauslaitos (MML)

Adding arrow tool soon. Other features are in planning stages, such as map exporting.

## How to begin

1. Install dependecies:
   ```bash
   npm install
   ```
2. Copy `.env.example` nimelle `.env` and add MML WMTS API-key:
   ```text
   VITE_MML_API_KEY=your-key
   ```
3. Boot dev server:
   ```bash
   npm run dev
   ```

Release version can be built with `npm run build`.

## License

Source code of this project currently doesn't have a license. All rights reserved, 
unless the owner doesn't later say otherwise.

Maanmittauslaitos' maps are licensed separately.
[Creative Commons Attribution 4.0 -lisenssillä](https://creativecommons.org/licenses/by/4.0/).
