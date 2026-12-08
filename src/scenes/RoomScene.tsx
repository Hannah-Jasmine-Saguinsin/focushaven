import { useRef } from "react";
import { Canvas, events } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import type { Group } from "three";
import { RoomCameraControls, type CameraCommand } from "../components/room/RoomCameraControls";
import { RoomInteractions } from "../components/room/RoomHotspot";
import type { RoomAction } from "../components/room/roomActions";
import Room from "./Room";
import Lighting from "./Lighting";
import { qualityDpr, usePreferencesStore } from "../stores/preferencesStore";

const roomCamera = { position: [8, 6.5, 8] as [number, number, number], near: 0.1, far: 100 };

export default function RoomScene({ cameraCommand, plantPulse, onCameraChange, ...interaction }: {
  cameraCommand: CameraCommand | null;
  plantPulse: number;
  available: RoomAction[];
  onAction: (action: RoomAction) => void;
  onHover: (action: RoomAction | null) => void;
  canClick: () => boolean;
  onCameraChange: () => void;
}) {
  const room = useRef<Group>(null);
  const quality = usePreferencesStore((state) => state.quality);
  const shadows = usePreferencesStore((state) => state.shadows);

  return (
    <Canvas
      shadows={shadows ? "percentage" : false}
      orthographic
      dpr={qualityDpr[quality]}
      frameloop="demand"
      camera={roomCamera}
      gl={{
        antialias: true,
        alpha: true,
      }}
      events={(state) => ({
        ...events(state),
        filter: (hits, { raycaster }) => {
          if (!hits.length || !room.current) return hits;
          // Fiber only raycasts registered event objects. Include walls and other occluders.
          const [surface] = raycaster.intersectObject(room.current, true);
          return surface ? hits.filter((hit) => hit.distance <= surface.distance + 0.001) : hits;
        },
      })}
    >
      <Lighting studio />

      <RoomInteractions.Provider value={interaction}>
        <Room roomRef={room} plantPulse={plantPulse} />
      </RoomInteractions.Provider>

      {shadows && <ContactShadows
        position={[0, -0.32, 0]}
        opacity={0.25}
        scale={12}
        blur={3.5}
        far={5}
        resolution={quality === "Low" ? 256 : 512}
        frames={1}
        color="#826345"
      />}

      <RoomCameraControls room={room} command={cameraCommand} onChange={onCameraChange} />
    </Canvas>
  );
}
