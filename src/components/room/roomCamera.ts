import { MathUtils, Vector3, type Box3, type OrthographicCamera, type PerspectiveCamera } from "three";

const occupancy = 0.78;
const maxOrbitOccupancy = 1.05;
export const roomZoomRange = { min: 0.85, max: 1.20 } as const;

export function fitDistance(camera: PerspectiveCamera, radius: number) {
  const vertical = MathUtils.degToRad(camera.fov) / 2;
  const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
  return Math.max(0.01, radius) / Math.sin(Math.min(vertical, horizontal) * occupancy);
}

export function fitOrtho(camera: OrthographicCamera, bounds: Box3, direction: Vector3) {
  const size = bounds.getSize(new Vector3());
  const right = new Vector3().crossVectors(camera.up, direction).normalize();
  const up = new Vector3().crossVectors(direction, right).normalize();
  const width = Math.abs(right.x) * size.x + Math.abs(right.y) * size.y + Math.abs(right.z) * size.z;
  const height = Math.abs(up.x) * size.x + Math.abs(up.y) * size.y + Math.abs(up.z) * size.z;
  const viewportWidth = camera.right - camera.left;
  const viewportHeight = camera.top - camera.bottom;

  const resetFit = Math.min(
    viewportWidth / Math.max(width, 0.01),
    viewportHeight / Math.max(height, 0.01)
  );
  // Upright orbit can project the full horizontal diagonal, or the full box diagonal vertically.
  const orbitWidth = Math.hypot(size.x, size.z);
  const orbitHeight = Math.hypot(orbitWidth, size.y);
  const orbitFit = Math.min(
    viewportWidth / Math.max(orbitWidth, 0.01),
    viewportHeight / Math.max(orbitHeight, 0.01)
  );
  const zoom = Math.min(occupancy * resetFit, orbitFit);

  return {
    zoom,
    minZoom: zoom * roomZoomRange.min,
    maxZoom: Math.min(zoom * roomZoomRange.max, orbitFit * maxOrbitOccupancy),
  };
}
