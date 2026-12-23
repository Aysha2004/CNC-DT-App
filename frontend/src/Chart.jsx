// Line chart over the 250-minute run. `lines` draws dashed warning levels.
export default function Chart({ title, points, max, unit, color, lines = [] }) {
  const last = points.at(-1)
  const y = (value) => 80 - (Math.min(value, max) / max) * 76
  const path = points.map((p) => `${(p.x / 250) * 300},${y(p.y)}`).join(' ')
  return (
    <div className="card">
      <div className="label">{title}</div>
      <svg viewBox="0 0 300 80" preserveAspectRatio="none" className="chart" role="img" aria-label={title}>
        {lines.map((l) => (
          <line key={l.label} x1="0" x2="300" y1={y(l.value)} y2={y(l.value)} stroke={l.color}
            strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        ))}
        <polyline points={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="axis">
        <span>0 min</span>
        <span>{last ? `${last.y.toFixed(0)} ${unit} now` : ''}</span>
        <span>250 min</span>
      </div>
      {lines.length > 0 && (
        <div className="legend">
          {lines.map((l) => <span key={l.label} style={{ color: l.color }}>┄ {l.label}</span>)}
        </div>
      )}
    </div>
  )
}
