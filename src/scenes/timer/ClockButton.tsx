import { Suspense, useState } from "react";
import { RoundedBox, Text, useCursor } from "@react-three/drei";
import labelFont from "@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff?url";

interface ClockButtonProps {
  label: string;
  position: [number, number, number];
  color: string;
  onClick?: () => void;
  canActivate?: () => boolean;
}

export default function ClockButton({
  label,
  position,
  color,
  onClick,
  canActivate,
}: ClockButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  useCursor(Boolean(onClick) && hovered);

  return (
    <group position={position}>
      {onClick && (
        <mesh
          position={[0, 0, 0.09]}
          onPointerOver={(event) => {
            event.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => {
            setHovered(false);
            setPressed(false);
          }}
          onPointerDown={(event) => {
            event.stopPropagation();
            setPressed(true);
          }}
          onPointerUp={() => setPressed(false)}
          onClick={(event) => {
            event.stopPropagation();
            if (event.delta <= 5 && (canActivate?.() ?? true)) onClick();
          }}
        >
          {/* A stationary, front-facing hit surface stays clickable while the button moves. */}
          <planeGeometry args={[0.95, 0.36]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
      <group position={[0, 0, onClick && pressed ? -0.05 : 0]}>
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
            emissiveIntensity={onClick && hovered ? 0.1 : 0}
          />
        </RoundedBox>

        <Suspense fallback={null}>
          <Text
            font={labelFont}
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
