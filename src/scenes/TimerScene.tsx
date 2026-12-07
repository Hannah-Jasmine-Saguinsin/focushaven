import { useImperativeHandle, useLayoutEffect, useRef, type ComponentRef, type Ref } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
} from "@react-three/drei";

import { OrthographicCamera } from "three";

import Clock from "./timer/Clock";
import Lighting from "./Lighting";

export interface TimerView {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

const clockTarget: [number, number, number] = [0, 1.3, 0];

function ClockOrbit({ viewRef }: { viewRef?: Ref<TimerView> }) {
  const { camera, size, invalidate } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const previousBaseZoom = useRef(0);
  const baseZoom = Math.min(size.width, size.height) / 5.8;
  const minZoom = baseZoom * 0.65;
  // The clock's 4.8-unit bounding diameter fits at maximum zoom at every orbit angle.
  const maxZoom = baseZoom * 1.1;

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!(camera instanceof OrthographicCamera) || !controls || baseZoom <= 0) return;
    const previous = previousBaseZoom.current;
    camera.zoom = previous
      ? Math.min(maxZoom, Math.max(minZoom, camera.zoom * baseZoom / previous))
      : baseZoom;
    camera.updateProjectionMatrix();

    // Resize the saved fit zoom while retaining the original reset orientation.
    if (previous) {
      controls.zoom0 = baseZoom;
    } else {
      controls.update();
      controls.saveState();
    }
    previousBaseZoom.current = baseZoom;
    invalidate();
  }, [camera, baseZoom, minZoom, maxZoom, invalidate]);

  useImperativeHandle(viewRef, () => ({
    zoomIn: () => controlsRef.current?.dollyIn(0.9),
    zoomOut: () => controlsRef.current?.dollyOut(0.9),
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
  }), [invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={clockTarget}
      enableRotate
      enableDamping
      enableZoom
      enablePan={false}
      minZoom={minZoom}
      maxZoom={maxZoom}
      dampingFactor={0.08}
      rotateSpeed={0.6}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI / 2}
    />
  );
}

export default function TimerScene({ readOnly = false, viewRef }: {
  readOnly?: boolean;
  viewRef?: Ref<TimerView>;
}) {
  return (
    <Canvas
      shadows
      orthographic
      dpr={[1, 1.5]}
      frameloop="demand"
      camera={{
        position: [3, 3, 10],
        near: 0.1,
        far: 100,
      }}
      gl={{
        antialias: true,
        alpha: true,
      }}
    >
      <Lighting />

      <Clock readOnly={readOnly} />

      <ContactShadows
        position={[0, -0.03, 0]}
        opacity={0.25}
        scale={7}
        blur={3}
        far={4}
        resolution={256}
        frames={1}
        color="#826345"
      />

      <ClockOrbit viewRef={viewRef} />
    </Canvas>
  );
}
