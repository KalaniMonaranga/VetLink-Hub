import { Link } from 'react-router-dom';

/**
 * columns: [{ key, label, render?(row) }]
 * rows: array of data objects, each must include a unique `id` for the key.
 * getRowLink: optional (row) => path — when provided, the first cell becomes
 * a keyboard-accessible link instead of making the whole row clickable.
 */
export function AdminDataTable({ columns, rows, getRowLink, caption, emptyMessage = 'No records found.' }) {
  if (!rows || rows.length === 0) {
    return <p className="admin-data-table__empty">{emptyMessage}</p>;
  }

  return (
    <div className="admin-data-table__wrapper">
      <table className="admin-data-table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column, index) => {
                const content = column.render ? column.render(row) : row[column.key];
                return (
                  <td key={column.key} data-label={column.label}>
                    {index === 0 && getRowLink ? (
                      <Link to={getRowLink(row)} className="admin-data-table__row-link">
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
