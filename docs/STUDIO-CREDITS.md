# Credits and licences

Everything in the studio is either written for SCLLLT15 or freely licensed for any use, including commercial use. There is no AI-generated imagery and nothing under a non-commercial licence.

## Code

- **Studio, renderer, layouts, artwork generators, PDF and ZIP writers**: written for SCLLLT15 (files in `src/studio/` except `vendor/`).
- **QR codes**: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 by Kazuhiko Arase, MIT licence (`src/studio/shared/js/vendor/qrcode.js`, licence notice kept at the top of the file). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

## Fonts

All are under the SIL Open Font License 1.1. The full licence for each is in `src/studio/shared/fonts/licences/`. The files were subset and converted to WOFF2 for the studio, which the licence allows.

| Font | Used for | Copyright |
|---|---|---|
| Readex Pro | headings, labels, Arabic, the studio's own interface | The Readex Pro Project Authors |
| Source Serif 4 | body text | The Source Serif 4 Project Authors (Adobe) |
| Google Sans Flex | the "Clean" pairing | The Google Sans Flex Authors |
| Fraunces | literary headings, italics | The Fraunces Project Authors |
| Instrument Serif | modern serif headings | The Instrument Serif Project Authors |
| Cormorant Garamond | classic headings | The Cormorant Project Authors |
| Unbounded | wide display | The Unbounded Project Authors |
| Anton | poster display | The Anton Project Authors |
| Space Grotesk | grotesk pairing | The Space Grotesk Project Authors |
| Bricolage Grotesque (and its narrow width) | expressive and condensed pairings | The Bricolage Grotesque Project Authors |
| Syne | art-school pairing | The Syne Project Authors |
| IBM Plex Mono | small labels in the grotesk pairing | IBM Corp. |
| Amiri | Arabic, naskh | The Amiri Project Authors |
| Aref Ruqaa | Arabic, ruqʿa | The Aref Ruqaa Project Authors |
| Reem Kufi | Arabic, kufi | The Reem Kufi Project Authors |
| El Messiri | Arabic | The El Messiri Project Authors |
| IBM Plex Sans Arabic | Arabic | IBM Corp. |
| Lalezar | Arabic display | The Lalezar Project Authors |

## Brand marks

- **SCLLLT mark** (the three shapes): the conference's own mark, redrawn from the site's `mark.svg`.
- **SQU crest**: Sultan Qaboos University's emblem, taken from the conference's own screen files. It is used here only for the university's own conference materials. Follow the university's rules for its emblem.

## Ideas learned from (no code copied)

- Browser design editors: the Polotno and Konva.js editor demos, for the editing model (one document, many elements, a selection box with handles, snapping guides, layers).
- Excalidraw (MIT) for the welcome screen, the light and dark switch and the shortcut sheet; tldraw for one list of actions shared by the menus, the search box and the keyboard; Penpot (MPL) and Figma-style editors for box selection, picking several things, lining up and spacing out, and space-drag panning; Canva for the small bar of quick actions above whatever is selected. Only the ideas were used: the studio's code was written for it.
- *Generative Design* (Groß, Bohnacker, Laub, Lazzeroni) and Tyler Hobbs's essay on flow fields, for the flow-line and contour artwork.
- Craig S. Kaplan's work on Islamic star patterns and E. H. Hankin's "polygons in contact" method, for the star lattice.
- Ken Perlin's improved noise, and the marching squares method, for the contours and dunes.
