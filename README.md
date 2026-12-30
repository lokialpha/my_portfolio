# Aung Aung (Ace) — Portfolio

[Portfolio](https://aungaung.org/) · [Current project](https://johnnychangandco.com/)

![Aung Aung’s portfolio homepage](assets/preview.png)

The portfolio is a static website. It uses HTML, CSS, JavaScript, [DM Sans](assets/dm-sans-OFL.txt) and [Devicon](https://github.com/devicons/devicon/tree/v2.17.0) technology logos under the [MIT license](assets/skills/LICENSE.txt). All assets load locally. No build step or GitHub API key is needed.

## Local preview

Open `index.html` directly, or run the included server with Python 3.

```sh
python3 app.py
```

The server defaults to [localhost on port 8000](http://127.0.0.1:8000/). Set `PORT` to use another port.

## Updating the site

- Edit the introduction, selected work, services, skills and experience in `index.html`. Each project has a `template` for its details, screenshot and external link.
- Selected work uses the order of the `.project` articles in `.work-grid`. The cylinder in `script.js` uses each cover image and its template’s link. Drag, swipe, use the arrow keys or select a dot to rotate. Select the center image to open details. Without JavaScript the articles appear as a grid.
- The original portrait is `assets/aungaung.jpeg`. The introduction uses an SVG clipping path fitted to that image. Adjust the path if the photo changes.
- Project details use screenshots of the public Johnny Chang & Co. storefront, the local Ace POS sign-in screen, and local previews of AlphaTech Shop and LetsPhuket. The Ace POS source link points to the earlier Laravel project.
- Update `styles.css` for layout and themes. Navigation, dialogs, form behavior and scroll effects live in `script.js`.
- Set the `<body>` class in `index.html` to `new-year` or `christmas` to choose the portrait decorations and matching 3 × 2 sticker sheet in `assets/`. Remove the class to restore the original artwork.
- Snowfall is independent of the artwork and starts off. The header snowflake button in `snow.js` saves the visitor’s choice in local storage under `aungaung-snow` when available. Reduced motion pauses snowfall and disables the button.
- Keep the redirects in `pages/` so existing bookmarks work. If the domain changes, update `CNAME`, canonical URLs, sharing metadata, `robots.txt` and `sitemap.xml` together.

## Contact form

Selecting a service fills in the inquiry topic. The form prepares an email for the visitor to review and send in their email app. Visitors can also copy the draft and paste it into webmail. The portfolio has no server-side email delivery or message storage. To change the recipient, update the email link and form action together.
