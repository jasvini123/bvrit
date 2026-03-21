export const MedTable = ({ title, rows, onChange, columns }) => {
  const safeRows = Array.isArray(rows) ? rows : [];

  const addRow = () => {
    onChange([
      ...safeRows,
      columns.reduce((acc, c) => {
        acc[c.key] = "";
        return acc;
      }, {})
    ]);
  };

  const removeRow = (idx) => {
    onChange(safeRows.filter((_, i) => i !== idx));
  };

  const updateCell = (idx, key, value) => {
    onChange(
      safeRows.map((r, i) => (i === idx ? { ...r, [key]: value } : r))
    );
  };

  return (
    <div className="table-card">
      <div className="table-header">
        <h3>{title}</h3>
        <button type="button" className="btn-secondary" onClick={addRow}>
          Add
        </button>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {safeRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="muted-cell">
                  No items yet.
                </td>
              </tr>
            ) : (
              safeRows.map((r, idx) => (
                <tr key={idx}>
                  {columns.map((c) => (
                    <td key={c.key}>
                      <input
                        value={r?.[c.key] ?? ""}
                        onChange={(e) => updateCell(idx, c.key, e.target.value)}
                        placeholder={c.placeholder || ""}
                      />
                    </td>
                  ))}
                  <td className="cell-actions">
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => removeRow(idx)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

