export default function Chart({ title, points, max, unit, color }) {
  const last = points.at(-1)
  const path = points
    .map((p, i) => `${(p.x / 250) * 300},${80 - (Math.min(p.y, max) / max) * 76}`)
    .join(' ')
  return (
    <div className="card">
      <div className="label">{title}</div>
      <svg viewBox="0 0 300 80" preserveAspectRatio="none" className="chart" role="img" aria-label={title}>
        <polyline points={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="axis">
        <span>0 min</span>
        <span>{last ? `${last.y.toFixed(0)} ${unit} now` : ''}</span>
        <span>250 min</span>
      </div>
    </div>
  )
}
