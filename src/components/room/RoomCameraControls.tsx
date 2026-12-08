import { useCallback, useLayoutEffect, useRef, type ComponentRef, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Box3, MathUtils, OrthographicCamera, PerspectiveCamera, Sphere, Vector3, type Group } from "three";
import { fitDistance, fitOrtho, roomZoomRange } from "./roomCamera";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export type CameraCommand = { action: "in" | "out" | "reset"; seq: number };

// Same direction as the original camera at [8, 6.5, 8] looking at [0, 1.6, 0].
const initialDirection = new Vector3(8, 4.9, 8).normalize();

export function RoomCameraControls({ room, command, onChange }: {
  room: RefObject<Group | null>;
  command: CameraCommand | null;
  onChange: () => void;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const lastCommand = useRef<number | null>(null);
  const { camera, size, invalidate } = useThree();
  const reducedMotion = useReducedMotion();

  const fit = useCallback(() => {
    const control = controls.current;
    const model = room.current;
    if (!control || !model) return;
    model.updateWorldMatrix(true, true);
    const bounds = new Box3().setFromObject(model);
    if (bounds.isEmpty()) return;
    const { center, radius } = bounds.getBoundingSphere(new Sphere());

    const damping = control.enableDamping;
    control.enableDamping = false;
    control.update();
    control.target.copy(center);

    if (camera instanceof OrthographicCamera) {
      const { zoom, minZoom, maxZoom } = fitOrtho(camera, bounds, initialDirection);
      camera.zoom = zoom;
      control.minZoom = minZoom;
      control.maxZoom = maxZoom;
      camera.position.copy(center).addScaledVector(initialDirection, Math.max(radius * 3, 1));
      camera.updateProjectionMatrix();
    } else if (camera instanceof PerspectiveCamera) {
      const distance = fitDistance(camera, radius);
      control.minDistance = Math.max(radius * 1.1, distance / roomZoomRange.max);
      control.maxDistance = distance / roomZoomRange.min;
      camera.position.copy(center).addScaledVector(initialDirection, distance);
      camera.updateProjectionMatrix();
    }

    control.update();
    control.enableDamping = damping;
    invalidate();
  }, [camera, invalidate, room]);

  useLayoutEffect(() => {
    if (size.width && size.height) fit();
  }, [fit, size.width, size.height]);

  useLayoutEffect(() => {
    const control = controls.current;
    if (!control || !command || lastCommand.current === command.seq) return;
    lastCommand.current = command.seq;
    if (command.action === "reset") {
      fit();
      return;
    }

    const factor = command.action === "in" ? 1.08 : 1 / 1.08;
    if (camera instanceof OrthographicCamera) {
      camera.zoom = MathUtils.clamp(camera.zoom * factor, control.minZoom, control.maxZoom);
      camera.updateProjectionMatrix();
    } else if (camera instanceof PerspectiveCamera) {
      const offset = camera.position.clone().sub(control.target);
      offset.setLength(MathUtils.clamp(offset.length() / factor, control.minDistance, control.maxDistance));
      camera.position.copy(control.target).add(offset);
    }
    control.update();
    invalidate();
  }, [command, camera, fit, invalidate]);

  return (
    <OrbitControls
      ref={controls}
      onChange={onChange}
      makeDefault
      enableZoom
      enableRotate
      enableDamping={!reducedMotion}
      enablePan={false}
      dampingFactor={0.09}
      rotateSpeed={0.6}
      zoomSpeed={0.5}
      minPolarAngle={0.2}
      maxPolarAngle={Math.PI / 2}
    />
  );
}
