/**
 * Normalizes Midnight GraphQL v4 ContractAction and Transaction payloads
 * into typed Horizon timeline entries.
 */

export function normalizeIndexerActions(actions = []) {
  if (!Array.isArray(actions)) return [];
  return actions
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const address = String(item.address || '').replace(/^0x/i, '').toLowerCase();
      const actionType = String(item.__typename || item.actionType || 'ContractCall');
      const txHash = String(item.transaction?.hash || item.hash || '').replace(/^0x/i, '').toLowerCase();
      const blockHeight = Number(item.transaction?.block?.height ?? item.blockHeight ?? 0);
      const timestamp = Number(item.transaction?.block?.timestamp ?? item.timestamp ?? 0);
      return {
        address,
        actionType,
        entryPoint: item.entryPoint ? String(item.entryPoint) : actionType === 'ContractDeploy' ? 'constructor' : null,
        txHash,
        blockHeight,
        timestamp,
      };
    })
    .filter((entry) => entry.txHash.length > 0 || entry.address.length > 0)
    .sort((a, b) => b.blockHeight - a.blockHeight);
}

export function filterActionsByType(events = [], actionType = 'ALL') {
  if (!actionType || actionType === 'ALL') return events;
  return events.filter((e) => e.actionType === actionType);
}

export function summarizeTimelineStats(events = []) {
  const byType = {};
  let minBlock = null;
  let maxBlock = null;
  for (const event of events) {
    byType[event.actionType] = (byType[event.actionType] || 0) + 1;
    if (event.blockHeight > 0) {
      minBlock = minBlock === null ? event.blockHeight : Math.min(minBlock, event.blockHeight);
      maxBlock = maxBlock === null ? event.blockHeight : Math.max(maxBlock, event.blockHeight);
    }
  }
  return {
    total: events.length,
    byType,
    minBlock,
    maxBlock,
  };
}
