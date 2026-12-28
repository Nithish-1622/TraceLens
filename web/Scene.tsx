import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Line, RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useRef } from "react";
import { Vector3 } from "three";
import { topology } from "./graph";
import { profile } from "./service";
type XYZ = [number, number, number];
function Tile({
  size,
  at,
  color,
  lit = false,
}: {
  size: XYZ;
  at: XYZ;
  color: string;
  lit?: boolean;
}) {
  return (
    <RoundedBox
      args={size}
      position={at}
      radius={Math.min(0.09, Math.min(...size) / 3)}
      smoothness={2}
    >
      {lit ? (
        <meshBasicMaterial color={color} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.28} />
      )}
    </RoundedBox>
  );
}
function Device({
  name,
  selected,
  active,
}: {
  name: string;
  selected: boolean;
  active: boolean;
}) {
  const { color } = profile(name);
  return (
    <group rotation={[0, -0.38, 0]}>
      <Tile size={[1.65, 0.19, 1.48]} at={[0, -0.21, 0]} color="#243452" />
      <Tile
        size={[1.59, 0.05, 1.42]}
        at={[0, -0.1, 0]}
        color={selected || active ? color : "#505f80"}
        lit
      />
      <Tile size={[1.6, 0.12, 1.43]} at={[0, -0.03, 0]} color="#354565" />
      {["CACHE", "rate-limiter"].includes(name) ? (
        <group>
          {[0, 1, 2, 3].map((i) => (
            <group key={i} position={[-0.48 + i * 0.32, 0.37, 0]}>
              <Tile size={[0.15, 0.7, 1]} at={[0, 0, 0]} color="#16867a" />
              <Tile
                size={[0.16, 0.04, 1]}
                at={[0, 0.34, 0]}
                color="#67fed1"
                lit
              />
            </group>
          ))}
        </group>
      ) : ["QUEUE", "kafka", "message-queue"].includes(name) ? (
        <group>
          <Tile at={[0, 0.22, 0]} size={[1.5, 0.24, 0.76]} color="#425682" />
          {[-0.48, 0, 0.48].map((x) => (
            <Tile
              key={x}
              at={[x, 0.56, 0]}
              size={[0.38, 0.42, 0.46]}
              color="#edac61"
            />
          ))}
        </group>
      ) : ["WORKER", "ticket-mailer"].includes(name) ? (
        <group position={[0, 0.55, 0]}>
          <mesh>
            <torusGeometry args={[0.4, 0.11, 12, 32]} />
            <meshStandardMaterial color="#78bafa" />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
              <Tile at={[0, 0.5, 0]} size={[0.15, 0.2, 0.16]} color="#9fc8ff" />
            </group>
          ))}
        </group>
      ) : name === "EXTERNAL" ? (
        <mesh position={[0, 0.55, 0]}>
          <octahedronGeometry args={[0.65]} />
          <meshStandardMaterial color="#d8a4ff" flatShading />
        </mesh>
      ) : ["gateway", "cdn-edge", "load-balancer"].includes(name) ? (
        <group position={[0, 0.62, 0]}>
          <mesh>
            <sphereGeometry args={[0.58, 40, 28]} />
            <meshStandardMaterial color="#155295" />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0, (i * Math.PI) / 4, 0]}>
              <torusGeometry args={[0.584, 0.013, 8, 48]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ))}
          {[-0.3, 0, 0.3].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[Math.sqrt(0.344 - y * y), 0.012, 8, 48]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ))}
        </group>
      ) : ["payments", "payment-sandbox"].includes(name) ? (
        <group position={[0, 0.56, 0]} rotation={[-0.32, 0, 0]}>
          <Tile size={[1.34, 0.88, 0.13]} color="#da8233" at={[0, 0, 0]} />
          <Tile
            size={[1.34, 0.15, 0.02]}
            color="#382744"
            at={[0, 0.18, 0.07]}
          />
          <Tile
            size={[0.29, 0.2, 0.03]}
            color="#ffe493"
            at={[-0.37, -0.14, 0.07]}
            lit
          />
          <Tile
            size={[0.4, 0.045, 0.02]}
            color="#fff1ca"
            at={[0.32, -0.25, 0.07]}
            lit
          />
        </group>
      ) : (
        [0, 1, 2].map((i) => (
          <group key={i} position={[0, 0.2 + i * 0.32, 0]}>
            {[
              "inventory",
              "booking-db",
              "event-catalog",
              "seat-inventory",
            ].includes(name) ? (
              <>
                <mesh>
                  <cylinderGeometry args={[0.61, 0.61, 0.28, 48]} />
                  <meshStandardMaterial
                    color="#148c80"
                    metalness={0.35}
                    roughness={0.32}
                  />
                </mesh>
                <mesh position={[0, -0.1, 0]}>
                  <cylinderGeometry args={[0.62, 0.62, 0.045, 48]} />
                  <meshBasicMaterial color={color} />
                </mesh>
              </>
            ) : (
              <>
                <Tile
                  size={[1.26, 0.29, 1.05]}
                  at={[0, 0, 0]}
                  color="#6559b8"
                />
                <Tile
                  size={[0.65, 0.05, 0.04]}
                  at={[-0.17, 0, 0.526]}
                  color={color}
                  lit
                />
                <Tile
                  size={[0.085, 0.085, 0.04]}
                  at={[0.46, 0, 0.526]}
                  color="#62ffdb"
                  lit
                />
              </>
            )}
          </group>
        ))
      )}
    </group>
  );
}
function Labels({
  items,
}: {
  items: {
    point: Vector3;
    name: string;
    buttons: Map<string, HTMLButtonElement>;
  }[];
}) {
  useFrame(({ camera, size }) => {
    for (const { buttons, point, name } of items) {
      const label = buttons.get(name);
      if (!label) continue;
      const projected = point.clone().project(camera);
      label.style.left = ((1 + projected.x) * size.width) / 2 + "px";
      label.style.top = ((1 - projected.y) * size.height) / 2 + "px";
    }
  });
  return null;
}
function Fit({
  mode,
  focus,
  reset,
}: {
  mode: string;
  focus: Vector3;
  reset: number;
}) {
  const { width, height } = useThree((s) => s.size);
  const zoom = Math.min(width / 11, height / 6.1);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.zoom = zoom * (mode === "Focus" ? 1.65 : 1);
    camera.position
      .copy(
        mode === "Top down"
          ? new Vector3(0, 14, 0.01)
          : mode === "Isometric"
            ? new Vector3(9, 9, 9)
            : new Vector3(2, 9, 12),
      )
      .add(focus);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
  }, [camera, zoom, mode, reset, focus.x, focus.z]);
  return (
    <OrbitControls
      key={mode + reset + focus.x + ":" + focus.z}
      target={focus}
      enablePan
      minZoom={zoom * 0.6}
      maxZoom={zoom * 3}
      maxPolarAngle={1.48}
    />
  );
}
export default function Scene({
  graph,
  selected,
  choose,
  active,
  flows,
  cameraMode = "Orbit",
  reset = 0,
  kinds,
}: {
  graph: ReturnType<typeof topology>;
  selected: string;
  choose: (n: string) => void;
  active: string[];
  flows?: Map<string, { fraction: number; failed: boolean }>;
  cameraMode?: string;
  reset?: number;
  kinds?: Record<string, string>;
}) {
  const point = (name: string) => {
    const n = graph.nodes.find((n) => n.name === name)!;
    return new Vector3((n.x - 50) / 10, 0, (n.y - 50) / 8);
  };
  const buttons = useRef(new Map<string, HTMLButtonElement>()).current;
  return (
    <>
      <Canvas
        orthographic
        frameloop="demand"
        camera={{ position: [2, 9, 12], zoom: 55 }}
        dpr={[1, 1.5]}
      >
        <hemisphereLight intensity={1.85} groundColor="#7786be" />
        <directionalLight position={[-4, 7, 4]} intensity={3} />
        <directionalLight position={[3, 3, -5]} intensity={4} color="#91c8ff" />
        <gridHelper
          args={[44, 44, "#273956", "#1c2b46"]}
          position={[0, -0.33, 0]}
        />
        {graph.edges.map((e) => {
          const a = point(e.from),
            b = point(e.to),
            signal = flows?.get(e.from + ">" + e.to),
            running = !!signal;
          return (
            <group key={e.from + ">" + e.to}>
              <Line
                points={[a, b]}
                color={
                  signal?.failed ? "#ff737c" : running ? "#52deaf" : "#627495"
                }
                lineWidth={2.5}
              />
              <mesh
                position={a.clone().lerp(b, 0.5)}
                rotation={[0, Math.atan2(b.x - a.x, b.z - a.z), 0]}
              >
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <coneGeometry args={[0.08, 0.24, 8]} />
                  <meshBasicMaterial color={running ? "#66eac6" : "#9babd4"} />
                </mesh>
              </mesh>
              {running &&
                !matchMedia("(prefers-reduced-motion: reduce)").matches && (
                  <mesh position={a.clone().lerp(b, signal!.fraction)}>
                    <sphereGeometry args={[0.085, 10, 8]} />
                    <meshBasicMaterial
                      color={signal?.failed ? "#ff8e89" : "#b4ffeb"}
                    />
                  </mesh>
                )}
            </group>
          );
        })}
        {graph.nodes.map((n) => (
          <group
            key={n.name}
            position={point(n.name)}
            onClick={(e) => {
              e.stopPropagation();
              choose(n.name);
            }}
          >
            <Device
              name={
                kinds?.[n.name] === "DATABASE"
                  ? "inventory"
                  : kinds?.[n.name] === "GATEWAY"
                    ? "gateway"
                    : (kinds?.[n.name] ?? n.name)
              }
              selected={n.name === selected}
              active={active.includes(n.name)}
            />
          </group>
        ))}
        <Fit
          mode={cameraMode}
          reset={reset}
          focus={cameraMode === "Focus" ? point(selected) : new Vector3()}
        />
        <Labels
          items={graph.nodes.map((n) => ({
            buttons,
            name: n.name,
            point: point(n.name).add(new Vector3(0, -0.38, 0.93)),
          }))}
        />
      </Canvas>
      {graph.nodes.map((n) => (
        <button
          key={n.name}
          ref={(el) => {
            if (el) buttons.set(n.name, el);
            else buttons.delete(n.name);
          }}
          className={"node tag " + (selected === n.name ? "on" : "")}
          onClick={() => choose(n.name)}
        >
          <i
            style={{
              background: n.samples.some((s) => s.failed)
                ? "#ff828e"
                : profile(n.name).color,
            }}
          />
          {n.name}
        </button>
      ))}
    </>
  );
}
