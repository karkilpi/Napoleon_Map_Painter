# NMP

Vite-pohjainen kartta- ja piirustussovellus. Ainakin keskeneräinen sellainen.

## Käyttöönotto

1. Asenna riippuvuudet:
   ```bash
   npm install
   ```
2. Kopioi `.env.example` nimelle `.env` ja lisää Maanmittauslaitoksen WMTS API-avain:
   ```text
   VITE_MML_API_KEY=sinun-avain
   ```
3. Käynnistä kehityspalvelin:
   ```bash
   npm run dev
   ```

Tuotantoversio voidaan rakentaa komennolla `npm run build`.

## Lisenssi

Tämän projektin lähdekoodille ei ole valittu lisenssiä. Kaikki oikeudet pidätetään,
ellei omistaja myöhemmin erikseen toisin määritä.

Maanmittauslaitoksen kartta-aineisto on erikseen lisensoitu
[Creative Commons Attribution 4.0 -lisenssillä](https://creativecommons.org/licenses/by/4.0/).
