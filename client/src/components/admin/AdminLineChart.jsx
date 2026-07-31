/**
 * Minimal, dependency-free accessible line chart for time-series data.
 * series: [{ period, value }]
 */
export function AdminLineChart({ title, series, valueFormatter = (v) => v }) {
  if (!series || series.length === 0) {
    return <p className="admin-chart__empty">No data available for this period.</p>;
  }

  const width = 480;
  const height = 200;
  const padding = 32;
  const maxValue = Math.max(...series.map((s) => s.value), 1);
  const stepX = series.length > 1 ? (width - padding * 2) / (series.length - 1) : 0;

  const points = series.map((point, index) => {
    const x = padding + index * stepX;
    const y = height - padding - (point.value / maxValue) * (height - padding * 2);
    return { x, y, ...point };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="admin-chart">
      {title && <h4 className="admin-chart__title">{title}</h4>}
      <svg viewBox={`0 0 ${width} ${height}`} className="admin-chart__svg" aria-hidden="true" focusable="false">
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          className="admin-chart__axis"
        />
        <path d={pathD} className="admin-chart__line" fill="none" />
        {points.map((p) => (
          <circle key={p.period} cx={p.x} cy={p.y} r={3} className="admin-chart__point" />
        ))}
      </svg>

      <table className="sr-only-table">
        <caption className="sr-only">{title || 'Chart data'}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {series.map((point) => (
            <tr key={point.period}>
              <td>{point.period}</td>
              <td>{valueFormatter(point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
