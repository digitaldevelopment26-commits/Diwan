type Point = { value: number };

export default function AdminSparkline({
  data,
  color = "#C9774E",
  height = 32,
}: {
  data: Point[];
  color?: string;
  height?: number;
}) {
  if (!data.length) {
    return <svg width="72" height={height} aria-hidden />;
  }

  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 72;
  const step = width / Math.max(data.length - 1, 1);

  const points = data
    .map((d, i) => {
      const x = i * step;
      const y = height - ((d.value - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
