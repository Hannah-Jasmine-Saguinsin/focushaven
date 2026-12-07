import { Suspense, useState } from "react";
import { RoundedBox, Text, useCursor } from "@react-three/drei";

interface ClockButtonProps {
  label: string;
  position: [number, number, number];
  color: string;
  onClick?: () => void;
}

export default function ClockButton({
  label,
  position,
  color,
  onClick,
}: ClockButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  return (
    <group
      position={position}
      onPointerOver={onClick && ((event) => {
        event.stopPropagation();
        setHovered(true);
      })}
      onPointerOut={onClick && (() => {
        setHovered(false);
        setPressed(false);
      })}
      onPointerDown={onClick && ((event) => {
        event.stopPropagation();
        setPressed(true);
      })}
      onPointerUp={onClick && (() => setPressed(false))}
      onClick={onClick && ((event) => {
        event.stopPropagation();
        onClick();
      })}
    >
      <group position={[0, 0, pressed ? -0.05 : 0]}>
        <RoundedBox
          args={[0.95, 0.36, 0.18]}
          radius={0.08}
          smoothness={4}
          castShadow
        >
          <meshStandardMaterial
            color={color}
            roughness={0.42}
            emissive={color}
            emissiveIntensity={hovered ? 0.1 : 0}
          />
        </RoundedBox>

        <Suspense fallback={null}>
          <Text
            position={[0, 0, 0.1]}
            fontSize={0.105}
            color="#624832"
            anchorX="center"
            anchorY="middle"
          >
            {label}
          </Text>
        </Suspense>
      </group>
    </group>
  );
}
