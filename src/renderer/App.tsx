import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Database,
  FileUp,
  LineChart as LineChartIcon,
  Search,
  ScatterChart as ScatterChartIcon
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import {
  buildSeries,
  detectNumericColumns,
  parseCsv,
  summarizeColumn
} from "../shared/csv";
import type { ColumnSummary, CsvRow, NumericColumn, ParsedCsv } from "../shared/csv";
import { formatInteger, formatNumber } from "./shared/formatters";

const sampleCsv = `Month,Revenue,Cost,Customers
Jan,12800,8200,320
Feb,14250,8700,356
Mar,15100,9300,372
Apr,16880,9900,410
May,18400,10450,438
Jun,20120,11200,466`;

type ChartType = "bar" | "line" | "scatter";
type SortDirection = "asc" | "desc";

type SortState = {
  index: number | null;
  direction: SortDirection;
};

type AppState = {
  dataset: ParsedCsv | null;
  fileName: string;
  status: string;
  query: string;
  sort: SortState;
  page: number;
  pageSize: number;
  chartType: ChartType;
  xIndex: number | null;
  yIndex: number | null;
  numericColumns: NumericColumn[];
};

const initialState: AppState = {
  dataset: null,
  fileName: "No CSV loaded",
  status: "Ready",
  query: "",
  sort: { index: null, direction: "asc" },
  page: 1,
  pageSize: 50,
  chartType: "bar",
  xIndex: null,
  yIndex: null,
  numericColumns: []
};

export function App(): ReactElement {
  const [state, setState] = useState<AppState>(initialState);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadCsv = useCallback((content: string, name: string) => {
    try {
      const dataset = parseCsv(content);
      const numericColumns = detectNumericColumns(dataset.rows, dataset.headers);

      setState((current) => ({
        ...current,
        dataset,
        fileName: name,
        status: "Loaded",
        query: "",
        sort: { index: null, direction: "asc" },
        page: 1,
        xIndex: dataset.headers.length > 0 ? 0 : null,
        yIndex: numericColumns[0]?.index ?? null,
        numericColumns
      }));
    } catch (error) {
      console.error(error);
      setState((current) => ({
        ...current,
        status: error instanceof Error ? error.message : "Unable to load CSV"
      }));
    }
  }, []);

  const openFromDialog = useCallback(async () => {
    try {
      if (window.flatView?.openCsvFile) {
        const result = await window.flatView.openCsvFile();

        if (!result || result.canceled) {
          return;
        }

        loadCsv(result.content, result.fileName);
        return;
      }

      fileInputRef.current?.click();
    } catch (error) {
      console.error(error);
      setState((current) => ({
        ...current,
        status: error instanceof Error ? error.message : "Unable to open CSV"
      }));
    }
  }, [loadCsv]);

  useEffect(() => {
    return window.flatView?.onOpenCsvRequest(openFromDialog);
  }, [openFromDialog]);

  const openFromFile = useCallback(
    async (file: File | undefined) => {
      if (!file) {
        return;
      }

      try {
        loadCsv(await file.text(), file.name);
      } catch (error) {
        console.error(error);
        setState((current) => ({
          ...current,
          status: error instanceof Error ? error.message : "Unable to read file"
        }));
      }
    },
    [loadCsv]
  );

  const filteredRows = useMemo(() => {
    return getFilteredRows(state.dataset?.rows ?? [], state.query, state.sort);
  }, [state.dataset, state.query, state.sort]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / state.pageSize));
  const currentPage = Math.min(state.page, totalPages);
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * state.pageSize;
    return filteredRows.slice(start, start + state.pageSize);
  }, [currentPage, filteredRows, state.pageSize]);

  const chartSeries = useMemo(() => {
    if (state.xIndex === null || state.yIndex === null) {
      return [];
    }

    return buildSeries(filteredRows, state.xIndex, state.yIndex).slice(0, 240);
  }, [filteredRows, state.xIndex, state.yIndex]);

  const columnSummary = useMemo(() => {
    if (state.yIndex === null) {
      return null;
    }

    return summarizeColumn(filteredRows, state.yIndex);
  }, [filteredRows, state.yIndex]);

  const headers = state.dataset?.headers ?? [];

  const updateSort = (index: number): void => {
    setState((current) => ({
      ...current,
      sort:
        current.sort.index === index
          ? { index, direction: current.sort.direction === "asc" ? "desc" : "asc" }
          : { index, direction: "asc" },
      page: 1
    }));
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div>
            <h1>FlatView</h1>
            <p>{state.fileName}</p>
          </div>
        </div>

        <div className="toolbar">
          <button className="icon-button primary-action" type="button" onClick={openFromDialog}>
            <FileUp size={18} />
            <span>Open CSV</span>
          </button>
          <button className="icon-button" type="button" onClick={() => loadCsv(sampleCsv, "sample-sales.csv")}>
            <Database size={18} />
            <span>Sample</span>
          </button>
          <input
            ref={fileInputRef}
            className="file-input"
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            onChange={(event) => {
              openFromFile(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </div>
      </header>

      <main className="workspace">
        <section className="data-section">
          <SummaryStrip
            rowCount={state.dataset?.rows.length ?? 0}
            columnCount={headers.length}
            numericCount={state.numericColumns.length}
            status={state.status}
          />

          <div className="table-actions">
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                placeholder="Filter rows"
                value={state.query}
                onChange={(event) =>
                  setState((current) => ({
                    ...current,
                    query: event.currentTarget.value,
                    page: 1
                  }))
                }
              />
            </label>
            <label className="select-field compact">
              <span>Rows</span>
              <select
                value={state.pageSize}
                onChange={(event) =>
                  setState((current) => ({
                    ...current,
                    pageSize: Number(event.currentTarget.value),
                    page: 1
                  }))
                }
              >
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={250}>250</option>
                <option value={500}>500</option>
              </select>
            </label>
          </div>

          <div
            className={`table-frame${isDragging ? " drag-over" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              openFromFile(event.dataTransfer.files[0]);
            }}
          >
            <DataTable headers={headers} rows={pageRows} sort={state.sort} onSort={updateSort} />
          </div>

          <footer className="pager">
            <button
              className="icon-only"
              type="button"
              title="Previous page"
              disabled={currentPage <= 1 || filteredRows.length === 0}
              onClick={() => setState((current) => ({ ...current, page: Math.max(1, current.page - 1) }))}
            >
              <ChevronLeft size={18} />
            </button>
            <span>
              {filteredRows.length === 0
                ? "Page 0 of 0"
                : `Page ${formatInteger(currentPage)} of ${formatInteger(totalPages)}`}
            </span>
            <button
              className="icon-only"
              type="button"
              title="Next page"
              disabled={currentPage >= totalPages || filteredRows.length === 0}
              onClick={() => setState((current) => ({ ...current, page: current.page + 1 }))}
            >
              <ChevronRight size={18} />
            </button>
          </footer>
        </section>

        <aside className="chart-panel">
          <div className="panel-heading">
            <h2>Chart</h2>
            <span>{formatInteger(chartSeries.length)} points</span>
          </div>

          <div className="control-grid">
            <label className="select-field">
              <span>X Axis</span>
              <select
                value={state.xIndex ?? ""}
                disabled={headers.length === 0}
                onChange={(event) =>
                  setState((current) => ({ ...current, xIndex: Number(event.currentTarget.value) }))
                }
              >
                {headers.map((header, index) => (
                  <option key={`${header}-${index}`} value={index}>
                    {header}
                  </option>
                ))}
              </select>
            </label>
            <label className="select-field">
              <span>Y Axis</span>
              <select
                value={state.yIndex ?? ""}
                disabled={state.numericColumns.length === 0}
                onChange={(event) =>
                  setState((current) => ({ ...current, yIndex: Number(event.currentTarget.value) }))
                }
              >
                {state.numericColumns.map((column) => (
                  <option key={column.index} value={column.index}>
                    {column.header}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="segmented-control" role="group" aria-label="Chart type">
            <ChartTypeButton
              active={state.chartType === "bar"}
              icon={<BarChart3 size={17} />}
              label="Bar"
              onClick={() => setState((current) => ({ ...current, chartType: "bar" }))}
            />
            <ChartTypeButton
              active={state.chartType === "line"}
              icon={<LineChartIcon size={17} />}
              label="Line"
              onClick={() => setState((current) => ({ ...current, chartType: "line" }))}
            />
            <ChartTypeButton
              active={state.chartType === "scatter"}
              icon={<ScatterChartIcon size={17} />}
              label="Scatter"
              onClick={() => setState((current) => ({ ...current, chartType: "scatter" }))}
            />
          </div>

          <div className="chart-wrap">
            {chartSeries.length > 0 ? (
              <ChartView chartType={state.chartType} data={chartSeries} />
            ) : (
              <div className="chart-empty">No numeric column</div>
            )}
          </div>

          <ColumnStats stats={columnSummary} />
        </aside>
      </main>
    </div>
  );
}

function SummaryStrip({
  rowCount,
  columnCount,
  numericCount,
  status
}: {
  rowCount: number;
  columnCount: number;
  numericCount: number;
  status: string;
}): ReactElement {
  return (
    <div className="summary-strip" aria-label="Dataset summary">
      <Metric label="Rows" value={formatInteger(rowCount)} />
      <Metric label="Columns" value={formatInteger(columnCount)} />
      <Metric label="Numeric" value={formatInteger(numericCount)} />
      <Metric label="Status" value={status} wide />
    </div>
  );
}

function Metric({ label, value, wide = false }: { label: string; value: string; wide?: boolean }): ReactElement {
  return (
    <div className={`metric${wide ? " wide" : ""}`}>
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function DataTable({
  headers,
  rows,
  sort,
  onSort
}: {
  headers: string[];
  rows: CsvRow[];
  sort: SortState;
  onSort: (index: number) => void;
}): ReactElement {
  return (
    <table>
      <thead>
        <tr>
          <th className="row-number">#</th>
          {headers.map((header, index) => (
            <th key={`${header}-${index}`}>
              <button type="button" title={`Sort by ${header}`} onClick={() => onSort(index)}>
                <span>{header}</span>
                <span>{sort.index === index ? (sort.direction === "asc" ? "Asc" : "Desc") : ""}</span>
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {headers.length === 0 ? (
          <EmptyRow colspan={1} message="Open a CSV file" />
        ) : rows.length === 0 ? (
          <EmptyRow colspan={headers.length + 1} message="No matching rows" />
        ) : (
          rows.map((row) => (
            <tr key={row.id}>
              <td className="row-number">{formatInteger(row.id)}</td>
              {headers.map((_, index) => (
                <td key={`${row.id}-${index}`} title={row.cells[index] ?? ""}>
                  {row.cells[index] ?? ""}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

function EmptyRow({ colspan, message }: { colspan: number; message: string }): ReactElement {
  return (
    <tr>
      <td className="empty-cell" colSpan={colspan}>
        {message}
      </td>
    </tr>
  );
}

function ChartTypeButton({
  active,
  icon,
  label,
  onClick
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}): ReactElement {
  return (
    <button className={`segment${active ? " active" : ""}`} type="button" onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function ChartView({
  chartType,
  data
}: {
  chartType: ChartType;
  data: Array<{ label: string; value: number }>;
}): ReactElement {
  const common = (
    <>
      <CartesianGrid stroke="#dbe3ea" vertical={false} />
      <XAxis dataKey="label" minTickGap={18} tick={{ fontSize: 12, fill: "#607086" }} />
      <YAxis tick={{ fontSize: 12, fill: "#607086" }} width={54} />
      <Tooltip formatter={(value) => formatNumber(Number(value))} />
    </>
  );

  return (
    <ResponsiveContainer width="100%" height="100%">
      {chartType === "line" ? (
        <LineChart data={data}>
          {common}
          <Line type="monotone" dataKey="value" stroke="#ca4a65" strokeWidth={2.4} dot={false} />
        </LineChart>
      ) : chartType === "scatter" ? (
        <ScatterChart>
          {common}
          <Scatter data={data} fill="#b9891d" line={false} />
        </ScatterChart>
      ) : (
        <BarChart data={data}>
          {common}
          <Bar dataKey="value" fill="#087f8c" radius={[4, 4, 0, 0]} />
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}

function ColumnStats({ stats }: { stats: ColumnSummary | null }): ReactElement {
  const values = stats
    ? [stats.count, stats.min, stats.max, stats.average].map((value) => formatNumber(value))
    : ["-", "-", "-", "-"];

  return (
    <div className="column-stats">
      {["Count", "Min", "Max", "Average"].map((label, index) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{values[index]}</strong>
        </div>
      ))}
    </div>
  );
}

function getFilteredRows(rows: CsvRow[], query: string, sort: SortState): CsvRow[] {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = normalizedQuery
    ? rows.filter((row) => row.cells.some((cell) => String(cell).toLowerCase().includes(normalizedQuery)))
    : rows;

  if (sort.index === null) {
    return filtered;
  }

  const direction = sort.direction === "asc" ? 1 : -1;
  const index = sort.index;

  return [...filtered].sort((a, b) => {
    const aCell = a.cells[index] ?? "";
    const bCell = b.cells[index] ?? "";
    const aNumber = Number(String(aCell).replace(/,/g, ""));
    const bNumber = Number(String(bCell).replace(/,/g, ""));

    if (Number.isFinite(aNumber) && Number.isFinite(bNumber)) {
      return (aNumber - bNumber) * direction;
    }

    return String(aCell).localeCompare(String(bCell), undefined, { numeric: true }) * direction;
  });
}
