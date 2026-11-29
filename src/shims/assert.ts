function assert(value: unknown, message?: string | Error): asserts value {
  if (!value) {
    if (message instanceof Error) throw message;
    throw new Error(message || 'Assertion failed');
  }
}

assert.ok = assert;

assert.equal = (actual: unknown, expected: unknown, message?: string) => {
  if (actual != expected) {
    throw new Error(message || `Expected ${String(actual)} == ${String(expected)}`);
  }
};

assert.strictEqual = (actual: unknown, expected: unknown, message?: string) => {
  if (!Object.is(actual, expected)) {
    throw new Error(message || `Expected ${String(actual)} === ${String(expected)}`);
  }
};

assert.notStrictEqual = (actual: unknown, expected: unknown, message?: string) => {
  if (Object.is(actual, expected)) {
    throw new Error(message || `Expected ${String(actual)} !== ${String(expected)}`);
  }
};

assert.fail = (message?: string | Error): never => {
  if (message instanceof Error) throw message;
  throw new Error(message || 'Assertion failed');
};

export { assert };
export default assert;
