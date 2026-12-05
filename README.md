# Birthday Gift Website ♡

A mobile-first birthday gift website built with HTML, CSS, and vanilla JavaScript. It includes:

- Welcome screen and gift menu
- Three-step Surprise experience
- Arabic personal message in a paper letter
- Chrysanthemum bouquet page
- Netlify Edge Function password gate with a signed, HttpOnly session cookie

## Project structure

```text
birthday-gift/
├── netlify/
│   └── edge-functions/birthday-auth.ts
├── public/
│   ├── assets/
│   ├── css/style.css
│   ├── js/app.js
│   └── index.html
├── scripts/make_qr.py
├── netlify.toml
└── README.md
```

The Edge Function is outside `public`, so its source is not published as a static asset. Only `public` is the website's publish directory.

## Preview locally

For a quick visual preview without the Netlify password gate, from the project root run:

```bash
python -m http.server 8080 --directory public
```

Then open `http://127.0.0.1:8080` on the same device. This simple preview server does not execute Netlify Edge Functions.

To test the password gate locally as well, use Netlify CLI:

```bash
npm install -g netlify-cli
export BIRTHDAY_PASSWORD='choose-a-test-password'
export BIRTHDAY_SECRET="$(openssl rand -hex 32)"
netlify dev
```

Open the local address printed by Netlify CLI. The environment variables above are only for local testing. Do not commit them to GitHub.

## Deploy to Netlify

Use a Git-connected deploy or Netlify CLI so the Edge Function is deployed with the site. Do not upload only the `public` directory; the deployment needs the project root, `netlify.toml`, and `netlify/edge-functions/birthday-auth.ts`.

### GitHub route

1. Create a **private** GitHub repository for this project.
2. Upload the complete contents of this project folder, preserving the `public`, `netlify`, and `netlify.toml` structure.
3. In Netlify, choose **Add new project → Import an existing project**, connect GitHub, and select the repository.
4. Keep the project root as the base directory. Netlify should read `netlify.toml`; the publish directory is `public`, and the Edge Function directory is `netlify/edge-functions`.
5. Create the site, then open its environment-variable settings.

### Required Netlify environment variables

Add both variables in Netlify's UI. They must be available to **Functions / Edge Functions** at runtime:

- `BIRTHDAY_PASSWORD`: the private word she will use to open the gift.
- `BIRTHDAY_SECRET`: a random secret with at least 32 characters. Generate one in Termux with:

```bash
openssl rand -hex 32
```

Copy the generated value into Netlify as `BIRTHDAY_SECRET`. Do not put either value in `netlify.toml`, HTML, CSS, JavaScript, or the Git repository. After adding or changing the variables, trigger a new deploy so the Edge Function receives the new values.

### CLI route

Netlify supports deploying Edge Functions through continuous deployment or Netlify CLI. For manual Edge Function deploys, use Netlify CLI 12.2.8 or newer. From the project root, link the site and deploy using the configuration in `netlify.toml`:

```bash
netlify login
netlify link
netlify deploy --prod
```

## Post-deploy security check

Before sharing the link:

1. Open the Netlify URL in a private/incognito browser. It should show the password screen, not the birthday page.
2. Try an incorrect password. The birthday content should remain hidden.
3. Enter the correct password. The site should open.
4. Close the private browser and open a new private session. It should ask for the password again.

The signed session cookie is `Secure`, `HttpOnly`, and `SameSite=Lax`; it expires after 14 days. The Edge Function protects the page and its static assets. This is an access gate for a personal gift, not a high-assurance identity system: anyone who knows the password can open it. Use a unique password and do not reuse an important account password.

## QR code (after deployment)

Do not create the final QR until the Netlify URL is final. After deployment, install the QR library in Termux:

```bash
pip install "qrcode[pil]"
```

Then, from the project root, run:

```bash
python scripts/make_qr.py "https://YOUR-SITE.netlify.app"
```

The QR image will be saved as `birthday-gift-qr.png` in the project root. Scanning it opens the Netlify site, which will still ask for the password.
