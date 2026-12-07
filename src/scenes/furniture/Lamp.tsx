import { useState } from "react";
import { useCursor } from "@react-three/drei";
import { lightingProfiles, useStudioStore } from "../../stores/useStudioStore";

export default function Lamp() {
  const visible = useStudioStore((state) => state.room.decor.lamp);
  const lampOn = useStudioStore((state) => state.lampOn);
  const toggleLamp = useStudioStore((state) => state.toggleLamp);
  const lighting = useStudioStore((state) => lightingProfiles[state.room.lighting]);
  const [hovered, setHovered] = useState(false);
  useCursor(visible && hovered);
  const lit = visible && lampOn;

  return (
    <group
      position={[-0.85, 1.53, -1.5]}
      visible={visible}
      onClick={(event) => {
        if (!visible) return;
        event.stopPropagation();
        toggleLamp();
      }}
      onPointerOver={() => setHovered(visible)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Lamp base */}
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.2, 0.08, 32]} />
        <meshStandardMaterial color="#71695c" />
      </mesh>

      {/* Lamp pole */}
      <mesh position={[0, 0.33, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.6, 24]} />
        <meshStandardMaterial color="#71695c" />
      </mesh>

      {/* Lamp shade */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.26, 0.35, 32]} />
        <meshStandardMaterial
          color="#f8dfa0"
          emissive="#ffc66d"
          emissiveIntensity={lit ? lighting.lamp : 0}
          roughness={0.8}
        />
      </mesh>

      {/* Functional lighting */}
      {lit && (
        <pointLight
          position={[0, 0.5, 0]}
          color="#ffd48c"
          intensity={1.8 * lighting.lamp / lightingProfiles.Daylight.lamp}
          distance={3}
          decay={2}
        />
      )}
    </group>
  );
}
