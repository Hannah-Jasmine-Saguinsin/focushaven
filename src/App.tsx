import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  HashRouter,
  Routes,
  Route,
} from "react-router-dom";

import Navigation from "./components/navigation/Navigation";
import Focus from "./pages/Focus";
import Notes from "./pages/Notes";
import Tasks from "./pages/Tasks";
import Insights from "./pages/Insights";
import Studio from "./pages/Studio";
import Settings from "./pages/Settings";

import { useTimerEngine } from "./hooks/useTimerEngine";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { usePreferencesStore } from "./stores/preferencesStore";
import { applyAppearance } from "./lib/appearance";
import { storageHasIssues, subscribeToStorageIssues } from "./stores/localPersistence";

import "./App.css";

export default function App() {
  const reducedMotion = useReducedMotion();
  const appearance = usePreferencesStore((state) => state.appearance);
  const storageIssue = useSyncExternalStore(subscribeToStorageIssues, storageHasIssues);
  useTimerEngine();
  useAudioEngine();

  useLayoutEffect(() => applyAppearance(appearance), [appearance]);

  return (
    <HashRouter>
      <div className="app" data-reduced-motion={reducedMotion || undefined}>
        <div className="interface">
          <Navigation />
          {storageIssue && <p className="storage-warning" role="status">
            Some local data could not be read or saved. New edits may only be available in this tab.
          </p>}

          <main className="main-content">
            <Routes>
              <Route path="/" element={<Focus />} />

              <Route path="/notes" element={<Notes />} />

              <Route path="/tasks" element={<Tasks />} />

              <Route path="/insights" element={<Insights />} />

              <Route path="/studio" element={<Studio />} />

              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </div>
    </HashRouter>
  );
}
