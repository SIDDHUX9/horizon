/**
 * Search, circuit filtering, and pagination helpers for TransparencyExplorer rows.
 */

export function filterExplorerTransactions(
  transactions = [],
  { circuitFilter = 'ALL', searchQuery = '' } = {}
) {
  const query = String(searchQuery || '').trim().toLowerCase();
  return transactions.filter((tx) => {
    if (!tx || typeof tx !== 'object') return false;
    if (circuitFilter && circuitFilter !== 'ALL' && tx.circuit !== circuitFilter) {
      return false;
    }
    if (!query) return true;
    const txHash = String(tx.tx_hash || '').toLowerCase();
    const circuit = String(tx.circuit || '').toLowerCase();
    const caller = String(tx.caller || '').toLowerCase();
    return txHash.includes(query) || circuit.includes(query) || caller.includes(query);
  });
}

export function paginateList(items = [], page = 1, pageSize = 20) {
  const size = Math.max(1, Math.floor(Number(pageSize) || 20));
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const currentPage = Math.min(totalPages, Math.max(1, Math.floor(Number(page) || 1)));
  const start = (currentPage - 1) * size;
  return {
    items: items.slice(start, start + size),
    currentPage,
    totalPages,
    totalItems: items.length,
  };
}
