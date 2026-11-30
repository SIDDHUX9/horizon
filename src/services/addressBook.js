/**
 * Address validation and local label book for Midnight Bech32m addresses and 64-hex keys.
 */

const STORAGE_KEY = 'horizon:address-book:v1';

export function normalizeMidnightAddress(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function isValidMidnightAddress(value) {
  const clean = normalizeMidnightAddress(value);
  if (!clean) return false;
  if (/^(0x)?[0-9a-f]{64}$/.test(clean)) return true;
  if (/^mn_(addr|shield-addr|dust)_(preview|preprod|mainnet|undeployed)1[0-9a-z]{20,}$/.test(clean)) {
    return true;
  }
  return false;
}

export function createAddressBook(storage = globalThis.localStorage) {
  const readMap = () => {
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  };

  const writeMap = (map) => {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  };

  return {
    list() {
      return Object.entries(readMap()).map(([address, label]) => ({ address, label }));
    },
    save(address, label) {
      const normalized = normalizeMidnightAddress(address);
      if (!isValidMidnightAddress(normalized)) {
        throw new Error('Invalid Midnight address format.');
      }
      const cleanLabel = String(label || '').trim();
      if (!cleanLabel) throw new Error('Alias label cannot be empty.');
      const map = readMap();
      map[normalized] = cleanLabel.slice(0, 48);
      writeMap(map);
      return this.list();
    },
    resolve(address) {
      const normalized = normalizeMidnightAddress(address);
      const map = readMap();
      return map[normalized] || null;
    },
    remove(address) {
      const normalized = normalizeMidnightAddress(address);
      const map = readMap();
      delete map[normalized];
      writeMap(map);
      return this.list();
    },
  };
}
