# FocusHaven development guide

FocusHaven is a premium, minimal, cozy game-inspired 3D productivity workspace.

## Current milestone

**Phase 7.2 — Task Management.** The `/tasks` route is implemented with locally persisted tasks and an active task that appears beneath the Focus clock. Completed focus sessions provide the task's Pomodoro history. Each session keeps the task selected when it started, including across pause and resume. Task completion is manual.

## Existing functionality

- **App shell and navigation.** `src/App.tsx` uses React Router's `HashRouter` and renders the shared 3D environment and floating navigation. Focus (`/`), Notes (`/notes`), and Tasks (`/tasks`) are implemented. Insights, Studio, and Settings are placeholders.
- **Focus timer.** `src/components/timer/PomodoroTimer.tsx` and `src/scenes/timer/Clock.tsx` provide an interactive 3D Pomodoro clock with start, pause, and reset controls. Focus, short-break, and long-break durations are configurable. The persisted timer store records completed sessions and uses a timestamp to calculate the countdown. `useTimerEngine` runs at the app level so the timer continues when navigating away from Focus.
- **3D room.** `src/scenes/RoomScene.tsx` uses Three.js via React Three Fiber and Drei to provide drag rotation, bounded zoom, and adaptive orthographic framing. The desk lamp is clickable. `src/stores/roomStore.ts` persists the lamp state and room color settings.
- **Ambient audio.** The floating Soundscape mixer on Focus offers procedurally generated rain, fireplace, ocean, and brown noise, with individual volume controls, master volume, mute, and three presets. The app-level audio hook keeps enabled playback active across routes. The store persists mix settings while playback activation requires user interaction.
- **Notes.** `src/pages/Notes.tsx` and `src/pages/Notes.css` provide a responsive glass workspace for creating, editing, searching, pinning, and deleting notes. Edits save locally as users type through `src/stores/notesStore.ts`. The list shows pinned notes first and sorts by last edit within each group. The editor shows a word count and asks for confirmation before deletion.
- **Tasks.** `src/pages/Tasks.tsx` and `src/stores/tasksStore.ts` manage task priorities, estimates, completion dates, and active selection. The workspace includes All, Pending, and Completed filters, local-day statistics, and a glass editor. Pomodoro counts come from the persisted session history in `src/stores/timerStore.ts`.

## Design and implementation

- Use the pastel yellow, cream, and brown palette and reuse the color, spacing, radius, and transition tokens in `src/styles/variables.css`. Follow the existing translucent glass interfaces, button styling, and subtle motion across desktop and mobile layouts.
- Keep the four-petal bloom at `public/branding/bloom.webp` and the existing 3D navigation icons in `public/icons/`. Reuse assets and UI patterns to avoid unnecessary icons and credit consumption.
- Build on the existing React, TypeScript, Vite, Zustand, and Three.js architecture. Keep pages in `src/pages/`, state in `src/stores/`, and 3D scene code in `src/scenes/`. Reuse Zustand's existing persistence pattern for local data and preserve existing stored data.
- Preserve the interactive 3D clock, room controls and adaptive framing, and ambient audio. Keep the timer and audio engine hooks at the app level.
- Inspect only files relevant to the task. Keep changes scoped and avoid unnecessary dependencies and refactoring.

## Verification and commits

- Use `npm run dev` for local development.
- Run `npm run build` after implementation. This runs the TypeScript build and produces the Vite production bundle. Report build failures or warnings that affect verification.
- Never commit without explicit approval.
