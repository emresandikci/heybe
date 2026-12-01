export type RecordsSearch = {
  filter?: string;
  sort?: string;
  page?: number;
  record?: string;
};

export function validateRecordsSearch(
  search: Record<string, unknown>,
): RecordsSearch {
  const out: RecordsSearch = {};
  if (typeof search.filter === "string" && search.filter)
    out.filter = search.filter;
  if (typeof search.sort === "string" && search.sort) out.sort = search.sort;
  if (typeof search.record === "string" && search.record)
    out.record = search.record;
  const page = Number(search.page);
  if (Number.isInteger(page) && page >= 1) out.page = page;
  return out;
}

export type LogsSearch = {
  filter?: string;
  superusers?: boolean;
  log?: string;
};

export function validateLogsSearch(
  search: Record<string, unknown>,
): LogsSearch {
  const out: LogsSearch = {};
  if (typeof search.filter === "string" && search.filter)
    out.filter = search.filter;
  if (search.superusers === true || search.superusers === "true")
    out.superusers = true;
  if (typeof search.log === "string" && search.log) out.log = search.log;
  return out;
}
