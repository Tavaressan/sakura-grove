"use client";

import { Canvas } from "@react-three/fiber";
import { SakuraGroveScene } from "../scene/SakuraGroveScene";

type Props = {
  /** When false the render loop is suspended (off-screen or hidden tab). */
  running: boolean;
  onReady: () => void;
  onContextLost: () => void;
};

export default function SceneCanvas({ running, onReady, onContextLost }: Props) {
  return (
    <Canvas
      frameloop={running ? "always" : "never"}
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.6, 6], fov: 45 }}
      gl={{ antialias: true, powerPreference: "low-power" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          onContextLost();
        });
        onReady();
      }}
    >
      <SakuraGroveScene />
    </Canvas>
  );
}
