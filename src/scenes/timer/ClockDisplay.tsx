import { useEffect, useLayoutEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";

export function formatClock(seconds: number) {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0;
  const minutes = String(Math.floor(safe / 60)).padStart(2, "0");
  return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}

const width = 260;
const height = 90;
const digitsFont = '500 52px "JetBrains Mono", monospace';
const modeFont = '400 10px "JetBrains Mono", monospace';

export default function ClockDisplay({ display, mode, status, color }: {
  display: string;
  mode: string;
  status: string;
  color: string;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const [texture] = useState(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  });

  useLayoutEffect(() => {
    const canvas: HTMLCanvasElement = texture.image;
    const context = canvas.getContext("2d");
    if (!context) return;
    let cancelled = false;

    function draw() {
      if (!context || cancelled) return;
      context.setTransform(2, 0, 0, 2, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = color;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.letterSpacing = "3px";

      context.font = modeFont;
      context.globalAlpha = 0.8;
      context.fillText(mode, width / 2, 12);

      context.font = digitsFont;
      context.globalAlpha = 1;
      context.fillText(display, width / 2, 44);

      context.font = '400 8px "JetBrains Mono", monospace';
      context.letterSpacing = "2px";
      context.globalAlpha = 0.65;
      context.fillText(status, width / 2, 78);

      texture.needsUpdate = true;
      invalidate();
    }

    draw();
    const fonts = document.fonts;
    if (fonts && (!fonts.check(digitsFont) || !fonts.check(modeFont))) {
      void Promise.all([fonts.load(digitsFont), fonts.load(modeFont)]).then(draw, () => {});
    }
    return () => { cancelled = true; };
  }, [texture, display, mode, status, color, invalidate]);

  useEffect(() => () => texture.dispose(), [texture]);

  // The screen's rounded geometry reaches z = 0.72.
  return (
    <mesh position={[0, 0.25, 0.724]}>
      <planeGeometry args={[1.95, 0.675]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
