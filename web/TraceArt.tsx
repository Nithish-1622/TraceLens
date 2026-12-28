import { profile } from "./service";
const diamond = "M-68 0 -1 -35 68 0 0 35Z";
function Unit({
  name,
  x,
  y,
  count,
  ms,
  failed = false,
}: {
  name: string;
  x: number;
  y: number;
  count: number;
  ms: number;
  failed?: boolean;
}) {
  const { Icon, color } = profile(name);
  const light = failed ? "#ff805f" : color;
  return (
    <g transform={`translate(${x} ${y})`} color={light}>
      <ellipse rx="88" ry="42" fill={light} opacity=".24" filter="url(#fog)" />
      <path
        d={diamond}
        transform="scale(1.22)"
        fill="#0b1026"
        stroke={light}
        strokeOpacity=".5"
      />
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(0 ${-12 - i * 19})`}>
          <path d="M-68 0v15L0 50V35Z" fill="url(#left)" stroke="#555b96" />
          <path d="M0 35v15l68-35V0Z" fill="#121934" stroke="#3b456f" />
          <path
            d="M-67 12 0 47 67 12"
            fill="none"
            stroke={light}
            strokeWidth="2"
            filter="url(#glow)"
          />
          <path
            d="M-58 10l22 11M38 21l4-2m4-2 4-2m4-2 4-2"
            stroke={light}
            strokeWidth="2"
          />
          <path d={diamond} fill="url(#glass)" stroke={light} />
        </g>
      ))}
      <g transform={`translate(0 ${7 - 19 * count})`}>
        <path d={diamond} fill={light} opacity=".25" />
        <path
          d={diamond}
          transform="scale(.82)"
          fill="none"
          stroke={light}
          opacity=".6"
        />
        <g transform="scale(1 .56) rotate(45)">
          <Icon
            x={-24}
            y={-24}
            size={48}
            strokeWidth={1.65}
            filter="url(#glow)"
          />
        </g>
      </g>
      <g transform="translate(0 64)">
        <rect
          x="-77"
          y="-15"
          width="154"
          height="31"
          rx="9"
          stroke="#404966"
          fill="#11172b"
        />
        <circle cx="-64" r="3.5" fill={light} />
        <text x="-54" y="5" fill="#eef1ff" fontSize="14">
          {name}
        </text>
        <text x="65" textAnchor="end" y="5" fill={light} fontSize="13">
          {ms} ms
        </text>
      </g>
    </g>
  );
}
export default function TraceArt({ slow }: { slow: boolean }) {
  return (
    <svg
      className="art"
      viewBox="0 0 660 490"
      role="img"
      aria-label="Example checkout. Gateway calls orders, which checks inventory and requests payment."
    >
      <defs>
        <linearGradient id="glass" x2="1" y2="1">
          <stop stopColor="#505881" />
          <stop offset=".5" stopColor="#1b2547" />
          <stop offset="1" stopColor="#424e7c" />
        </linearGradient>
        <linearGradient id="left">
          <stop stopColor="#313963" />
          <stop offset="1" stopColor="#11162e" />
        </linearGradient>
        <filter id="fog" x="-100%" y="-150%" width="300%" height="400%">
          <feGaussianBlur stdDeviation="20" />
        </filter>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern
          id="lattice"
          width="84"
          height="44"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 22 42 0 84 22 42 44Z"
            fill="none"
            stroke="#8193eb"
            strokeOpacity=".19"
          />
          <circle cx="42" r="1.6" fill="#8098ff" opacity=".55" />
        </pattern>
      </defs>
      <rect
        width="660"
        height="490"
        fill="url(#lattice)"
        style={{
          maskImage: "radial-gradient(ellipse, black 34%,transparent 73%)",
        }}
      />
      {["M104 355L330 237", "M330 237L531 132", "M330 237L555 355"].map(
        (d, i) => (
          <g
            key={d}
            fill="none"
            stroke={
              i === 2 && slow ? "#ff805f" : ["#59deff", "#5affbf", "#ffbc78"][i]
            }
          >
            <path d={d} strokeWidth="7" opacity=".28" filter="url(#glow)" />
            <path d={d} strokeWidth="1.6" />
            <path
              d={d}
              className="pulse"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="12 112"
              style={{ animationDelay: i * -0.45 + "s" }}
            />
          </g>
        ),
      )}
      <Unit name="inventory" x={531} y={132} count={3} ms={14} />
      <Unit name="gateway" x={104} y={355} count={2} ms={slow ? 409 : 62} />
      <Unit name="orders" x={330} y={237} count={4} ms={slow ? 397 : 50} />
      <Unit
        name="payments"
        x={555}
        y={355}
        count={2}
        ms={slow ? 370 : 23}
        failed={slow}
      />
    </svg>
  );
}
