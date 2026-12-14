(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CollectionLock = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  const KEY = 'bb_collection_passkey_v1';
  const encoder = new TextEncoder();

  function encode(bytes) {
    return root.btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(value) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('The saved collection passkey is invalid.');
    const text = root.atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4));
    return Uint8Array.from(text, (character) => character.charCodeAt(0));
  }

  function saved() {
    const value = root.localStorage.getItem(KEY);
    if (value === null) return null;
    const record = JSON.parse(value);
    if (!record || record.version !== 1 || typeof record.id !== 'string' || typeof record.publicKey !== 'string') {
      throw new Error('The saved collection passkey is invalid.');
    }
    return record;
  }

  function assertAvailable() {
    if (!root.isSecureContext || !root.PublicKeyCredential || !root.navigator.credentials || !root.crypto || !root.crypto.subtle) {
      throw new Error('Device passkeys are unavailable here. Use a supported browser over HTTPS.');
    }
  }

  function challenge() {
    return root.crypto.getRandomValues(new Uint8Array(32));
  }

  async function checkResponse(response, expectedType, expectedChallenge, authData) {
    const data = JSON.parse(new TextDecoder().decode(response.clientDataJSON));
    if (data.type !== expectedType || data.challenge !== encode(expectedChallenge) || data.origin !== root.location.origin || data.crossOrigin === true) {
      throw new Error('The device passkey response could not be verified.');
    }
    const bytes = new Uint8Array(authData);
    if (bytes.length < 37 || (bytes[32] & 5) !== 5) throw new Error('Device verification was not confirmed.');
    const rpHash = new Uint8Array(await root.crypto.subtle.digest('SHA-256', encoder.encode(root.location.hostname)));
    if (!rpHash.every((byte, index) => byte === bytes[index])) throw new Error('The device passkey belongs to a different site.');
  }

  function derSignature(signature) {
    const bytes = new Uint8Array(signature);
    if (bytes.length < 8 || bytes[0] !== 0x30 || bytes[1] !== bytes.length - 2) throw new Error('The device signature is invalid.');
    let offset = 2;
    const result = new Uint8Array(64);
    for (let part = 0; part < 2; part++) {
      if (bytes[offset++] !== 2) throw new Error('The device signature is invalid.');
      const length = bytes[offset++];
      if (!length || length > 33 || offset + length > bytes.length || (bytes[offset] & 0x80) !== 0 ||
          (length > 1 && bytes[offset] === 0 && (bytes[offset + 1] & 0x80) === 0)) throw new Error('The device signature is invalid.');
      const start = length === 33 && bytes[offset] === 0 ? offset + 1 : offset;
      const size = offset + length - start;
      if (size > 32) throw new Error('The device signature is invalid.');
      result.set(bytes.slice(start, offset + length), part * 32 + 32 - size);
      offset += length;
    }
    if (offset !== bytes.length) throw new Error('The device signature is invalid.');
    return result;
  }

  async function register() {
    assertAvailable();
    if (saved()) throw new Error('A collection passkey is already set up on this device.');
    const nonce = challenge();
    const userId = challenge();
    const credential = await root.navigator.credentials.create({ publicKey: {
      challenge: nonce,
      rp: { id: root.location.hostname, name: "Troy-O'z Tracker" },
      user: { id: userId, name: 'collection', displayName: 'Personal Collection' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      attestation: 'none',
      timeout: 60000
    } });
    if (!credential || !credential.rawId || !credential.response ||
        typeof credential.response.getPublicKey !== 'function' ||
        typeof credential.response.getAuthenticatorData !== 'function' ||
        typeof credential.response.getPublicKeyAlgorithm !== 'function') {
      throw new Error('This browser cannot set up a compatible device passkey.');
    }
    if (credential.response.getPublicKeyAlgorithm() !== -7) throw new Error('The device passkey uses an unsupported algorithm.');
    const publicKey = credential.response.getPublicKey();
    if (!publicKey) throw new Error('The device passkey did not provide a public key.');
    await checkResponse(credential.response, 'webauthn.create', nonce, credential.response.getAuthenticatorData());
    await root.crypto.subtle.importKey('spki', publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    root.localStorage.setItem(KEY, JSON.stringify({ version: 1, id: encode(credential.rawId), publicKey: encode(publicKey) }));
  }

  async function verify() {
    assertAvailable();
    const record = saved();
    if (!record) throw new Error('No collection passkey is set up on this device.');
    const nonce = challenge();
    const credential = await root.navigator.credentials.get({ publicKey: {
      challenge: nonce,
      rpId: root.location.hostname,
      allowCredentials: [{ type: 'public-key', id: decode(record.id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60000
    } });
    if (!credential || !credential.rawId || encode(credential.rawId) !== record.id || !credential.response) {
      throw new Error('The device returned a different passkey.');
    }
    const response = credential.response;
    await checkResponse(response, 'webauthn.get', nonce, response.authenticatorData);
    const key = await root.crypto.subtle.importKey('spki', decode(record.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const clientHash = new Uint8Array(await root.crypto.subtle.digest('SHA-256', response.clientDataJSON));
    const auth = new Uint8Array(response.authenticatorData);
    const signed = new Uint8Array(auth.length + clientHash.length);
    signed.set(auth);
    signed.set(clientHash, auth.length);
    if (!await root.crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derSignature(response.signature), signed)) {
      throw new Error('The device passkey signature could not be verified.');
    }
  }

  function disable() {
    root.localStorage.removeItem(KEY);
  }

  return { saved, register, verify, disable };
});
