import { RoundedBox } from "@react-three/drei";
import type { Ref } from "react";
import type { Group } from "three";
import { RoomHotspot } from "../components/room/RoomHotspot";

import Desk from "./furniture/Desk";
import Chair from "./furniture/Chair";
import Computer from "./furniture/Computer";
import Bookshelf from "./furniture/Bookshelf";
import Lamp from "./furniture/Lamp";
import Window from "./furniture/Window";

import { useStudioStore } from "../stores/useStudioStore";

export default function Room({ roomRef, plantPulse }: { roomRef: Ref<Group>; plantPulse: number }) {
  const wallColor = useStudioStore(
    (state) => state.room.wall
  );

  const floorColor = useStudioStore(
    (state) => state.room.floor
  );
  const showLamp = useStudioStore((state) => state.room.decor.lamp);

  return (
    <group ref={roomRef}>
      {/* Rounded miniature room platform */}
      <RoundedBox
        args={[5.2, 0.3, 4.6]}
        radius={0.14}
        smoothness={6}
        position={[0, -0.15, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={floorColor}
          roughness={0.85}
        />
      </RoundedBox>

      {/* Back wall */}
      <RoundedBox
        args={[5.2, 3.7, 0.22]}
        radius={0.1}
        smoothness={6}
        position={[0, 1.85, -2.2]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={wallColor}
          roughness={0.95}
        />
      </RoundedBox>

      {/* Left wall */}
      <RoundedBox
        args={[0.22, 3.7, 4.6]}
        radius={0.1}
        smoothness={6}
        position={[-2.5, 1.85, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={wallColor}
          roughness={0.95}
        />
      </RoundedBox>

      {/* Furniture */}
      <Desk />
      <Chair />
      <Computer />
      <RoomHotspot id="shelf"><Bookshelf plantPulse={plantPulse} /></RoomHotspot>
      {showLamp && <RoomHotspot id="lamp"><Lamp /></RoomHotspot>}
      <RoomHotspot id="window"><Window /></RoomHotspot>

      {/* Minimal wall decoration */}
      <RoundedBox
        args={[0.8, 0.65, 0.08]}
        radius={0.04}
        position={[0.5, 2.95, -2.04]}
      >
        <meshStandardMaterial color="#b99b76" />
      </RoundedBox>

      <mesh position={[0.5, 2.95, -1.99]}>
        <planeGeometry args={[0.68, 0.53]} />
        <meshStandardMaterial color="#fff4da" />
      </mesh>
    </group>
  );
}
