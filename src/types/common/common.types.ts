export type ID = string;

export type Nullable<T> = T | null;

/** Deep partial where arrays are replaced as a whole (matches config merge semantics). */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export interface Option<TValue extends string = string> {
  value: TValue;
  label: string;
}

export interface DateRange {
  from: string;
  to: string;
}

/** Daily values by day of month: this month so far, and the same days of last month. */
export interface MonthTrend {
  thisMonth: number[];
  lastMonth: number[];
}

/** Minimal employee reference shared by every module that displays a person. */
export interface EmployeeRef {
  id: ID;
  code: string;
  fullName: string;
  avatarUrl?: string;
}
