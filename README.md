# PROANSHIP — Fix the World (150-Year Interstellar Charter)

Web application for the **Proanship** 150-year space ark English project, combining a public mission website with a password-protected **Private Access** page for creating Citizen Cabin Cards (`.png`), managing the ship's Boarding Roster, and exporting a single-page Microsoft Word (`.docx`) contract featuring the round Proanship seal.

## Features

- **Public Mission Website**: Introduces the post-crisis 150-year voyage, daily 10:00 AM–5:00 PM schedule, mandatory schooling with free attire, organization accountability rules, and an interactive **Grade-Based Living Stipend Calculator**.
- **Password-Protected Private Page (`#/contract`)**:
  - **Citizen Cabin Card Studio**: Enter Passenger Name, Cabin ID, and Role, save to the server-backed Boarding Roster, and download printable `.png` boarding cards.
  - **1-Page Word (`.docx`) Contract**: Customize author/rule details and download a formatted 1-page Microsoft Word contract with the round Proanship seal embedded.

## Requirements

- **Node.js 22+** (`node -v` >= `22.0.0`, which natively runs `server.ts`)

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

## Environment Variables

Copy `.env.example` to `.env` if you want to set a fixed password via environment variables:

- `CONTRACT_ADMIN_PASSWORD` *(optional)* — Password for the Private Access page. If omitted, you can create your password directly on your first visit to **Private Access**.
- `SESSION_SECRET` *(optional)* — Secret key used to sign session tokens (defaults to a secure random key generated at startup).
- `PORT` *(optional)* — Server port (defaults to `3000`).

## Push to GitHub & Deploy

```bash
git init
git add .
git commit -m "Initial Proanship website and private contract builder"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

To host on **GitHub Pages (no builder needed)**:

1. Open your repository **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/docs`**, then click **Save**.

To host with the Node.js server from your GitHub repository (Render, Railway, Fly.io):

- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment**: Set `NODE_ENV=production` and optionally `CONTRACT_ADMIN_PASSWORD`.
