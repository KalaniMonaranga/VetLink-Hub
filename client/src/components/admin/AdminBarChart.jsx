/**
 * Minimal, dependency-free accessible bar chart.
 * data: [{ label, value }]
 * Renders an SVG chart (aria-hidden, decorative) alongside a real HTML
 * table with the same data so screen reader users get an accessible
 * summary rather than relying on the visual chart.
 */
export function AdminBarChart({ title, data, valueFormatter = (v) => v }) {
  if (!data || data.length === 0) {
    return <p className="admin-chart__empty">No data available for this period.</p>;
  }

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const barHeight = 28;
  const gap = 10;
  const chartHeight = data.length * (barHeight + gap);
  const chartWidth = 400;
  const labelWidth = 120;
  const barAreaWidth = chartWidth - labelWidth;

  return (
    <div className="admin-chart">
      {title && <h4 className="admin-chart__title">{title}</h4>}
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="admin-chart__svg"
        aria-hidden="true"
        focusable="false"
      >
        {data.map((item, index) => {
          const barWidth = (item.value / maxValue) * barAreaWidth;
          const y = index * (barHeight + gap);
          return (
            <g key={item.label}>
              <text x={0} y={y + barHeight / 2 + 4} className="admin-chart__label">
                {item.label.length > 16 ? `${item.label.slice(0, 15)}…` : item.label}
              </text>
              <rect
                x={labelWidth}
                y={y}
                width={Math.max(barWidth, 2)}
                height={barHeight}
                rx={4}
                className="admin-chart__bar"
              />
              <text x={labelWidth + barWidth + 6} y={y + barHeight / 2 + 4} className="admin-chart__value">
                {valueFormatter(item.value)}
              </text>
            </g>
          );
        })}
      </svg>

      <table className="sr-only-table">
        <caption className="sr-only">{title || 'Chart data'}</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.label}>
              <td>{item.label}</td>
              <td>{valueFormatter(item.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
