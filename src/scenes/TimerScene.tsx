import { useImperativeHandle, useLayoutEffect, useRef, type ComponentRef, type Ref, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
} from "@react-three/drei";

import { Box3, OrthographicCamera, Sphere, Vector3, type Group, type Object3D } from "three";

import Clock from "./timer/Clock";
import Lighting from "./Lighting";
import { qualityDpr, usePreferencesStore } from "../stores/preferencesStore";
import { useReducedMotion } from "../hooks/useReducedMotion";
import ClockFallback from "../components/timer/ClockFallback";
import SceneGuard from "./SceneGuard";

export interface TimerView {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

const clockTarget: [number, number, number] = [0, 1.3, 0];
const clockCamera = { position: [3, 3, 10] as [number, number, number], near: 0.1, far: 100 };

export function clockZoomBounds(camera: OrthographicCamera, model: Object3D) {
  model.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(model);
  const sphere = bounds.getBoundingSphere(new Sphere());
  const size = bounds.getSize(new Vector3());
  // Orbit stays upright. Only the horizontal diagonal can project onto the horizontal axis.
  const horizontal = Math.max(Math.hypot(size.x, size.z), 0.001);
  const diameter = Math.max(sphere.radius * 2, 0.001);
  const fit = Math.min(
    (camera.right - camera.left) / horizontal,
    (camera.top - camera.bottom) / diameter
  );
  return { target: sphere.center, initial: fit * 0.74, min: fit * 0.48, max: fit * 0.94 };
}

function ClockOrbit({ viewRef, modelRef }: { viewRef?: Ref<TimerView>; modelRef: RefObject<Group | null> }) {
  const { camera, size, invalidate } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const previousInitialZoom = useRef(0);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    const model = modelRef.current;
    if (!(camera instanceof OrthographicCamera) || !controls || !model || !size.width || !size.height) return;

    const { target, initial, min, max } = clockZoomBounds(camera, model);
    const previous = previousInitialZoom.current;
    controls.minZoom = min;
    controls.maxZoom = max;
    if (!previous) {
      camera.position.add(target).sub(controls.target);
      controls.target.copy(target);
    }
    camera.zoom = previous
      ? Math.min(max, Math.max(min, camera.zoom * initial / previous))
      : initial;
    camera.updateProjectionMatrix();

    // Resize the saved fit zoom while retaining the original reset orientation.
    if (previous) {
      controls.zoom0 = initial;
    } else {
      controls.update();
      controls.saveState();
    }
    previousInitialZoom.current = initial;
    invalidate();
  }, [camera, size.width, size.height, modelRef, invalidate]);

  function zoom(factor: number) {
    const controls = controlsRef.current;
    if (!(camera instanceof OrthographicCamera) || !controls) return;
    camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, camera.zoom * factor));
    camera.updateProjectionMatrix();
    invalidate();
  }

  useImperativeHandle(viewRef, () => ({
    zoomIn: () => zoom(1.18),
    zoomOut: () => zoom(1 / 1.18),
    reset: () => {
      const controls = controlsRef.current;
      if (!controls) return;
      const damping = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.reset();
      controls.enableDamping = damping;
      invalidate();
    },
  }));

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={clockTarget}
      enableRotate
      enableDamping={!reducedMotion}
      enableZoom
      enablePan={false}
      dampingFactor={0.08}
      rotateSpeed={0.6}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI / 2}
    />
  );
}

export default function TimerScene({ readOnly = false, viewRef, canActivate, onUnavailable }: {
  readOnly?: boolean;
  viewRef?: Ref<TimerView>;
  canActivate?: () => boolean;
  onUnavailable?: (unavailable: boolean) => void;
}) {
  const modelRef = useRef<Group>(null);
  const quality = usePreferencesStore((state) => state.quality);
  const shadows = usePreferencesStore((state) => state.shadows);

  return (
    <SceneGuard fallback={<ClockFallback readOnly={readOnly} />} onUnavailable={onUnavailable}>
      <Canvas
        shadows={shadows ? "percentage" : false}
        orthographic
        dpr={qualityDpr[quality]}
        frameloop="demand"
        camera={clockCamera}
        gl={{
          antialias: true,
          alpha: true,
        }}
      >
        <Lighting />

        <Clock readOnly={readOnly} modelRef={modelRef} canActivate={canActivate} />

        {shadows && <ContactShadows
          position={[0, -0.03, 0]}
          opacity={0.31}
          scale={7}
          blur={3.6}
          far={4}
          resolution={quality === "Low" ? 128 : 256}
          frames={1}
          color="#826345"
        />}

        <ClockOrbit viewRef={viewRef} modelRef={modelRef} />
      </Canvas>
    </SceneGuard>
  );
}
