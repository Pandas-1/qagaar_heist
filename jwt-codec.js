(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QagaarJWT = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  var textEncoder = new TextEncoder();
  var textDecoder = new TextDecoder();

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256Bytes(input) {
    var msg = typeof input === 'string' ? textEncoder.encode(input) : input;
    var bitLen = msg.length * 8;
    var padLen = ((msg.length + 8) >>> 6) + 1;
    var blocks = new Uint32Array(padLen * 16);

    for (var i = 0; i < msg.length; i++) {
      blocks[i >>> 2] |= msg[i] << (24 - (i & 3) * 8);
    }
    blocks[msg.length >>> 2] |= 0x80 << (24 - (msg.length & 3) * 8);
    blocks[blocks.length - 2] = Math.floor(bitLen / 0x100000000);
    blocks[blocks.length - 1] = bitLen >>> 0;

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Uint32Array(64);

    for (var b = 0; b < blocks.length; b += 16) {
      for (var t = 0; t < 16; t++) {
        w[t] = blocks[b + t];
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3);
        var s1 = rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10);
        w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
      }

      var a = h0, b0 = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (var j = 0; j < 64; j++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b0) ^ (a & c) ^ (b0 & c);
        var temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b0;
        b0 = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b0) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    var out = new Uint8Array(32);
    var hs = [h0, h1, h2, h3, h4, h5, h6, h7];
    for (var k = 0; k < 8; k++) {
      out[k * 4] = (hs[k] >>> 24) & 0xff;
      out[k * 4 + 1] = (hs[k] >>> 16) & 0xff;
      out[k * 4 + 2] = (hs[k] >>> 8) & 0xff;
      out[k * 4 + 3] = hs[k] & 0xff;
    }
    return out;
  }

  function bytesToHex(bytes) {
    var hex = '';
    for (var i = 0; i < bytes.length; i++) {
      hex += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    }
    return hex;
  }

  function bytesToBase64Url(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    var b64 = typeof btoa === 'function'
      ? btoa(bin)
      : Buffer.from(bytes).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    if (typeof atob === 'function') {
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }

  function xorStream(dataBytes, keyHex) {
    var out = new Uint8Array(dataBytes.length);
    var blockIndex = -1;
    var block = null;

    for (var i = 0; i < dataBytes.length; i++) {
      var neededBlock = Math.floor(i / 32);
      if (neededBlock !== blockIndex) {
        blockIndex = neededBlock;
        block = sha256Bytes(keyHex + ':' + blockIndex);
      }
      out[i] = dataBytes[i] ^ block[i % 32];
    }
    return out;
  }

  function normalizePassword(password, caseSensitive) {
    var trimmed = String(password == null ? '' : password).trim();
    return caseSensitive ? trimmed : trimmed.toLowerCase();
  }

  function deriveKeys(salt, stageIndex, secret) {
    var encKey = bytesToHex(sha256Bytes('enc:' + salt + ':' + stageIndex + ':' + secret));
    var macKey = bytesToHex(sha256Bytes('mac:' + salt + ':' + stageIndex + ':' + secret));
    return { encKey: encKey, macKey: macKey };
  }

  function constantTimeEqual(a, b) {
    if (a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  function sealToken(payloadObj, secret, stageIndex, salt) {
    var header = {
      alg: 'QH256',
      typ: 'JWT',
      s: stageIndex,
      salt: salt
    };
    var headerB64 = bytesToBase64Url(textEncoder.encode(JSON.stringify(header)));
    var keys = deriveKeys(salt, stageIndex, secret);
    var plainBytes = textEncoder.encode(JSON.stringify(payloadObj));
    var cipherBytes = xorStream(plainBytes, keys.encKey);
    var payloadB64 = bytesToBase64Url(cipherBytes);
    var sigB64 = bytesToBase64Url(sha256Bytes(keys.macKey + ':' + headerB64 + '.' + payloadB64));
    return headerB64 + '.' + payloadB64 + '.' + sigB64;
  }

  function openToken(token, secret, expectedStageIndex) {
    if (typeof token !== 'string') {
      return { ok: false, error: 'Invalid token' };
    }
    var parts = token.split('.');
    if (parts.length !== 3) {
      return { ok: false, error: 'Malformed token' };
    }

    var headerB64 = parts[0];
    var payloadB64 = parts[1];
    var sigB64 = parts[2];

    var header;
    try {
      header = JSON.parse(textDecoder.decode(base64UrlToBytes(headerB64)));
    } catch (e) {
      return { ok: false, error: 'Invalid header' };
    }

    if (typeof expectedStageIndex === 'number' && header.s !== expectedStageIndex) {
      return { ok: false, error: 'Stage mismatch' };
    }

    var keys = deriveKeys(header.salt, header.s, secret);
    var expectedSig = bytesToBase64Url(sha256Bytes(keys.macKey + ':' + headerB64 + '.' + payloadB64));
    if (!constantTimeEqual(sigB64, expectedSig)) {
      return { ok: false, error: 'Incorrect passphrase' };
    }

    try {
      var cipherBytes = base64UrlToBytes(payloadB64);
      var plainBytes = xorStream(cipherBytes, keys.encKey);
      var data = JSON.parse(textDecoder.decode(plainBytes));
      return { ok: true, data: data };
    } catch (e) {
      return { ok: false, error: 'Decryption failed' };
    }
  }

  return {
    normalizePassword: normalizePassword,
    sealToken: sealToken,
    openToken: openToken
  };
}));
