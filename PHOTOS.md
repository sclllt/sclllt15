# Photos for the SCLLLT15 website

This file is written by the build (`npm run build`), so edit the `<x-photo>` tags in `src/pages/`, not this list.

The site has 10 photo spots. 4 still show a marked "Photo to come" panel.

**To add a photo:** save it as `src/assets/img/photos/<file name>.jpg` (`.webp` or `.png` also work), then run `npm run build` or restart `npm run dev`. The panel is replaced by the photo, cropped to the shape below.

**Good photos for the web:** at least 1600 pixels on the long side, under about 500 KB (export as JPEG at 80% quality, or WebP), sharp, and with the main subject near the middle so the crop keeps it. Only use photos where the people in them are happy to appear on the website.

| Spot | File name | What it should show | Shape | Used on | In yet? |
|---|---|---|---|---|---|
| 1 | `about-team.jpg` | The SCLLLT15 organising committee, faculty and students together, in a group photo | landscape 3:2 | about.html | Not yet |
| 2 | `past-courtyard.webp` | The poster session in the college courtyard at a past SCLLLT | landscape 21:9 | about.html | Yes |
| 3 | `past-hall.webp` | The hall full of people at a past SCLLLT, taken from the back or the side so the stage and audience both show | landscape 4:3 | index.html | Yes |
| 4 | `past-posters.webp` | Visitors talking with a student beside their poster at a past SCLLLT | landscape 3:2 | index.html | Yes |
| 5 | `past-talk.webp` | Student presenters on stage at a past SCLLLT | landscape 3:2, then landscape 21:9 | index.html, presenters.html | Yes |
| 6 | `speaker-1.jpg` | Portrait of the first keynote speaker, head and shoulders, plain background | portrait 4:5 | programme.html | Not yet |
| 7 | `speaker-2.jpg` | Portrait of the second keynote speaker, head and shoulders, plain background | portrait 4:5 | programme.html | Not yet |
| 8 | `speaker-invited.jpg` | Invited speakers or a guest panel, together or one portrait | portrait 4:5 | programme.html | Not yet |
| 9 | `squ-aerial.webp` | An aerial view of the SQU campus | landscape 4:3 | about.html | Yes |
| 10 | `venue-building.webp` | The College of Arts & Social Sciences building from outside, ideally the entrance visitors use | landscape 16:9, then landscape 21:9 | index.html, venue.html | Yes |

A spot used on two pages with two shapes is cropped from the same photo, so leave some space around the subject.
