// Bounded RFC 4180-style preview. Preserve commas and newlines in quoted cells.
export function csvPreview(text: string, maxRows = 100, maxCols = 32) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  function push() {
    if (row.length < maxCols) row.push(cell);
    cell = "";
  }
  for (let i = 0; i < text.length && rows.length < maxRows; i++) {
    const ch = text[i];
    if (ch === '"' && quoted && text[i + 1] === '"') {
      cell += '"';
      i++;
    } else if (ch === '"' && (quoted || cell === "")) quoted = !quoted;
    else if (!quoted && ch === ",") push();
    else if (!quoted && (ch === "\n" || ch === "\r")) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      push();
      rows.push(row);
      row = [];
    } else if (cell.length < 4096) cell += ch;
  }
  if (rows.length < maxRows && (row.length || cell)) {
    push();
    rows.push(row);
  }
  return rows;
}
