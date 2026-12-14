const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder, TextDecoder } = require('node:util');

function der(raw) {
  const integer = (part) => {
    let bytes = Buffer.from(part);
    while (bytes.length > 1 && bytes[0] === 0) bytes = bytes.subarray(1);
    if (bytes[0] & 0x80) bytes = Buffer.concat([Buffer.from([0]), bytes]);
    return Buffer.concat([Buffer.from([2, bytes.length]), bytes]);
  };
  const body = Buffer.concat([integer(raw.subarray(0, 32)), integer(raw.subarray(32))]);
  return Buffer.concat([Buffer.from([0x30, body.length]), body]);
}

async function harness() {
  const values = new Map();
  const origin = 'https://example.test';
  const key = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = await webcrypto.subtle.exportKey('spki', key.publicKey);
  const id = Uint8Array.from([1, 2, 3, 4]);
  const flags = { verified: true, badSignature: false, badChallenge: false, badId: false };
  const data = (type, challenge) => new TextEncoder().encode(JSON.stringify({
    type, origin, challenge: flags.badChallenge ? 'wrong' : Buffer.from(challenge).toString('base64url')
  }));
  const authData = async () => {
    const bytes = new Uint8Array(37);
    bytes.set(new Uint8Array(await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode('example.test'))));
    bytes[32] = flags.verified ? 5 : 1;
    return bytes;
  };
  const window = {
    crypto: webcrypto,
    isSecureContext: true,
    PublicKeyCredential: function () {},
    location: { origin, hostname: 'example.test' },
    btoa: (value) => Buffer.from(value, 'binary').toString('base64'),
    atob: (value) => Buffer.from(value, 'base64').toString('binary'),
    localStorage: {
      getItem: (name) => values.has(name) ? values.get(name) : null,
      setItem: (name, value) => values.set(name, value),
      removeItem: (name) => values.delete(name)
    },
    navigator: { credentials: {} }
  };
  window.navigator.credentials.create = async ({ publicKey: options }) => {
    assert.equal(options.authenticatorSelection.userVerification, 'required');
    const auth = await authData();
    return { rawId: id, response: {
      clientDataJSON: data('webauthn.create', options.challenge),
      getAuthenticatorData: () => auth,
      getPublicKey: () => publicKey,
      getPublicKeyAlgorithm: () => -7
    } };
  };
  window.navigator.credentials.get = async ({ publicKey: options }) => {
    assert.equal(options.userVerification, 'required');
    const auth = await authData();
    const clientDataJSON = data('webauthn.get', options.challenge);
    const hash = new Uint8Array(await webcrypto.subtle.digest('SHA-256', clientDataJSON));
    const signed = new Uint8Array(auth.length + hash.length);
    signed.set(auth);
    signed.set(hash, auth.length);
    const signature = new Uint8Array(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key.privateKey, signed));
    if (flags.badSignature) signature[0] ^= 1;
    return { rawId: flags.badId ? Uint8Array.from([9]) : id, response: { clientDataJSON, authenticatorData: auth, signature: der(signature) } };
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../collection-lock.js'), 'utf8'), { window, TextEncoder, TextDecoder, Uint8Array });
  return { lock: window.CollectionLock, flags, values, window };
}

test('registers and verifies a device passkey before disabling it', async () => {
  const { lock } = await harness();
  assert.equal(lock.saved(), null);
  await lock.register();
  assert.ok(lock.saved());
  await lock.verify();
  lock.disable();
  assert.equal(lock.saved(), null);
});

test('rejects unverified, mismatched and forged passkey responses', async () => {
  const { lock, flags } = await harness();
  await lock.register();
  for (const [field, message] of [
    ['verified', /verification was not confirmed/],
    ['badChallenge', /response could not be verified/],
    ['badId', /different passkey/],
    ['badSignature', /signature could not be verified/]
  ]) {
    const previous = flags[field];
    flags[field] = field === 'verified' ? false : true;
    await assert.rejects(lock.verify(), message);
    flags[field] = previous;
  }
});

test('does not silently ignore damaged passkey settings', async () => {
  const { lock, values } = await harness();
  values.set('bb_collection_passkey_v1', '{}');
  assert.throws(() => lock.saved(), /passkey is invalid/);
  await assert.rejects(lock.verify(), /passkey is invalid/);
});

test('does not save a passkey when setup is unverified or cancelled', async () => {
  const { lock, flags, window } = await harness();
  flags.verified = false;
  await assert.rejects(lock.register(), /verification was not confirmed/);
  assert.equal(lock.saved(), null);
  window.navigator.credentials.create = async () => { throw new Error('Cancelled'); };
  await assert.rejects(lock.register(), /Cancelled/);
  assert.equal(lock.saved(), null);
});
