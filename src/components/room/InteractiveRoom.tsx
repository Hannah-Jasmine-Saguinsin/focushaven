import { useEffect, useRef, useState, type PointerEvent } from "react";
import RoomScene from "../../scenes/RoomScene";
import SceneGuard from "../../scenes/SceneGuard";
import { useStudioStore } from "../../stores/useStudioStore";
import type { CameraCommand } from "./RoomCameraControls";
import { CameraToolbar } from "../CameraToolbar";
import { cycleLighting, roomActionLabels, runRoomAction, type RoomAction, type RoomActionPorts } from "./roomActions";
import "./InteractiveRoom.css";

type FocusActions = Pick<RoomActionPorts, "openNotes" | "openTasks" | "startOrResumeFocus" | "requestShortBreak">;
const sceneOnlyActions: RoomAction[] = ["plant", "monitor", "mug"];

export default function InteractiveRoom({ focusActions }: { focusActions?: FocusActions }) {
  const decor = useStudioStore((state) => state.room.decor);
  const toggleLamp = useStudioStore((state) => state.toggleLamp);
  const [command, setCommand] = useState<CameraCommand | null>(null);
  const [hovered, setHovered] = useState<RoomAction | null>(null);
  const [focused, setFocused] = useState<RoomAction | null>(null);
  const [message, setMessage] = useState("");
  const [plantPulse, setPlantPulse] = useState(0);
  const [roomUnavailable, setRoomUnavailable] = useState(false);
  const messageTimeout = useRef<number | undefined>(undefined);
  const lastWheel = useRef(-Infinity);
  const gesture = useRef({ pointers: new Set<number>(), x: 0, y: 0, blocked: false });

  useEffect(() => () => window.clearTimeout(messageTimeout.current), []);

  const available: RoomAction[] = [];
  if (decor.lamp) available.push("lamp");
  if (focusActions) available.push("monitor");
  available.push("window");
  if (focusActions) {
    available.push("notebook");
    if (decor.mug) available.push("mug");
    available.push("shelf");
  }
  if (decor.plant) available.push("plant");
  const hoveredObject = hovered && available.includes(hovered) ? hovered : null;
  const focusedObject = focused && available.includes(focused) ? focused : null;
  const tooltipObject = hoveredObject ?? focusedObject;

  function onAction(id: RoomAction) {
    if (!available.includes(id)) return;
    const result = runRoomAction(id, {
      ...focusActions,
      toggleLamp: () => {
        toggleLamp();
        return useStudioStore.getState().lampOn ? "Desk lamp on" : "Desk lamp off";
      },
      cycleLighting,
      animatePlant: () => setPlantPulse((value) => value + 1),
    });
    window.clearTimeout(messageTimeout.current);
    setMessage(result ?? "");
    if (result) messageTimeout.current = window.setTimeout(() => setMessage(""), 3500);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    if (state.pointers.size === 0) {
      state.x = event.clientX;
      state.y = event.clientY;
      state.blocked = false;
    } else {
      state.blocked = true;
    }
    state.pointers.add(event.pointerId);
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    if (!state.pointers.has(event.pointerId)) return;
    if (Math.hypot(event.clientX - state.x, event.clientY - state.y) > 5) {
      state.blocked = true;
      setHovered(null);
    }
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    gesture.current.pointers.delete(event.pointerId);
  }

  return (
    <>
      <div
        className="room-interactive-stage"
        data-unavailable={roomUnavailable || undefined}
        data-hotspot={Boolean(hoveredObject)}
        onPointerDownCapture={pointerDown}
        onPointerMoveCapture={pointerMove}
        onPointerUpCapture={pointerEnd}
        onLostPointerCapture={pointerEnd}
        onPointerCancelCapture={(event) => {
          pointerEnd(event);
          gesture.current.blocked = true;
          setHovered(null);
        }}
        onPointerLeave={() => setHovered(null)}
        onWheelCapture={() => {
          lastWheel.current = performance.now();
          setHovered(null);
        }}
      >
        <SceneGuard onUnavailable={setRoomUnavailable} fallback={<div className="scene-fallback">
          <p role="status">3D room is unavailable.</p>
        </div>}>
          <RoomScene
            cameraCommand={command}
            available={available}
            onAction={onAction}
            onHover={(id) => {
              const state = gesture.current;
              if (!id || !state.blocked || state.pointers.size === 0) setHovered(id);
            }}
            canClick={() => !gesture.current.blocked && performance.now() - lastWheel.current > 140}
            onCameraChange={() => {
              if (gesture.current.pointers.size > 0) {
                gesture.current.blocked = true;
                setHovered(null);
              }
            }}
            plantPulse={plantPulse}
          />
        </SceneGuard>
        <div className={roomUnavailable ? "room-fallback-controls scene-fallback-actions" : undefined}>
          {available.filter((id) => !roomUnavailable || !sceneOnlyActions.includes(id)).map((id) => (
            <button
              key={id}
              type="button"
              className={roomUnavailable ? "mode-button" : "room-keyboard-object"}
              onFocus={() => {
                setMessage("");
                setHovered(null);
                setFocused(id);
              }}
              onBlur={() => setFocused(null)}
              onClick={() => onAction(id)}
            >
              {roomActionLabels[id]}
            </button>
          ))}
        </div>
        <div className="room-interaction-hint" role="status">
          {message || (tooltipObject ? roomActionLabels[tooltipObject] : "")}
        </div>
      </div>
      {!roomUnavailable && <CameraToolbar
        label="Room camera"
        onCamera={(action) => setCommand((previous) => ({ action, seq: (previous?.seq ?? 0) + 1 }))}
      />}
    </>
  );
}
