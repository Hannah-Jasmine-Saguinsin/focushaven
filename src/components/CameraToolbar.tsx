import { useId } from "react";
import "./CameraToolbar.css";

export function CameraToolbar({ label, onCamera }: {
  label: string;
  onCamera: (action: "out" | "in" | "reset") => void;
}) {
  const tooltipId = useId();

  return (
    <div className="camera-toolbar" role="group" aria-label={label}>
      <div className="camera-zoom" role="group" aria-label="Zoom">
        <button type="button" aria-label="Zoom out" onClick={() => onCamera("out")}>−</button>
        <button type="button" aria-label="Zoom in" onClick={() => onCamera("in")}>+</button>
      </div>
      <div className="camera-reset">
        <button
          type="button"
          aria-label="Reset view"
          aria-describedby={tooltipId}
          onClick={() => onCamera("reset")}
        >
          <span aria-hidden="true">↺</span>
        </button>
        <span id={tooltipId} className="camera-tooltip" role="tooltip">Restore the default view</span>
      </div>
    </div>
  );
}
