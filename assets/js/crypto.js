/* =========================================================================
 * 브라우저 내 엑셀 복호화 (OOXML Agile Encryption, AES-128/256 · SHA-1/SHA-512)
 * - 파일은 서버로 보내지 않습니다. 모든 연산은 이 페이지 안에서만.
 * - SHA-1·SHA-512 는 자체 구현(100,000회 spin 대응), AES-CBC 는 CryptoJS 를 씁니다.
 * - 표준(Standard) 암호화 파일은 지원하지 않으며 안내 메시지를 보여줍니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  /* ---------------- SHA-1 (동기, Uint8Array) ---------------- */
  var W = new Int32Array(80);

  function sha1Block(b, off, H) {
    var i, x;
    for (i = 0; i < 16; i++) {
      W[i] = (b[off + i * 4] << 24) | (b[off + i * 4 + 1] << 16) | (b[off + i * 4 + 2] << 8) | b[off + i * 4 + 3];
    }
    for (i = 16; i < 80; i++) {
      x = W[i - 3] ^ W[i - 8] ^ W[i - 14] ^ W[i - 16];
      W[i] = (x << 1) | (x >>> 31);
    }
    var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f, k, tmp;
    for (i = 0; i < 80; i++) {
      if (i < 20) { f = (bb & c) | (~bb & d); k = 0x5A827999; }
      else if (i < 40) { f = bb ^ c ^ d; k = 0x6ED9EBA1; }
      else if (i < 60) { f = (bb & c) | (bb & d) | (c & d); k = 0x8F1BBCDC; }
      else { f = bb ^ c ^ d; k = 0xCA62C1D6; }
      tmp = (((a << 5) | (a >>> 27)) + f + e + k + W[i]) | 0;
      e = d; d = c; c = (bb << 30) | (bb >>> 2); bb = a; a = tmp;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0;
  }

  function sha1State(data) {
    var H = new Int32Array([0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0]);
    var n = data.length;
    var full = n - (n % 64);
    for (var i = 0; i < full; i += 64) sha1Block(data, i, H);
    var rest = n - full;
    var blk = new Uint8Array(rest < 56 ? 64 : 128);
    blk.set(data.subarray(full));
    blk[rest] = 0x80;
    var endLen = blk.length;
    var bitsHi = Math.floor(n / 536870912);
    var bitsLo = (n * 8) >>> 0;
    blk[endLen - 8] = (bitsHi >>> 24) & 255; blk[endLen - 7] = (bitsHi >>> 16) & 255;
    blk[endLen - 6] = (bitsHi >>> 8) & 255; blk[endLen - 5] = bitsHi & 255;
    blk[endLen - 4] = (bitsLo >>> 24) & 255; blk[endLen - 3] = (bitsLo >>> 16) & 255;
    blk[endLen - 2] = (bitsLo >>> 8) & 255; blk[endLen - 1] = bitsLo & 255;
    for (var j = 0; j < blk.length; j += 64) sha1Block(blk, j, H);
    return H;
  }

  function stateBytes(H) {
    var out = new Uint8Array(20);
    for (var i = 0; i < 5; i++) {
      out[i * 4] = (H[i] >>> 24) & 255; out[i * 4 + 1] = (H[i] >>> 16) & 255;
      out[i * 4 + 2] = (H[i] >>> 8) & 255; out[i * 4 + 3] = H[i] & 255;
    }
    return out;
  }

  function sha1(data) { return stateBytes(sha1State(data)); }

  /* ---------------- SHA-512 (64비트를 32비트 두 개로) ---------------- */
  var K512 = new Int32Array([
    0x428a2f98, 0xd728ae22, 0x71374491, 0x23ef65cd,
    0xb5c0fbcf, 0xec4d3b2f, 0xe9b5dba5, 0x8189dbbc,
    0x3956c25b, 0xf348b538, 0x59f111f1, 0xb605d019,
    0x923f82a4, 0xaf194f9b, 0xab1c5ed5, 0xda6d8118,
    0xd807aa98, 0xa3030242, 0x12835b01, 0x45706fbe,
    0x243185be, 0x4ee4b28c, 0x550c7dc3, 0xd5ffb4e2,
    0x72be5d74, 0xf27b896f, 0x80deb1fe, 0x3b1696b1,
    0x9bdc06a7, 0x25c71235, 0xc19bf174, 0xcf692694,
    0xe49b69c1, 0x9ef14ad2, 0xefbe4786, 0x384f25e3,
    0x0fc19dc6, 0x8b8cd5b5, 0x240ca1cc, 0x77ac9c65,
    0x2de92c6f, 0x592b0275, 0x4a7484aa, 0x6ea6e483,
    0x5cb0a9dc, 0xbd41fbd4, 0x76f988da, 0x831153b5,
    0x983e5152, 0xee66dfab, 0xa831c66d, 0x2db43210,
    0xb00327c8, 0x98fb213f, 0xbf597fc7, 0xbeef0ee4,
    0xc6e00bf3, 0x3da88fc2, 0xd5a79147, 0x930aa725,
    0x06ca6351, 0xe003826f, 0x14292967, 0x0a0e6e70,
    0x27b70a85, 0x46d22ffc, 0x2e1b2138, 0x5c26c926,
    0x4d2c6dfc, 0x5ac42aed, 0x53380d13, 0x9d95b3df,
    0x650a7354, 0x8baf63de, 0x766a0abb, 0x3c77b2a8,
    0x81c2c92e, 0x47edaee6, 0x92722c85, 0x1482353b,
    0xa2bfe8a1, 0x4cf10364, 0xa81a664b, 0xbc423001,
    0xc24b8b70, 0xd0f89791, 0xc76c51a3, 0x0654be30,
    0xd192e819, 0xd6ef5218, 0xd6990624, 0x5565a910,
    0xf40e3585, 0x5771202a, 0x106aa070, 0x32bbd1b8,
    0x19a4c116, 0xb8d2d0c8, 0x1e376c08, 0x5141ab53,
    0x2748774c, 0xdf8eeb99, 0x34b0bcb5, 0xe19b48a8,
    0x391c0cb3, 0xc5c95a63, 0x4ed8aa4a, 0xe3418acb,
    0x5b9cca4f, 0x7763e373, 0x682e6ff3, 0xd6b2b8a3,
    0x748f82ee, 0x5defb2fc, 0x78a5636f, 0x43172f60,
    0x84c87814, 0xa1f0ab72, 0x8cc70208, 0x1a6439ec,
    0x90befffa, 0x23631e28, 0xa4506ceb, 0xde82bde9,
    0xbef9a3f7, 0xb2c67915, 0xc67178f2, 0xe372532b,
    0xca273ece, 0xea26619c, 0xd186b8c7, 0x21c0c207,
    0xeada7dd6, 0xcde0eb1e, 0xf57d4f7f, 0xee6ed178,
    0x06f067aa, 0x72176fba, 0x0a637dc5, 0xa2c898a6,
    0x113f9804, 0xbef90dae, 0x1b710b35, 0x131c471b,
    0x28db77f5, 0x23047d84, 0x32caab7b, 0x40c72493,
    0x3c9ebe0a, 0x15c9bebc, 0x431d67c4, 0x9c100d4c,
    0x4cc5d4be, 0xcb3e42b6, 0x597f299c, 0xfc657e2a,
    0x5fcb6fab, 0x3ad6faec, 0x6c44198c, 0x4a475817
  ]);
  var W512 = new Int32Array(160);
  var AH = 0, AL = 0;

  function rotrH(h, l, n) {
    if (n < 32) return ((h >>> n) | (l << (32 - n))) | 0;
    var m = n - 32;
    return m === 0 ? l : (((l >>> m) | (h << (32 - m))) | 0);
  }
  function rotrL(h, l, n) {
    if (n < 32) return ((l >>> n) | (h << (32 - n))) | 0;
    var m = n - 32;
    return m === 0 ? h : (((h >>> m) | (l << (32 - m))) | 0);
  }
  function add64(ah, al, bh, bl) {
    var t = (al >>> 0) + (bl >>> 0);
    AH = ((ah >>> 0) + (bh >>> 0) + (t >= 4294967296 ? 1 : 0)) >>> 0;
    AL = t >>> 0;
  }

  function sha512Block(m, o, H) {
    var i, xh, xl, s0h, s0l, s1h, s1l, t, hi, lo;
    for (i = 0; i < 16; i++) {
      W512[i * 2] = (m[o + i * 8] << 24) | (m[o + i * 8 + 1] << 16) | (m[o + i * 8 + 2] << 8) | m[o + i * 8 + 3];
      W512[i * 2 + 1] = (m[o + i * 8 + 4] << 24) | (m[o + i * 8 + 5] << 16) | (m[o + i * 8 + 6] << 8) | m[o + i * 8 + 7];
    }
    for (i = 16; i < 80; i++) {
      xh = W512[(i - 15) * 2]; xl = W512[(i - 15) * 2 + 1];
      s0h = (rotrH(xh, xl, 1) ^ rotrH(xh, xl, 8) ^ (xh >>> 7)) | 0;
      s0l = (rotrL(xh, xl, 1) ^ rotrL(xh, xl, 8) ^ ((xl >>> 7) | (xh << 25))) | 0;
      xh = W512[(i - 2) * 2]; xl = W512[(i - 2) * 2 + 1];
      s1h = (rotrH(xh, xl, 19) ^ rotrH(xh, xl, 61) ^ (xh >>> 6)) | 0;
      s1l = (rotrL(xh, xl, 19) ^ rotrL(xh, xl, 61) ^ ((xl >>> 6) | (xh << 26))) | 0;
      t = (W512[(i - 16) * 2 + 1] >>> 0) + (s0l >>> 0);
      hi = (W512[(i - 16) * 2] >>> 0) + (s0h >>> 0) + (t >= 4294967296 ? 1 : 0);
      hi >>>= 0; lo = t >>> 0;
      t = (lo >>> 0) + (W512[(i - 7) * 2 + 1] >>> 0);
      hi = (hi >>> 0) + (W512[(i - 7) * 2] >>> 0) + (t >= 4294967296 ? 1 : 0);
      hi >>>= 0; lo = t >>> 0;
      t = (lo >>> 0) + (s1l >>> 0);
      hi = (hi >>> 0) + (s1h >>> 0) + (t >= 4294967296 ? 1 : 0);
      W512[i * 2] = hi >>> 0; W512[i * 2 + 1] = t >>> 0;
    }
    var aH = H[0], aL = H[1], bH = H[2], bL = H[3], cH = H[4], cL = H[5], dH = H[6], dL = H[7],
      eH = H[8], eL = H[9], fH = H[10], fL = H[11], gH = H[12], gL = H[13], hH = H[14], hL = H[15];
    for (i = 0; i < 80; i++) {
      var S1H = (rotrH(eH, eL, 14) ^ rotrH(eH, eL, 18) ^ rotrH(eH, eL, 41)) | 0;
      var S1L = (rotrL(eH, eL, 14) ^ rotrL(eH, eL, 18) ^ rotrL(eH, eL, 41)) | 0;
      var chH = ((eH & fH) ^ (~eH & gH)) | 0;
      var chL = ((eL & fL) ^ (~eL & gL)) | 0;
      add64(hH >>> 0, hL >>> 0, S1H >>> 0, S1L >>> 0);
      var t1H = AH, t1L = AL;
      add64(t1H, t1L, chH >>> 0, chL >>> 0); t1H = AH; t1L = AL;
      add64(t1H, t1L, K512[i * 2] >>> 0, K512[i * 2 + 1] >>> 0); t1H = AH; t1L = AL;
      add64(t1H, t1L, W512[i * 2] >>> 0, W512[i * 2 + 1] >>> 0); t1H = AH; t1L = AL;

      var S0H = (rotrH(aH, aL, 28) ^ rotrH(aH, aL, 34) ^ rotrH(aH, aL, 39)) | 0;
      var S0L = (rotrL(aH, aL, 28) ^ rotrL(aH, aL, 34) ^ rotrL(aH, aL, 39)) | 0;
      var majH = ((aH & bH) ^ (aH & cH) ^ (bH & cH)) | 0;
      var majL = ((aL & bL) ^ (aL & cL) ^ (bL & cL)) | 0;
      add64(S0H >>> 0, S0L >>> 0, majH >>> 0, majL >>> 0);
      var t2H = AH, t2L = AL;

      hH = gH; hL = gL; gH = fH; gL = fL; fH = eH; fL = eL;
      add64(dH >>> 0, dL >>> 0, t1H, t1L); eH = AH; eL = AL;
      dH = cH; dL = cL; cH = bH; cL = bL; bH = aH; bL = aL;
      add64(t1H, t1L, t2H, t2L); aH = AH; aL = AL;
    }
    add64(H[0] >>> 0, H[1] >>> 0, aH >>> 0, aL >>> 0); H[0] = AH; H[1] = AL;
    add64(H[2] >>> 0, H[3] >>> 0, bH >>> 0, bL >>> 0); H[2] = AH; H[3] = AL;
    add64(H[4] >>> 0, H[5] >>> 0, cH >>> 0, cL >>> 0); H[4] = AH; H[5] = AL;
    add64(H[6] >>> 0, H[7] >>> 0, dH >>> 0, dL >>> 0); H[6] = AH; H[7] = AL;
    add64(H[8] >>> 0, H[9] >>> 0, eH >>> 0, eL >>> 0); H[8] = AH; H[9] = AL;
    add64(H[10] >>> 0, H[11] >>> 0, fH >>> 0, fL >>> 0); H[10] = AH; H[11] = AL;
    add64(H[12] >>> 0, H[13] >>> 0, gH >>> 0, gL >>> 0); H[12] = AH; H[13] = AL;
    add64(H[14] >>> 0, H[15] >>> 0, hH >>> 0, hL >>> 0); H[14] = AH; H[15] = AL;
  }

  function sha512(data) {
    var H = new Int32Array([
      0x6a09e667, 0xf3bcc908, 0xbb67ae85, 0x84caa73b, 0x3c6ef372, 0xfe94f82b, 0xa54ff53a, 0x5f1d36f1,
      0x510e527f, 0xade682d1, 0x9b05688c, 0x2b3e6c1f, 0x1f83d9ab, 0xfb41bd6b, 0x5be0cd19, 0x137e2179
    ]);
    var n = data.length;
    var pad = (128 - ((n + 17) % 128)) % 128;
    var total = n + 1 + pad + 16;
    var m = new Uint8Array(total);
    m.set(data);
    m[n] = 0x80;
    var bits = n * 8;
    var hi = Math.floor(bits / 4294967296), lo = bits >>> 0;
    m[total - 8] = (hi >>> 24) & 255; m[total - 7] = (hi >>> 16) & 255;
    m[total - 6] = (hi >>> 8) & 255; m[total - 5] = hi & 255;
    m[total - 4] = (lo >>> 24) & 255; m[total - 3] = (lo >>> 16) & 255;
    m[total - 2] = (lo >>> 8) & 255; m[total - 1] = lo & 255;
    for (var o = 0; o < total; o += 128) sha512Block(m, o, H);
    var out = new Uint8Array(64);
    for (var i = 0; i < 8; i++) {
      out[i * 8] = (H[i * 2] >>> 24) & 255; out[i * 8 + 1] = (H[i * 2] >>> 16) & 255;
      out[i * 8 + 2] = (H[i * 2] >>> 8) & 255; out[i * 8 + 3] = H[i * 2] & 255;
      out[i * 8 + 4] = (H[i * 2 + 1] >>> 24) & 255; out[i * 8 + 5] = (H[i * 2 + 1] >>> 16) & 255;
      out[i * 8 + 6] = (H[i * 2 + 1] >>> 8) & 255; out[i * 8 + 7] = H[i * 2 + 1] & 255;
    }
    return out;
  }

  /* ---------------- helpers ---------------- */
  function concat(a, b) {
    var out = new Uint8Array(a.length + b.length);
    out.set(a, 0); out.set(b, a.length);
    return out;
  }
  function leBytes(n) {
    return new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]);
  }
  function utf16le(str) {
    var out = new Uint8Array(str.length * 2);
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      out[i * 2] = c & 255; out[i * 2 + 1] = (c >> 8) & 255;
    }
    return out;
  }
  function b64(s) {
    var bin = global.atob(String(s).replace(/\s+/g, ''));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function wa(u8) { return global.CryptoJS.lib.WordArray.create(u8); }
  function waBytes(w) {
    var out = new Uint8Array(w.sigBytes);
    for (var i = 0; i < w.sigBytes; i++) out[i] = (w.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
    return out;
  }
  function aesCbcNoPad(keyBytes, ivBytes, dataBytes) {
    var dec = global.CryptoJS.AES.decrypt(
      { ciphertext: wa(dataBytes) },
      wa(keyBytes),
      { iv: wa(ivBytes), mode: global.CryptoJS.mode.CBC, padding: (global.CryptoJS.pad || global.CryptoJS.padding).NoPadding }
    );
    return waBytes(dec);
  }

  /* ---------------- Agile key derivation ---------------- */
  var BLOCK_KEYS = {
    input: new Uint8Array([0xfe, 0xa7, 0xd2, 0x76, 0x3b, 0x4b, 0x9e, 0x79]),
    value: new Uint8Array([0xd7, 0xaa, 0x0f, 0x6d, 0x30, 0x61, 0x34, 0x4e]),
    key: new Uint8Array([0x14, 0x6e, 0x0b, 0xe7, 0xab, 0xac, 0xd0, 0xd6])
  };
  var HASHES = {
    SHA1: { fn: sha1, size: 20, name: 'SHA-1' },
    SHA512: { fn: sha512, size: 64, name: 'SHA-512' }
  };

  function spin(password, salt, spinCount, hash) {
    var buf = new Uint8Array(4 + hash.size);
    var h = hash.fn(concat(salt, utf16le(password)));
    for (var i = 0; i < spinCount; i++) {
      buf[0] = i & 255; buf[1] = (i >>> 8) & 255; buf[2] = (i >>> 16) & 255; buf[3] = (i >>> 24) & 255;
      buf.set(h, 4);
      h = hash.fn(buf);
    }
    return h;
  }

  function deriveKey(spun, blockKey, hash, keyBytes) {
    var h = hash.fn(concat(spun, blockKey));
    var key = new Uint8Array(keyBytes);
    if (h.length >= keyBytes) key.set(h.subarray(0, keyBytes));
    else { key.set(h); for (var i = h.length; i < keyBytes; i++) key[i] = 0x36; }
    return key;
  }

  function xmlAttr(xml, tag, name) {
    var re = new RegExp('<' + tag + '\\b[^>]*?' + name + '="([^"]+)"');
    var m = xml.match(re);
    return m ? m[1] : null;
  }

  function decryptAgile(cfb, password) {
    var infoEntry = global.CFB.find(cfb, 'EncryptionInfo');
    var pkgEntry = global.CFB.find(cfb, 'EncryptedPackage');
    if (!infoEntry || !pkgEntry) throw new Error('암호화 정보를 읽지 못했습니다. 엑셀 파일이 맞는지 확인해 주세요.');

    var info = new Uint8Array(infoEntry.content);
    var verMajor = info[0] | (info[1] << 8);
    var verMinor = info[2] | (info[3] << 8);
    if (!(verMajor === 4 && verMinor === 4)) {
      throw new Error('이 파일은 예전 방식(표준 암호화)으로 잠겨 있습니다. 엑셀에서 "다른 이름으로 저장 → 도구 → 일반 옵션"으로 암호를 다시 설정해 저장하거나, 암호를 푼 사본을 올려 주세요.');
    }
    var xml = new TextDecoder('utf-8').decode(info.subarray(8));

    var salt = b64(xmlAttr(xml, 'keyData', 'saltValue'));
    var hashName = String(xmlAttr(xml, 'p:encryptedKey', 'hashAlgorithm') || 'SHA1').toUpperCase();
    var hash = HASHES[hashName];
    if (!hash) throw new Error('이 파일의 암호 방식(' + hashName + ')은 브라우저에서 풀 수 없습니다. 엑셀에서 암호를 풀고 저장한 사본을 올려 주세요.');
    var keyBits = parseInt(xmlAttr(xml, 'p:encryptedKey', 'keyBits'), 10) || 128;
    var keyBytes = keyBits / 8;
    var spinCount = parseInt(xmlAttr(xml, 'p:encryptedKey', 'spinCount'), 10) || 100000;
    var keySalt = b64(xmlAttr(xml, 'p:encryptedKey', 'saltValue'));
    var encVerifierInput = b64(xmlAttr(xml, 'p:encryptedKey', 'encryptedVerifierHashInput'));
    var encVerifierValue = b64(xmlAttr(xml, 'p:encryptedKey', 'encryptedVerifierHashValue'));
    var encKeyValue = b64(xmlAttr(xml, 'p:encryptedKey', 'encryptedKeyValue'));

    var spun = spin(password, keySalt, spinCount, hash);
    var kInput = deriveKey(spun, BLOCK_KEYS.input, hash, keyBytes);
    var kValue = deriveKey(spun, BLOCK_KEYS.value, hash, keyBytes);
    var kKey = deriveKey(spun, BLOCK_KEYS.key, hash, keyBytes);

    var verifierInput = aesCbcNoPad(kInput, keySalt, encVerifierInput);
    var verifierValue = hash.fn(verifierInput);
    var storedVerifier = aesCbcNoPad(kValue, keySalt, encVerifierValue).subarray(0, hash.size);

    var ok = true;
    for (var i = 0; i < hash.size; i++) if (verifierValue[i] !== storedVerifier[i]) { ok = false; break; }
    if (!ok) throw new Error('비밀번호가 맞지 않습니다. 파일 비밀번호를 다시 확인해 주세요.');

    var secretKey = aesCbcNoPad(kKey, keySalt, encKeyValue).subarray(0, keyBytes);

    var pkg = new Uint8Array(pkgEntry.content);
    var dv = new DataView(pkg.buffer, pkg.byteOffset, pkg.byteLength);
    var totalSize = dv.getUint32(0, true) + dv.getUint32(4, true) * 4294967296;
    var body = pkg.subarray(8);

    var out = new Uint8Array(body.length);
    var off = 0, blockNo = 0;
    while (off < body.length) {
      var len = Math.min(4096, body.length - off);
      var iv = hash.fn(concat(salt, leBytes(blockNo))).subarray(0, 16);
      var plain = aesCbcNoPad(secretKey, iv, body.subarray(off, off + len));
      out.set(plain, off);
      off += len; blockNo++;
    }
    return out.subarray(0, totalSize);
  }

  function isOle(buf) {
    var sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    var b = new Uint8Array(buf, 0, 8);
    for (var i = 0; i < 8; i++) if (b[i] !== sig[i]) return false;
    return true;
  }

  function openFile(arrayBuffer, password) {
    return new Promise(function (resolve, reject) {
      try {
        var bytes = new Uint8Array(arrayBuffer);
        var isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
        if (isZip) { resolve({ bytes: bytes, encrypted: false }); return; }
        if (!isOle(arrayBuffer)) { resolve({ bytes: bytes, encrypted: false }); return; }

        var cfb = global.CFB.read(bytes, { type: 'array' });
        var hasInfo = global.CFB.find(cfb, 'EncryptionInfo');
        if (!hasInfo) { resolve({ bytes: bytes, encrypted: false, legacy: true }); return; }
        if (!password) { reject(new Error('비밀번호가 걸린 파일입니다. 파일 비밀번호를 입력해 주세요.')); return; }

        resolve({ bytes: decryptAgile(cfb, password), encrypted: true });
      } catch (e) {
        reject(e);
      }
    });
  }

  global.PRIME_CRYPTO = { openFile: openFile, sha1: sha1, sha512: sha512, decryptAgile: decryptAgile };
})(window);
