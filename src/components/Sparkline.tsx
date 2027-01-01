interface SparklineProps {
  data: number[];
  max?: number;
  color: string;
  height?: number;
}

export function Sparkline({
  data,
  max = 100,
  color,
  height = 56,
}: SparklineProps) {
  const width = 260;
  const safeMax = Math.max(max, 1);
  const points = data.length > 1 ? data : [0, ...data];

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width;
    const clamped = Math.min(Math.max(val, 0), safeMax);
    const y = height - (clamped / safeMax) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(" L ")}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;
  const gradId = `spark-${color.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{
        width: "100%",
        flex: 1,
        display: "block",
        overflow: "visible",
      }}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
