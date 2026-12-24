/**
 * The list and error shapes the mock backend answers with. Mirror the real
 * spec: if yours names them differently, change these types, then what the type
 * check names: services, list hooks, the export and a few components.
 */

/** One page of a list. `page` starts at 1, as in the URL. */
export interface PageResponse<T> {
  items: T[];
  /** Rows matching the filter, across every page. */
  total: number;
  page: number;
  pageSize: number;
}

/** Field name (dotted for nested and array fields) to its messages. */
export type FieldErrors = Record<string, string[]>;

/** RFC 9457 problem details, with the common `errors` extension for 400/422. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: FieldErrors;
}
