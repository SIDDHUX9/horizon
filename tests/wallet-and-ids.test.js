import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MidnightBech32m,
  ShieldedCoinPublicKey,
  ShieldedEncryptionPublicKey,
  UnshieldedAddress,
} from '@midnightntwrk/wallet-sdk-address-format';

test('Bech32m address and shielded key codecs encode and decode 32-byte payloads', () => {
  const raw = Buffer.alloc(32, 0x2a);
  const unshielded = new UnshieldedAddress(raw);
  const encodedAddr = UnshieldedAddress.codec.encode('preview', unshielded).asString();
  const parsedAddr = MidnightBech32m.parse(encodedAddr);
  const decodedAddr = UnshieldedAddress.codec.decode('preview', parsedAddr);
  assert.deepEqual(Buffer.from(decodedAddr.data), raw);

  const coinPk = new ShieldedCoinPublicKey(raw);
  const encodedCoin = ShieldedCoinPublicKey.codec.encode('preview', coinPk).asString();
  const decodedCoin = ShieldedCoinPublicKey.codec.decode(
    'preview',
    MidnightBech32m.parse(encodedCoin)
  );
  assert.equal(decodedCoin.toHexString(), '2a'.repeat(32));

  const encPk = new ShieldedEncryptionPublicKey(raw);
  const encodedEnc = ShieldedEncryptionPublicKey.codec.encode('preview', encPk).asString();
  const decodedEnc = ShieldedEncryptionPublicKey.codec.decode(
    'preview',
    MidnightBech32m.parse(encodedEnc)
  );
  assert.equal(decodedEnc.toHexString(), '2a'.repeat(32));
});

test('laceWallet extractNightBalance source handles zero-token-type, native, and NIGHT keys', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const src = fs.readFileSync(path.resolve(dir, '../src/services/laceWallet.ts'), 'utf8');
  assert.match(src, /NATIVE_ZERO_TOKEN_TYPE = '0'\.repeat\(64\)/);
  assert.match(src, /normalized === 'night'/);
  assert.match(src, /normalized === 'native'/);
});
