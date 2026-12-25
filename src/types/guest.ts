export type TableType = "Mesón" | "Mesa";

export interface Guest {
  id: string;
  full_name: string;
  table_number: number;
  table_type: TableType;
  group_name: string | null;
  checked_in: boolean;
  checked_in_at: string | null;
}

export interface TableSummary {
  table_number: number;
  table_type: TableType;
  group_name: string | null;
  guests: Guest[];
  checked_in_count: number;
  total_count: number;
}

export interface CreateGuestInput {
  full_name: string;
  table_number: number;
  table_type?: TableType;
  group_name?: string | null;
}

export interface UpdateGuestInput {
  full_name?: string;
  table_number?: number;
  table_type?: TableType;
  group_name?: string | null;
  checked_in?: boolean;
  checked_in_at?: string | null;
}

export type SyncStatus = "live" | "syncing" | "offline";
