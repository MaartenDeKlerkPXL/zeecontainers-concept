# Zeecontainers kopen — Sitemap (NL / DE / EN)

URL-structuur: `/{lang}/{pagina}` — bv. `/nl/containers/reefer`, `/de/container/reefer`, `/en/containers/reefer`

---

## 1. Home `/`  ✅ gebouwd
- Hero met scroll-animatie (container → yard-grid → maten → terug)
- Aanbod-rail (6 types, doorklikbaar)
- Configurator-teaser
- Waarom BCT (eigen depot, 9 jaar, directe import)
- Vestigingen-kaart
- Reviews
- Contact-CTA

## 2. Containers `/containers`
Overzichtspagina met filters (type, maat, staat, beschikbaarheid).

### Detailpagina's `/containers/{type}`
- `/containers/20ft-standaard`
- `/containers/40ft-standaard`
- `/containers/40ft-high-cube`
- `/containers/reefer`
- `/containers/open-top`
- `/containers/insulated`

Elke detailpagina: 3D-preview · specs-tabel · afmetingen · toepassingen · fotogalerij · prijsindicatie · offerteformulier

## 3. Configurator `/configurator`  ✅ gebouwd
Interactieve 3D-configurator. Maat, hoogte (+30cm HC), type, staat, opties.
Eindigt in een offerte-aanvraag met de gekozen configuratie.

## 4. Maatwerk `/maatwerk`
- `/maatwerk/kantoor`
- `/maatwerk/opslag`
- `/maatwerk/wonen`
- `/maatwerk/horeca`
Projectgalerij met voor/na.

## 5. Diensten `/diensten`
- `/diensten/verhuur`
- `/diensten/transport`
- `/diensten/depot-opslag`
- `/diensten/inkoop` (containers aan ons verkopen)

## 6. Over ons `/over-ons`
Verhaal van de eigenaar · 9 jaar ervaring · eigen depot Antwerpen · ISO-certificering · team

## 7. Vestigingen `/vestigingen`
Antwerpen · Maaseik · Aken · Rotterdam · Hamburg
Elke locatie eigen sectie met kaart, adres, openingstijden.

## 8. Kennisbank `/kennisbank`
SEO-motor. Artikelen zoals:
- Welke containermaat heb ik nodig?
- Verschil High Cube en standaard
- Container als kantoor: vergunningen
- Nieuw vs. tweedehands
- Transport en plaatsing: waar moet je op letten

## 9. Contact — sectie onderaan de home `#contact`  ✅ gebouwd
Formulier (type, plaats van levering, gebruiksdoel) · directe telefoon/e-mail ·
openingstijden · bedrijfsgegevens.
Los te trekken naar een eigen `/contact` zodra dat voor SEO nodig blijkt.

## 10. Juridisch
- `/privacy`
- `/algemene-voorwaarden`
- `/cookiebeleid`

---

## Sanity-schema's (later)
`containerType` · `project` · `location` · `article` · `review` · `page` · `settings`
Alle tekstvelden als `localeString` / `localeText` met NL/DE/EN.
