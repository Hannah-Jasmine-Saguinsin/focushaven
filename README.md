# FocusHaven

FocusHaven is a cozy 3D workspace for focused work. It combines an interactive Pomodoro clock, a customizable room, and a local notebook and task list.

- **Focus** includes configurable focus and break sessions, an active task, and a soundscape mixer with rain, fireplace, ocean, and brown noise.
- **Notes and Tasks** let you write, search, and pin notes, plan work, and track focus sessions against tasks.
- **Insights** shows completed focus sessions, trends, and milestones.
- **Studio** customizes room materials, lighting, decor, and the 3D clock.
- **Settings** covers timer and alert preferences, render quality, workspace atmosphere and accent, and JSON backups.

## Run locally

```sh
npm ci
npm run dev
```

Run `npm run lint` to check the source. To test the production build locally, run:

```sh
npm run build
npm run preview
```

Open the `/focushaven/` path on the preview server. The production build goes to `dist/` and uses the `/focushaven/` GitHub Pages base path. Routes use hashes, so a link such as `/focushaven/#/notes` can be refreshed directly.

## Local data

Notes, tasks, session history, and preferences are stored in this browser profile. There is no account or cloud sync. Use **Settings → Data** to export a JSON backup before clearing browser data or switching browsers.
