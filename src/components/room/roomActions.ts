import { useStudioStore, type Lighting } from "../../stores/useStudioStore";
import { useTimerStore } from "../../stores/timerStore";

export type RoomAction = "lamp" | "monitor" | "window" | "notebook" | "mug" | "shelf" | "plant";

export const roomActionLabels: Record<RoomAction, string> = {
  lamp: "Toggle desk lamp",
  monitor: "Start or resume focus",
  window: "Change room lighting",
  notebook: "Open Notes",
  mug: "Take a short break",
  shelf: "Open Tasks",
  plant: "Interact with plant",
};

type Action = () => string | void;

export interface RoomActionPorts {
  toggleLamp: Action;
  cycleLighting: Action;
  openNotes: Action;
  openTasks: Action;
  startOrResumeFocus: Action;
  requestShortBreak: Action;
  animatePlant: Action;
}

export function runRoomAction(id: RoomAction, ports: Partial<RoomActionPorts>) {
  switch (id) {
    case "lamp": return ports.toggleLamp?.();
    case "window": return ports.cycleLighting?.();
    case "monitor": return ports.startOrResumeFocus?.();
    case "notebook": return ports.openNotes?.();
    case "mug": return ports.requestShortBreak?.();
    case "shelf": return ports.openTasks?.();
    case "plant": return ports.animatePlant?.();
  }
}

const nextLighting: Record<Lighting, Lighting> = {
  Daylight: "Evening",
  Evening: "Night",
  Night: "Daylight",
};

export function cycleLighting() {
  const { room, update } = useStudioStore.getState();
  const lighting = nextLighting[room.lighting];
  update({ lighting });
  return `${lighting} lighting`;
}

export function startOrResumeFocus() {
  const timer = useTimerStore.getState();
  if (timer.running) return;
  if (timer.mode !== "focus") return "Select Focus on the clock first.";
  if (timer.remaining === 0) return "Reset the clock to begin another focus session.";
  timer.start();
}

export function requestShortBreak() {
  const timer = useTimerStore.getState();
  const hasPausedSession = timer.remaining > 0 && (
    timer.sessionSnapshot !== null || timer.remaining < timer.durations[timer.mode] * 60
  );
  if (timer.running || hasPausedSession) return "Finish or reset your session first.";
  if (timer.mode !== "shortBreak" || timer.remaining === 0) timer.setMode("shortBreak");
  return "Short break ready. Start it on the clock.";
}
