/* =========================================================================
 * 브라우저 내 엑셀 복호화 (OOXML Agile Encryption)
 * - 파일은 서버로 보내지 않습니다. 모든 연산은 이 페이지 안에서만.
 * - SHA-1 은 속도를 위해 자체 구현(100,000회 spin 대응)하고, AES-CBC 는 CryptoJS 를 씁니다.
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

  function spin(password, salt, spinCount) {
    var buf = new Uint8Array(24);
    var h = sha1State(concat(salt, utf16le(password)));
    for (var i = 0; i < spinCount; i++) {
      buf[0] = i & 255; buf[1] = (i >>> 8) & 255; buf[2] = (i >>> 16) & 255; buf[3] = (i >>> 24) & 255;
      buf.set(stateBytes(h), 4);
      h = sha1State(buf);
    }
    return stateBytes(h);
  }

  function deriveKey(spun, blockKey) {
    var h = sha1(concat(spun, blockKey));
    var key = new Uint8Array(16);
    if (h.length >= 16) key.set(h.subarray(0, 16));
    else { key.set(h); for (var i = h.length; i < 16; i++) key[i] = 0x36; }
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
      throw new Error('이 파일은 예전 방식(표준 암호화)으로 잠겨 있습니다. 엑셀에서 "다른 이름으로 저장 → 도구 → 일반 옵션 → 암호 설정"으로 다시 저장하거나, 암호를 푼 사본을 올려 주세요.');
    }
    var xml = new TextDecoder('utf-8').decode(info.subarray(8));

    var salt = b64(xmlAttr(xml, 'keyData', 'saltValue'));
    var spinCount = parseInt(xmlAttr(xml, 'p:encryptedKey', 'spinCount'), 10) || 100000;
    var keySalt = b64(xmlAttr(xml, 'p:encryptedKey', 'saltValue'));
    var encVerifierInput = b64(xmlAttr(xml, 'p:encryptedKey', 'encryptedVerifierHashInput'));
    var encVerifierValue = b64(xmlAttr(xml, 'p:encryptedKey', 'encryptedVerifierHashValue'));
    var encKeyValue = b64(xmlAttr(xml, 'p:encryptedKey', 'encryptedKeyValue'));

    var spun = spin(password, keySalt, spinCount);
    var kInput = deriveKey(spun, BLOCK_KEYS.input);
    var kValue = deriveKey(spun, BLOCK_KEYS.value);
    var kKey = deriveKey(spun, BLOCK_KEYS.key);

    var verifierInput = aesCbcNoPad(kInput, keySalt, encVerifierInput);
    var verifierValue = sha1(verifierInput);
    var storedVerifier = aesCbcNoPad(kValue, keySalt, encVerifierValue).subarray(0, 20);

    var ok = true;
    for (var i = 0; i < 20; i++) if (verifierValue[i] !== storedVerifier[i]) { ok = false; break; }
    if (!ok) throw new Error('비밀번호가 맞지 않습니다. 파일 비밀번호를 다시 확인해 주세요.');

    var secretKey = aesCbcNoPad(kKey, keySalt, encKeyValue).subarray(0, 16);

    var pkg = new Uint8Array(pkgEntry.content);
    var dv = new DataView(pkg.buffer, pkg.byteOffset, pkg.byteLength);
    var totalSize = dv.getUint32(0, true) + dv.getUint32(4, true) * 4294967296;
    var body = pkg.subarray(8);

    var out = new Uint8Array(body.length);
    var off = 0, blockNo = 0;
    while (off < body.length) {
      var len = Math.min(4096, body.length - off);
      var iv = sha1(concat(salt, leBytes(blockNo))).subarray(0, 16);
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

  global.PRIME_CRYPTO = { openFile: openFile, sha1: sha1, decryptAgile: decryptAgile };
})(window);
