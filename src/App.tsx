import { useEffect, useLayoutEffect } from "react";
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

import "./App.css";

export default function App() {
  const reducedMotion = useReducedMotion();
  const appearance = usePreferencesStore((state) => state.appearance);
  useTimerEngine();
  useAudioEngine();

  useLayoutEffect(() => applyAppearance(appearance), [appearance]);

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    function handleContextMenu(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('input, textarea, [contenteditable]:not([contenteditable="false"]), [data-allow-context-menu]')) return;
      if (target instanceof HTMLElement && target.isContentEditable) return;
      event.preventDefault();
    }
    document.addEventListener("contextmenu", handleContextMenu);
    return () => document.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  return (
    <HashRouter>
      <div className="app" data-reduced-motion={reducedMotion || undefined}>
        <div className="interface">
          <Navigation />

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
