/**
 * Persistent browser-safe store for submitted Midnight contract transaction records.
 * Keeps up to 100 recent on-chain submissions keyed by network + contractAddress.
 */

const STORAGE_KEY = 'horizon:tx-history:v1';
const MAX_ENTRIES = 100;

export function createTxRecord({
  txId,
  circuit,
  contractAddress,
  network = 'preview',
  status = 'submitted',
  blockHeight = null,
  timestamp = Date.now(),
}) {
  return {
    txId: String(txId || '').trim(),
    circuit: String(circuit || 'unknown'),
    contractAddress: String(contractAddress || '').replace(/^0x/i, '').toLowerCase(),
    network: String(network || 'preview'),
    status: String(status || 'submitted'),
    blockHeight: typeof blockHeight === 'number' ? blockHeight : null,
    timestamp: Number(timestamp || Date.now()),
  };
}

export function createTxHistoryStore(storage = globalThis.localStorage) {
  const readAll = () => {
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeAll = (entries) => {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    } catch {
      // Ignore storage quota errors in restricted contexts.
    }
  };

  return {
    list(filterContractAddress) {
      const all = readAll();
      if (!filterContractAddress) return all;
      const clean = filterContractAddress.replace(/^0x/i, '').toLowerCase();
      return all.filter((entry) => entry.contractAddress === clean);
    },
    add(entry) {
      const record = createTxRecord(entry);
      if (!record.txId) return readAll();
      const existing = readAll().filter((item) => item.txId !== record.txId);
      const next = [record, ...existing].slice(0, MAX_ENTRIES);
      writeAll(next);
      return next;
    },
    updateStatus(txId, status, blockHeight = null) {
      const next = readAll().map((item) =>
        item.txId === txId
          ? { ...item, status, blockHeight: blockHeight ?? item.blockHeight }
          : item
      );
      writeAll(next);
      return next;
    },
    clear() {
      writeAll([]);
    },
  };
}
