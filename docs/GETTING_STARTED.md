# Getting started (Windows 11 + Chrome)

You do **not** need any of this just to *use* the app — open the website link
and install it (Part A). Parts B–D are for when you want to run or change the
code on your own laptop.

---

## Part A — Use the app (no installing tools)

1. Open the app link in **Chrome**: `https://ibidun-aliyah.github.io/the-workshop/`
   (it works once the site is published — see "Publishing" at the bottom).
2. In the address bar, click the **install icon** (a little screen with a down
   arrow), or Chrome menu ⋮ → **Cast, save and share → Install page as app**.
3. It now opens like a normal app from the Start menu. After the first visit
   it **works offline**.
4. When I publish an update, a banner says **"A new version is ready"** →
   click **Update now**. Your work is saved first.

**Your progress lives in Chrome on this laptop.** Clearing Chrome's "site data"
deletes it, so use **Settings → Backup & reset → Export backup** every week or
so, and keep the file in Google Drive or email it to yourself.

---

## Part B — Install the tools (one time, ~15 minutes, needs Wi-Fi)

1. **Node.js** (runs the build tools)
   - Go to <https://nodejs.org> → download the **LTS** version → run the
     installer → keep clicking *Next* (defaults are fine).
2. **Git** (downloads and saves code versions)
   - Go to <https://git-scm.com/download/win> → install with the defaults.
3. Check they work. Press the **Windows key**, type `powershell`, open
   **Windows PowerShell**, and type each line below, pressing Enter after each:

   ```powershell
   node -v
   ```
   *(should print something like `v22.x.x` — the version of Node)*

   ```powershell
   git --version
   ```
   *(should print `git version 2.x`)*

---

## Part C — Download and run the code

In PowerShell:

1. Go to your Documents folder:
   ```powershell
   cd $HOME\Documents
   ```
   *(`cd` = "change directory", i.e. move into a folder)*

2. Download the project (first time only):
   ```powershell
   git clone https://github.com/Ibidun-Aliyah/the-workshop.git
   ```
   *(`git clone` copies the whole project from GitHub. A browser window may ask
   you to sign in to GitHub — the repo is private.)*

3. Move into it:
   ```powershell
   cd the-workshop
   ```

4. Install the libraries the app uses (first time, and whenever `package.json`
   changes). Takes a few minutes and ~200 MB of data:
   ```powershell
   npm install
   ```

5. Start the app:
   ```powershell
   npm run dev
   ```
   It prints `Local: http://localhost:5173/`. Hold **Ctrl** and click that
   link (or type it into Chrome). Edits to the code show up instantly.
   To stop it: click in PowerShell and press **Ctrl + C**.

6. Run the tests (checks all the maths/physics is still right):
   ```powershell
   npm test
   ```

---

## Part D — Get the latest updates

```powershell
cd $HOME\Documents\the-workshop
```

```powershell
git pull
```
*(downloads the newest code from GitHub)*

```powershell
npm install
```
*(only needed if libraries changed — safe to run anyway)*

---

## Checking memory use (keep the laptop happy)

1. In Chrome press **Shift + Esc** → Chrome's **Task Manager** opens.
2. Find the row for **The Workshop** (or the tab). Look at the **Memory footprint** column.
3. Rough guide: Home/Settings ≈ 50–100 MB, 3D Workshop page ≈ 150–250 MB. If it
   climbs far above 400 MB, set **Settings → 3D quality → Low** and tell me.

## Publishing (one-time, for the website link)

GitHub Pages only works for **private** repos on GitHub Pro. As a student you
can get Pro free through the **GitHub Student Developer Pack**
(<https://education.github.com/pack>, sign up with your school email). Or make
the repo public. Then: repo **Settings → Pages → Source: GitHub Actions**.
Every push to `main` then republishes the app automatically.
