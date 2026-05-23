export type CsvRow = {
  id: number;
  cells: string[];
};

export type ParsedCsv = {
  headers: string[];
  rows: CsvRow[];
  rawRows: string[][];
};

export type NumericColumn = {
  header: string;
  index: number;
  numericCount: number;
  filledCount: number;
  ratio: number;
};

export type ChartPoint = {
  label: string;
  value: number;
  rowId: number;
};

export type ColumnSummary = {
  count: number;
  min: number;
  max: number;
  average: number;
};

export function parseCsv(input: string): ParsedCsv {
  if (typeof input !== "string") {
    throw new TypeError("CSV input must be a string.");
  }

  const text = input.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false;

  const pushField = () => {
    record.push(field);
    field = "";
    fieldStarted = false;
  };

  const pushRecord = () => {
    pushField();
    records.push(record);
    record = [];
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inQuotes) {
      if (char === "\"") {
        if (text[index + 1] === "\"") {
          field += "\"";
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === "\"" && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }

    if (char === ",") {
      pushField();
      continue;
    }

    if (char === "\r" || char === "\n") {
      if (char === "\r" && text[index + 1] === "\n") {
        index += 1;
      }
      pushRecord();
      continue;
    }

    field += char;
    fieldStarted = true;
  }

  if (inQuotes) {
    throw new Error("CSV contains an unterminated quoted field.");
  }

  if (field.length > 0 || fieldStarted || record.length > 0) {
    pushField();
    records.push(record);
  }

  while (records.length > 0 && isBlankRecord(records[records.length - 1])) {
    records.pop();
  }

  if (records.length === 0) {
    return {
      headers: [],
      rows: [],
      rawRows: []
    };
  }

  const headers = normalizeHeaders(records[0]);
  const rows = records.slice(1).map((cells, index) => ({
    id: index + 1,
    cells: headers.map((_, cellIndex) => cells[cellIndex] ?? "")
  }));

  return {
    headers,
    rows,
    rawRows: records
  };
}

export function normalizeHeaders(headers: string[]): string[] {
  const seen = new Map();

  return headers.map((header, index) => {
    const base = header.trim() || `Column ${index + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

export function detectNumericColumns(rows: CsvRow[], headers: string[]): NumericColumn[] {
  return headers
    .map((header, index) => {
      const numericValues = rows
        .map((row) => parseNumericValue(row.cells[index]))
        .filter((value) => Number.isFinite(value));
      const filledCount = rows.filter((row) => String(row.cells[index] ?? "").trim() !== "").length;
      const ratio = filledCount === 0 ? 0 : numericValues.length / filledCount;

      return {
        header,
        index,
        numericCount: numericValues.length,
        filledCount,
        ratio
      };
    })
    .filter((column) => column.numericCount > 0 && column.ratio >= 0.6);
}

export function parseNumericValue(value: number | string | null | undefined): number {
  if (typeof value === "number") {
    return value;
  }

  const normalized = String(value ?? "")
    .trim()
    .replace(/,/g, "");

  if (normalized === "") {
    return Number.NaN;
  }

  const number = Number(normalized);
  return Number.isFinite(number) ? number : Number.NaN;
}

export function buildSeries(rows: CsvRow[], xIndex: number, yIndex: number): ChartPoint[] {
  return rows
    .map((row, index) => ({
      label: String(row.cells[xIndex] ?? index + 1),
      value: parseNumericValue(row.cells[yIndex]),
      rowId: row.id
    }))
    .filter((point) => Number.isFinite(point.value));
}

export function summarizeColumn(rows: CsvRow[], columnIndex: number): ColumnSummary | null {
  const values = rows
    .map((row) => parseNumericValue(row.cells[columnIndex]))
    .filter((value) => Number.isFinite(value));

  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    count: values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    average: total / values.length
  };
}

function isBlankRecord(record: string[]): boolean {
  return record.length === 1 && record[0] === "";
}
