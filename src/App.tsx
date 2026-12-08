
import {
  HashRouter,
  Routes,
  Route,
} from "react-router-dom";

import Navigation from "./components/navigation/Navigation";
import Environment from "./scenes/Environment";
import Focus from "./pages/Focus";
import Notes from "./pages/Notes";
import Tasks from "./pages/Tasks";
import Insights from "./pages/Insights";
import Studio from "./pages/Studio";
import Settings from "./pages/Settings";

import { useTimerEngine } from "./hooks/useTimerEngine";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useReducedMotion } from "./hooks/useReducedMotion";

import "./App.css";

export default function App() {
  const reducedMotion = useReducedMotion();
  useTimerEngine();
  useAudioEngine();

  return (
    <HashRouter>
      <div className="app" data-reduced-motion={reducedMotion || undefined}>
        <Environment />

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
