# Junto

GitHub Pages publishes main at https://sbeemiller.github.io/junto-app/. Member sign-in opens pilot.html, uses Supabase Google OAuth and reads the signed-in user’s active junto_members row. Existing group records still open in Apps Script. The demo uses fictional browser-local data.

Commit and push edits from VS Code to publish. The Version main workflow checks the browser client and tags each passing revision web-RUN_NUMBER. The Pages deployment history shows which commit actually went live. SQL in supabase/migrations is versioned here. The initial membership migration was applied to the hosted project. Review and apply subsequent SQL changes separately. Keep Google OAuth secrets in Supabase. When updating the pinned npm client, copy its dist/umd/supabase.js and LICENSE into vendor/supabase before committing.

A mobile-first Junto landing page and a separate private member preview. The original fictional prototype is preserved in `demo.html`. No installation, build step, dependencies, accounts, or API keys needed.

## Preview in VS Code

1. Open this `junto-app` folder in VS Code (File → Open Folder).
2. Choose Terminal → New Terminal.
3. Type the following and press Enter:

   ```sh
   python3 serve.py
   ```

4. Open **http://localhost:8000** for the landing page, or **http://localhost:8000/demo.html** for the fictional prototype.
5. Leave the terminal running while you use the app. After editing a file, save it and refresh the browser to see the change.
6. To stop the server, click in that terminal and press **Control+C**.

If port 8000 is already in use, an existing preview may be running. Try the address above, or stop that server with Control+C before starting another.

To try the mobile layout in Chrome, open View → Developer → Developer Tools, then click the phone/tablet icon. Try a width of 390 pixels. The local server is accessible on this computer only.

## Try it

- **Home:** add a dated high/low/buffalo reflection (fill any one field or all three), revisit and edit previous entries (your latest dated reflection also appears on James Miller’s profile), edit your personal focus and adjust counted commitments with − / +, or check off binary commitments. Open the upcoming gathering to see its agenda.
- **Brothers:** open any of the six fictional illustrated profiles to read their current chapter, growth theme, and ways to support them.
- **Meetings:** search by title, topic, summary, or takeaway; filter by topic; open a conversation for its summary, themes, takeaways, and reflection question. Add/edit Google folder, recording, and notes/transcript links. Add/edit tools, videos, readings, or other resource links, including who suggested them and why they helped.
- **Commitments:** add or edit a promise, choose a partner, set a target, record progress, filter by status, or remove a commitment. Removal asks for confirmation. Counted goals use bounded − / + controls; one-time tasks use a checkbox. Completed counted goals stay at their target until you deliberately decrease or edit them.
- Refresh the page: your focus, commitments, reflections, and meeting links should still be there.

## Files

- `index.html`: the page shell, navigation, and dialog.
- `styles.css`: colors, typography, mobile and desktop layouts.
- `app.js`: fictional data, screens, interaction, and local browser storage.
- `features.js`: reflections and meeting/resource link forms.
- `assets/mountains.svg`: original local landscape illustration.
- `serve.py`: Python's built-in local development server.
- `design-reference.png`: your supplied visual reference, kept unchanged.

## How saving works

Your personal focus, commitments, dated reflections, and meeting/resource links save in `localStorage` under `junto18.v1`. Storage belongs to this browser and address; use the same URL each time. Another browser, private browsing, or clearing website data may give you a fresh copy. There is no sync or backup. If browser storage is blocked, the app shows a warning and changes last only for the current visit.

To deliberately reset sample data: open your browser's developer console on the app, run `localStorage.removeItem('junto18.v1')`, then refresh. This removes your prototype edits.

All people, portraits, meetings, and commitments are fictional. The upcoming gathering is a fixed sample dated October 29, 2026; there is no real meeting link. Profiles and meeting summaries are read-only sample content. Meeting links and resources are editable. Google files are opened via links; this app does not connect to Google or change file permissions. Uploads and shared reflections are not implemented. No external fonts, images, AI services, authentication, analytics, or database are used.

## Git version history and publishing

Git tracks changes to the application files. It does not back up browser-local entries or link this project to GitHub automatically.

Useful commands in the VS Code terminal:

```sh
git status
git log --oneline
```

After reviewing a change, save a new checkpoint:

```sh
git add index.html styles.css app.js features.js README.md
git commit -m "Describe what changed"
```

The initial checkpoint includes the supplied design reference. `.gitignore` excludes common local clutter and environment files. The public repository is https://github.com/sbeemiller/junto-app.
The live preview is https://sbeemiller.github.io/junto-app/.
GitHub Pages publishes from `main` at the repository root. `.nojekyll` serves these plain files without Jekyll processing.

After committing an update, run:

```sh
git push
```

GitHub Pages will rebuild the live site. Check the repository’s Actions tab for deployment status, then refresh the preview.

For mobile testing, open the live preview in your phone’s browser. The Mac and local preview server do not need to be running. Localhost, the hosted site, and each device keep separate browser data; your existing local entries do not transfer automatically. The website and source are public, but browser-local reflections are not uploaded.

To move to private source later, deploy to a separate host first, then change repository visibility. On GitHub Free, making this repository private unpublishes its Pages site. Existing public copies or forks can remain public.

## Navigation and future resources

On phones, Home, Brothers, Meetings, and Commitments sit in a sticky tab row below the brand header. On desktop, they remain in the sidebar.

A future Resources section could collect Andrew Horn readings, retreat recommendations, and practical life-hacks shared by the men. It is not implemented yet; meeting-specific recommendations can already be linked in the meeting details.

The current sample member is James Miller (`currentMemberId` in `app.js`). Reflections are linked to their member ID, and the latest reflection by date appears on that member’s profile. Existing unassigned reflections are preserved as James’s. Other members show an empty state until they have a reflection. Switching members and sharing updates across browsers require future account and storage work.

## Shared storage planning

See [the data and permissions plan](Planning/data-and-permissions-plan.md) for the proposed restricted Google Sheet, Drive artifacts, rotating leader workflow, and reviewed WhatsApp sharing. This is a plan; the live prototype still uses browser-local storage.

## Public entry and private member area

The public root now serves a welcome page with a Member sign-in link to the Google-hosted private app. No real meeting content, member names, email roster, or Sheet data is bundled into that page. The destination currently admits the administrator only. Member invitations and access enforcement for the confirmed roster remain pending.

`index.html` and `landing.css` own the public welcome page. `demo.html`, `styles.css`, `app.js`, and `features.js` preserve the fictional prototype. The public landing page does not run the demo's JavaScript or read its browser-local data. `private-preview/` contains the generic Apps Script source. Real configuration stays in ignored `.env.local` and build files outside this repository.
