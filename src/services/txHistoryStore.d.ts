export interface StoredTxRecord {
  txId: string;
  circuit: string;
  contractAddress: string;
  network: string;
  status: string;
  blockHeight: number | null;
  timestamp: number;
}

export declare function createTxRecord(input: Partial<StoredTxRecord> & { txId: string; circuit: string; contractAddress: string }): StoredTxRecord;
export declare function createTxHistoryStore(storage?: Pick<Storage, 'getItem' | 'setItem'>): {
  list(filterContractAddress?: string): StoredTxRecord[];
  add(entry: Partial<StoredTxRecord> & { txId: string; circuit: string; contractAddress: string }): StoredTxRecord[];
  updateStatus(txId: string, status: string, blockHeight?: number | null): StoredTxRecord[];
  clear(): void;
};
