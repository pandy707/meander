// One locked envelope for everything that needs a password: PBKDF2 makes a key, AES-GCM locks and checks.
(function (M) {
  'use strict';
  const ROUNDS = 600000, enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const passKey = async (pass, salt, rounds) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
    await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

  const C = M.crypt = {
    works: () => !!globalThis.crypto?.subtle,
    b64, un64, random,
    async sealWith(key, value) {
      const iv = random(12);
      return { iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value))))) };
    },
    async openWith(key, box) {
      return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, key, un64(box.ct))));
    },
    async lock(pass, value) {
      const salt = random(16);
      return { v: 1, kdf: 'PBKDF2-SHA256', rounds: ROUNDS, salt: b64(salt), ...await C.sealWith(await passKey(pass, salt, ROUNDS), value) };
    },
    // Throws 'wrong' for a bad password or a changed file: the two can't be told apart.
    async unlock(pass, box) {
      if (!box || box.v !== 1 || box.kdf !== 'PBKDF2-SHA256' || !(box.rounds >= 1000 && box.rounds <= 5000000)) throw new Error('format');
      try { return await C.openWith(await passKey(pass, un64(box.salt), box.rounds), box); } catch { throw new Error('wrong'); }
    },
    // The passcode locks a random key; the random key locks the data. So changing the passcode is quick.
    newDataKey: () => b64(random(32)),
    dataKey: raw => crypto.subtle.importKey('raw', un64(raw), 'AES-GCM', false, ['encrypt', 'decrypt']),
  };
})(globalThis.Meander ||= {});
