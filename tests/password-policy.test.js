import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePrivateStatePassword } from '../src/services/passwordPolicy.js';

test('evaluatePrivateStatePassword enforces Midnight.js 16-char 3-class non-sequential policy', () => {
  assert.equal(evaluatePrivateStatePassword('Short1!').valid, false);
  assert.equal(evaluatePrivateStatePassword('lowercaseonlypassword12').valid, false);
  assert.equal(evaluatePrivateStatePassword('Horizon1234!SecurePw').valid, false);
  assert.equal(evaluatePrivateStatePassword('Horizoooo!Secure99').valid, false);

  const ok = evaluatePrivateStatePassword('H0rizon#Vault!9821');
  assert.equal(ok.valid, true);
  assert.equal(ok.characterClasses, 4);
  assert.deepEqual(ok.errors, []);
});
