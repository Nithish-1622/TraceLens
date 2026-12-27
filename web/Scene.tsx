import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls, Line, RoundedBox } from "@react-three/drei";
import { topology } from "./graph";
export default function Scene({
  graph,
  selected,
  choose,
  active,
}: {
  graph: ReturnType<typeof topology>;
  selected: string;
  choose: (n: string) => void;
  active: string[];
}) {
  const point = (name: string): [number, number, number] => {
    const n = graph.nodes.find((n) => n.name === name)!;
    return [(n.x - 50) / 12, 0, (n.y - 50) / 9];
  };
  return (
    <Canvas frameloop="demand" camera={{ position: [3, 7, 9], fov: 48 }} dpr={[1, 1.5]}>
      <ambientLight intensity={1.6} />
      <directionalLight position={[1, 6, 2]} intensity={3} />
      <gridHelper
        args={[32, 32, "#394052", "#272d38"]}
        position={[0, -0.38, 0]}
      />
      {graph.edges.map((e) => (
        <Line
          key={e.from + ">" + e.to}
          points={[point(e.from), point(e.to)]}
          color={active.includes(e.to) ? "#68edc2" : "#899cff"}
          lineWidth={2}
        />
      ))}
      {graph.nodes.map((n) => (
        <group key={n.name} position={point(n.name)}>
          <RoundedBox
            args={[1.45, 0.68, 1.2]}
            radius={0.12}
            onClick={() => choose(n.name)}
          >
            <meshStandardMaterial
              color={
                active.includes(n.name)
                  ? "#42bd94"
                  : selected === n.name
                    ? "#8291f8"
                    : "#475573"
              }
            />
          </RoundedBox>
          <Html center position={[0, 0.65, 0]}>
            <button onClick={() => choose(n.name)}>{n.name}</button>
          </Html>
        </group>
      ))}
      <OrbitControls enablePan={false} minDistance={3} maxDistance={22} />
    </Canvas>
  );
}
