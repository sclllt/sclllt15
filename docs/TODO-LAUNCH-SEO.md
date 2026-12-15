# To do before launch: the address, the sitemap and being found

The build already does the technical part. Every item below is a decision or an account, not code.

1. **Settle the live address.** Set `siteUrl` in `src/data/site.json` (now `https://sclllt.github.io/sclllt15`,
   a GitHub Pages address). If a university or custom domain comes (e.g. `https://sclllt.squ.edu.om`), change it
   there only. One place fills canonical links, `og:url`, the absolute social image, the JSON-LD event,
   `sitemap.xml` and `robots.txt` (with `siteUrl` empty the build blocks indexing on purpose).
2. **Check the build output** after setting it: `dist/sitemap.xml` lists every page (redirect stubs and the
   studio are left out on purpose), `dist/robots.txt` points at it.
3. **Google Search Console:** add the property for the address, verify it (an HTML file in `src/assets` or a
   DNS record), then submit `sitemap.xml`. Do the same in **Bing Webmaster Tools** (it can import from Google).
4. **Social preview:** share the home page link once in WhatsApp/Instagram/LinkedIn to check `assets/img/og.jpg`
   shows. Facebook's Sharing Debugger refreshes a stale preview.
5. **Links in:** ask the department and SQU news pages to link to the site, and put it in the Instagram bio.
   Links from `squ.edu.om` help ranking more than anything on the page itself.
6. **Keep the studio out:** it is `noindex` and left out of the sitemap; never add it to `robots.txt` (that
   would advertise it).
