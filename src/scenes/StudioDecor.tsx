import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import { useReducedMotion } from "../hooks/useReducedMotion";

type Position = [number, number, number];

export function StudioPlant({ position, pulse }: { position: Position; pulse: number }) {
  const plant = useRef<Group>(null);
  const start = useRef<number | null>(null);
  const previousPulse = useRef(pulse);
  const invalidate = useThree((state) => state.invalidate);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion && plant.current) {
      start.current = null;
      plant.current.rotation.z = 0;
      invalidate();
    }
    if (previousPulse.current === pulse) return;
    previousPulse.current = pulse;
    if (reducedMotion) return;
    start.current = performance.now();
    invalidate();
  }, [pulse, invalidate, reducedMotion]);

  useFrame(() => {
    if (!plant.current || start.current === null) return;
    const progress = Math.min((performance.now() - start.current) / 500, 1);
    plant.current.rotation.z = progress === 1 ? 0 : 0.12 * Math.sin(progress * Math.PI * 4) * (1 - progress);
    if (progress === 1) start.current = null;
    else invalidate();
  });

  return (
    <group ref={plant} position={position}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.10, 0.24, 24]} />
        <meshStandardMaterial color="#B99470" />
      </mesh>
      <mesh position={[0, 0.245, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.025, 24]} />
        <meshStandardMaterial color="#79674E" />
      </mesh>
      {[-0.8, -0.4, 0, 0.4, 0.8].map((angle, index) => (
        <mesh
          key={angle}
          position={[Math.sin(angle) * 0.12, 0.36, Math.cos(index * 2) * 0.07]}
          rotation={[0, index * 1.2, angle]}
          scale={[0.65, 1.8, 0.55]}
          castShadow
        >
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshStandardMaterial color="#8E9E75" />
        </mesh>
      ))}
    </group>
  );
}

export function StudioMug({ position }: { position: Position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.055, 0.14, 24]} />
        <meshStandardMaterial color="#F3E4C5" />
      </mesh>
      <mesh position={[0, 0.141, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.052, 24]} />
        <meshStandardMaterial color="#78553D" />
      </mesh>
      <mesh position={[0.075, 0.075, 0]}>
        <torusGeometry args={[0.038, 0.009, 8, 20]} />
        <meshStandardMaterial color="#F3E4C5" />
      </mesh>
    </group>
  );
}
