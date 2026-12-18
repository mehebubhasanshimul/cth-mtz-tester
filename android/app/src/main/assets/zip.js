// CTH MTZ Tester - original minimal ZIP reader/writer (store + deflate read)
(function (root) {
  'use strict';
  var CRC_TABLE = null;
  function crc32(bytes) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Int32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[n] = c;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }

  async function inflateRaw(data) {
    if (typeof DecompressionStream !== 'undefined') {
      var ds = new DecompressionStream('deflate-raw');
      var stream = new Blob([data]).stream().pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    if (typeof require !== 'undefined') {
      var zlib = require('zlib');
      return new Uint8Array(zlib.inflateRawSync(Buffer.from(data)));
    }
    throw new Error('Deflate not supported on this device');
  }

  async function parseZip(buffer) {
    var bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var eocd = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (u32(view, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Not a valid .mtz/.zip file');
    var count = u16(view, eocd + 10);
    var cdOffset = u32(view, eocd + 16);
    var entries = [];
    var p = cdOffset;
    var dec = new TextDecoder('utf-8');
    for (var e = 0; e < count; e++) {
      if (u32(view, p) !== 0x02014b50) throw new Error('Corrupt zip central directory');
      var method = u16(view, p + 10);
      var crc = u32(view, p + 16);
      var compSize = u32(view, p + 20);
      var nameLen = u16(view, p + 28);
      var extraLen = u16(view, p + 30);
      var commentLen = u16(view, p + 32);
      var localOffset = u32(view, p + 42);
      var name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extraLen + commentLen;
      if (name.endsWith('/')) continue;
      var lNameLen = u16(view, localOffset + 26);
      var lExtraLen = u16(view, localOffset + 28);
      var dataStart = localOffset + 30 + lNameLen + lExtraLen;
      var comp = bytes.subarray(dataStart, dataStart + compSize);
      var data;
      if (method === 0) data = new Uint8Array(comp);
      else if (method === 8) data = await inflateRaw(comp);
      else throw new Error('Unsupported zip method ' + method + ' in ' + name);
      entries.push({ name: name, data: data, crc: crc, method: method });
    }
    return entries;
  }

  function writeZip(entries) {
    var enc = new TextEncoder();
    var chunks = [], central = [], offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)) & 0xFFFF;
    var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    entries.forEach(function (entry) {
      var nameBytes = enc.encode(entry.name);
      var data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
      var crc = crc32(data);
      var local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true);
      local.setUint16(10, dosTime, true); local.setUint16(12, dosDate, true);
      local.setUint32(14, crc, true); local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true); local.setUint16(26, nameBytes.length, true);
      chunks.push(new Uint8Array(local.buffer), nameBytes, data);
      var cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
      cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
      cen.setUint16(12, dosTime, true); cen.setUint16(14, dosDate, true);
      cen.setUint32(16, crc, true); cen.setUint32(20, data.length, true);
      cen.setUint32(24, data.length, true); cen.setUint16(28, nameBytes.length, true);
      cen.setUint32(42, offset, true);
      central.push(new Uint8Array(cen.buffer), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    });
    var cdSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(8, entries.length, true); eocd.setUint16(10, entries.length, true);
    eocd.setUint32(12, cdSize, true); eocd.setUint32(16, offset, true);
    var all = chunks.concat(central, [new Uint8Array(eocd.buffer)]);
    var total = all.reduce(function (s, c) { return s + c.length; }, 0);
    var out = new Uint8Array(total), pos = 0;
    all.forEach(function (c) { out.set(c, pos); pos += c.length; });
    return out;
  }

  function xmlEscape(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function getTag(xml, tag) {
    var m = xml.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i'));
    if (!m) return '';
    return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
  }
  function setTag(xml, tag, value) {
    var re = new RegExp('<' + tag + '(\\s[^>]*)?>[\\s\\S]*?</' + tag + '>', 'i');
    var replacement = '<' + tag + '>' + xmlEscape(value) + '</' + tag + '>';
    if (re.test(xml)) return xml.replace(re, replacement);
    if (/<\/theme>/i.test(xml)) return xml.replace(/<\/theme>/i, '  ' + replacement + '\n</theme>');
    return xml + '\n' + replacement + '\n';
  }
  function parseDescription(xml) {
    return {
      title: getTag(xml, 'title'), designer: getTag(xml, 'designer'),
      author: getTag(xml, 'author'), version: getTag(xml, 'version'),
      description: getTag(xml, 'description'), uiVersion: getTag(xml, 'uiVersion')
    };
  }
  function applyDescription(xml, fields) {
    ['title', 'designer', 'author', 'version', 'description'].forEach(function (k) {
      if (fields[k] !== undefined && fields[k] !== '') xml = setTag(xml, k, fields[k]);
    });
    return xml;
  }

  var api = { crc32: crc32, parseZip: parseZip, writeZip: writeZip,
    parseDescription: parseDescription, applyDescription: applyDescription };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MtzZip = api;
})(typeof window !== 'undefined' ? window : globalThis);
