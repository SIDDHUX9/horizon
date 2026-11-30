import type { ExplorerTransaction } from '../types/horizon';

export declare function filterExplorerTransactions(
  transactions?: ExplorerTransaction[],
  options?: { circuitFilter?: string; searchQuery?: string }
): ExplorerTransaction[];

export declare function paginateList<T>(
  items?: T[],
  page?: number,
  pageSize?: number
): {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
};
