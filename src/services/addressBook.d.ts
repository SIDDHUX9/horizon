export interface AddressAliasEntry {
  address: string;
  label: string;
}

export declare function normalizeMidnightAddress(value: string): string;
export declare function isValidMidnightAddress(value: string): boolean;
export declare function createAddressBook(storage?: Pick<Storage, 'getItem' | 'setItem'>): {
  list(): AddressAliasEntry[];
  save(address: string, label: string): AddressAliasEntry[];
  resolve(address: string): string | null;
  remove(address: string): AddressAliasEntry[];
};
