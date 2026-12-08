import { RoundedBox } from "@react-three/drei";
import { useStudioStore } from "../../stores/useStudioStore";
import { StudioMug } from "../StudioDecor";
import { RoomHotspot } from "../../components/room/RoomHotspot";

export default function Desk() {
  const color = useStudioStore((state) => state.room.wood);
  const showMug = useStudioStore((state) => state.room.decor.mug);

  return (
    <group position={[0.2, 0, -1.25]}>
      {/* Desktop */}
      <RoundedBox
        args={[2.8, 0.16, 1.15]}
        radius={0.07}
        position={[0, 1.45, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={color}
          roughness={0.75}
        />
      </RoundedBox>
      {showMug && <RoomHotspot id="mug"><StudioMug position={[1.02, 1.53, 0.24]} /></RoomHotspot>}

      <RoomHotspot id="notebook">
        <group position={[-0.94, 1.53, 0.31]} rotation={[0, 0.16, 0]}>
          <RoundedBox args={[0.42, 0.035, 0.29]} radius={0.015} position={[0, 0.018, 0]} castShadow>
            <meshStandardMaterial color="#f5e9d2" />
          </RoundedBox>
          <RoundedBox args={[0.43, 0.024, 0.30]} radius={0.012} position={[0, 0.043, 0]} castShadow>
            <meshStandardMaterial color="#aa8a63" roughness={0.8} />
          </RoundedBox>
        </group>
      </RoomHotspot>

      {/* Desk side supports */}
      {[-1.23, 1.23].map((x) => (
        <RoundedBox
          key={x}
          args={[0.16, 1.4, 1.05]}
          radius={0.05}
          position={[x, 0.7, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={color} />
        </RoundedBox>
      ))}

      {/* Back support */}
      <RoundedBox
        args={[2.4, 0.3, 0.12]}
        radius={0.03}
        position={[0, 1.15, -0.45]}
        castShadow
      >
        <meshStandardMaterial color={color} />
      </RoundedBox>
    </group>
  );
}
