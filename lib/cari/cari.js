// Cari kata Al-Qur'an untuk SQ View: tulisan Arab, latin menurut bunyi, dan arti.
// Dijalankan sebagai Worker (tidak membuat layar macet). Indeks: ayat.json dan arti.json, dibuat buat_indeks_cari.py (daftar kode huruf ada di sana).
// Gagasan "samakan huruf yang bunyinya mirip" dari penelitian Lafzi (Istiadi, IPB, 2012); kode di berkas ini ditulis sendiri.
// Cara kerja: seluruh Al-Qur'an dianggap satu deretan bunyi. Ketikan dicocokkan ke semua letak sekaligus, tiap beda punya harga
// (beda ejaan murah, beda huruf mahal). Letak dengan harga terendah = paling mirip. Jadi spasi bebas dan salah ketik tetap ketemu.
'use strict';
const JAUH = 1e6;
const AYAS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const SA = []; AYAS.forEach((n, s) => { for (let a = 1; a <= n; a++) SA.push([s + 1, a]) });

// ---------- harga ----------
// BUNYI: kunci = huruf ketikan, isi = {kode di indeks: harga}. Yang tidak disebut = 100 (beda huruf).
const HB = {
  b: { b: 0 }, t: { t: 0, T: 0, V: 3, c: 45, d: 60 }, th: { V: 0, c: 5, t: 10, T: 10, Z: 40, D: 50 },
  s: { s: 0, S: 3, c: 10, C: 15, z: 60 }, sh: { S: 0, C: 5, s: 8, c: 20 }, sy: { C: 0, s: 25, S: 25, c: 30 }, ts: { c: 0, s: 8, S: 8, C: 25, t: 40 },
  j: { j: 0, z: 50, g: 60 }, h: { h: 0, H: 0, T: 3, x: 20 }, kh: { x: 0, H: 20, h: 25, k: 30, q: 35, g: 40 }, ch: { x: 5, H: 5, h: 10, C: 20, k: 30 },
  d: { d: 0, D: 3, v: 20, Z: 20, z: 40, t: 60 }, dz: { v: 0, Z: 3, z: 8, D: 10, d: 25, j: 50 }, dh: { D: 0, Z: 5, v: 10, d: 12, z: 20 }, zh: { Z: 0, z: 5, v: 8, D: 12 },
  z: { z: 0, v: 2, Z: 5, D: 25, j: 45, d: 45, s: 60 }, r: { r: 0, l: 70, g: 70 }, l: { l: 0, L: 0, r: 70, D: 50, n: 80 }, l2: { l: 0, L: 0, r: 70 },
  m: { m: 0, M: 0, N: 4, n: 45 }, n: { n: 0, N: 0, m: 45, M: 45, l: 80 }, ng: { N: 0, n: 3, g: 35, E: 35, m: 50 }, f: { f: 0 },
  k: { k: 0, q: 3, e: 4, '`': 4, x: 30, E: 30, "'": 45, g: 60 }, q: { q: 0, k: 8, x: 40, g: 55, e: 40, '`': 40 }, g: { g: 0, j: 35, q: 45, x: 45, k: 60 }, gh: { g: 0, x: 45, q: 60 },
  w: { w: 0, W: 0, u: 12, U: 12 }, y: { y: 0, Y: 0, i: 12, I: 12 }, "'": { E: 0, e: 0, "'": 0, '`': 0 },
  a: { a: 0, A: 0, O: 0, i: 50, I: 45, u: 50, U: 45 }, o: { a: 0, A: 0, O: 0, u: 8, U: 8, i: 60, I: 60, w: 25 },
  i: { i: 0, I: 0, O: 0, y: 8, Y: 8, u: 40, U: 40, a: 50, A: 45 }, e: { i: 4, I: 4, O: 0, a: 15, A: 15, y: 12, Y: 12, u: 45, U: 45 },
  u: { u: 0, U: 0, O: 0, w: 8, W: 8, i: 40, I: 40, a: 50, A: 45 }
};
for (const v of ['a', 'i', 'u', 'o', 'e']) HB[v + '2'] = HB[v];       // vokal kedua pada "aa", "a a"
const VOKAL = 45;
// huruf ketikan yang tidak punya pasangan di teks
const TB = { "'": 4, h: 40, w: 45, y: 45, l2: 25, e: 30, a: VOKAL, i: VOKAL, u: VOKAL, o: VOKAL, a2: 2, i2: 2, u2: 2, o2: 2, e2: 2 };
// bunyi di teks yang tidak ditulis di ketikan
const LB = { L: 0, O: 0, M: 2, P: 2, N: 2, "'": 8, E: 15, '`': 20, e: 25, T: 15, h: 45, H: 55, A: 10, I: 10, U: 10, a: VOKAL, i: VOKAL, u: VOKAL, W: 12, Y: 12, y: 50, w: 60 };
const AKHIRB = "AIUNTLMP'";                                             // sisa kata yang wajar tidak diketik (berhenti)

// TULISAN ARAB
const HA = {
  'ا': { A: 0, O: 0, "'": 0, e: 0, B: 0, a: 0, Y: 5 }, 'ء': { "'": 0, A: 10 }, 'أ': { "'": 0, A: 5, O: 5, e: 10 }, 'ؤ': { "'": 0, w: 5 }, 'ئ': { "'": 0, y: 5, Y: 5, i: 10 },
  'و': { w: 0, B: 0, u: 0, "'": 10, a: 0 }, 'ي': { y: 0, Y: 0, i: 0, "'": 15, A: 40, a: 0 }, 'ى': { Y: 0, y: 0, i: 0, A: 5, e: 5 },
  'ة': { T: 0, h: 3, t: 5 }, 'ه': { h: 0, T: 0, H: 60 }, 'ت': { t: 0, T: 5, V: 60 }, 'ب': { b: 0 }, 'ث': { c: 0, s: 50, t: 60 }, 'ج': { j: 0, H: 70, x: 70 }, 'ح': { H: 0, h: 60, x: 70, j: 70 }, 'خ': { x: 0, H: 70 },
  'د': { d: 0, v: 50, D: 60 }, 'ذ': { v: 0, d: 50, z: 50, Z: 50 }, 'ر': { r: 0, z: 70 }, 'ز': { z: 0, v: 50, r: 70, Z: 50 }, 'س': { s: 0, S: 50, c: 50, C: 60 }, 'ش': { C: 0, s: 60 }, 'ص': { S: 0, s: 50, D: 70 },
  'ض': { D: 0, Z: 40, d: 60 }, 'ط': { V: 0, t: 60, Z: 70 }, 'ظ': { Z: 0, D: 40, z: 50, v: 50, V: 70 }, 'ع': { E: 0, g: 70, "'": 60 }, 'غ': { g: 0, E: 70 }, 'ف': { f: 0, q: 80 }, 'ق': { q: 0, k: 60, f: 80 },
  'ك': { k: 0, q: 60 }, 'ل': { l: 0 }, 'م': { m: 0 }, 'ن': { n: 0 }
};
const TA = { 'ا': 30, 'أ': 40, 'ء': 25, 'ؤ': 60, 'ئ': 60 };
const LA = { e: 1, a: 0, u: 0, i: 0, "'": 10, O: 12, A: 30, Y: 40, B: 40 };
const AKHIRA = 'aeui';

function tabel(sandi, H, L) { // {huruf ketikan:{kode:harga}} -> larik angka supaya cepat
  const no = {}; [...sandi].forEach((c, i) => no[c] = i + 1); const n = sandi.length + 1, buang = new Int32Array(n), baris = {};
  for (const c of sandi) buang[no[c]] = L[c] === undefined ? 100 : L[c];
  for (const k in H) { const r = new Int32Array(n).fill(100); for (const c in H[k]) if (no[c]) r[no[c]] = H[k][c]; if (no.P) r[no.P] = 15; baris[k] = r }
  return { no, buang, baris };
}
const HURUFB = "btTsScCjhHxdDzZvVrlLmMnNfqkgwWyYEe'`aiuAIUOP", HURUFA = "'AOaYeBuibtTcjHxdvrzsSCDVZEgfqklmnhwy";
const MB = tabel(HURUFB, HB, LB), MA = tabel(HURUFA, HA, LA);

// ---------- indeks ----------
// satu deretan: K = kode huruf, kt = nomor kata (seluruh Al-Qur'an), ay = nomor ayat; 0 = batas surat
// awal = denda bila ketikan mulai di situ: 0 awal kata (sesudah al- juga), 4 sesudah wa- fa- bi- li- ka- sa-, 12 di tengah kata; ujung = 1 bila sisa katanya wajar tidak diketik
const SAMBUNG = /^(?:w[aA]|f[aA]|b[iI]|l[iI]|k[aA]|s[aA]|w|f|b|l|k)(?=.{2})/, LUNAK = /^(?:O[lL]|O|['E])/;
function susun(baris, M, akhir) {
  let n = 0; for (const b of baris) n += b.length + 1; n += 115;
  const K = new Uint8Array(n), kt = new Int32Array(n), ay = new Int32Array(n), awal = new Uint8Array(n).fill(12), ujung = new Uint8Array(n), kataAyat = new Int32Array(baris.length + 1);
  let p = 0, w = 0;
  for (let i = 0; i < baris.length; i++) {
    if (SA[i][1] === 1) { K[p] = 0; kt[p] = w; ay[p] = i; p++ }
    kataAyat[i] = w;
    for (const kata of baris[i].split(' ')) {
      if (kata !== '_') { const p0 = p; for (let k = 0; k < kata.length; k++) { K[p] = M.no[kata[k]] || 0; kt[p] = w; ay[p] = i; p++ }
        const longgar = (x, denda) => { awal[p0 + x] = Math.min(awal[p0 + x], denda); const r = kata.slice(x), l = r.match(LUNAK); if (l) { if (l[0].length > 1 && r.length > 2) awal[p0 + x + 1] = Math.min(awal[p0 + x + 1], denda); if (r.length > l[0].length) { awal[p0 + x + l[0].length] = Math.min(awal[p0 + x + l[0].length], denda); if ("'E".includes(r[l[0].length]) && r.length > l[0].length + 1) awal[p0 + x + l[0].length + 1] = Math.min(awal[p0 + x + l[0].length + 1], denda) } } };
        longgar(0, 0); const sb = kata.match(SAMBUNG); if (sb) longgar(sb[0].length, 4);
        let e = p - 1; ujung[e] = 1; while (e > p0 && akhir.includes(kata[e - p0])) ujung[--e] = 1 }
      w++;
    }
  }
  kataAyat[baris.length] = w; return { K: K.subarray(0, p), kt, ay, awal, ujung, kataAyat, n: p };
}

// ---------- pencocokan ----------
// harga terendah untuk memuat seluruh ketikan yang berakhir di tiap letak; yang melewati batas tidak diteruskan
function telusur(I, M, tok, harga, batas) {
  const m = tok.length, D = new Int32Array(m + 1), S = new Int32Array(m + 1), T = new Int32Array(m + 1), nk = M.buang.length, R = new Int32Array((m + 1) * nk), hasil = [], K = I.K, N = I.n, buang = M.buang;
  batas = Math.floor(batas); for (let i = 0; i < m; i++) { T[i + 1] = harga[i]; R.set(M.baris[tok[i]], (i + 1) * nk) }
  let akhir = 0; const ulang = j => { D[0] = 0; S[0] = j; akhir = 0; let x = 0; for (let i = 1; i <= m; i++) { x += T[i]; D[i] = x; S[i] = j; if (x <= batas) akhir = i } };
  ulang(0); let kini = null;
  for (let j = 0; j < N; j++) {
    const c = K[j]; if (!c) { ulang(j + 1); continue }
    const del = buang[c]; let dg = 0, sg = j, kiri = 0, skiri = j + 1, baru = 0; D[0] = 0; const akhir0 = akhir;
    for (let i = 1, r = nk + c; i <= m; i++, r += nk) {
      const atas = i <= akhir0 ? D[i] : JAUH, satas = S[i];               // kolom sebelumnya, baris yang sama
      if (i > akhir0 + 1 && kiri > batas) break;
      let v = dg + R[r], s = sg; const x = atas + del; if (x < v) { v = x; s = satas } const y = kiri + T[i]; if (y < v) { v = y; s = skiri }
      dg = atas; sg = satas; D[i] = v; S[i] = s; kiri = v; skiri = s; if (v <= batas) baru = i;
    }
    akhir = baru;
    if (baru === m) {
      let h = D[m]; const s = S[m]; h += I.awal[s]; if (!I.ujung[j]) h += 6;
      if (h <= batas) { if (kini && s <= kini.e) { if (h < kini.h) { kini.s = s; kini.e = j; kini.h = h } } else { kini = { s, e: j, h }; hasil.push(kini) } }
    }
  }
  return hasil;
}

// ---------- ketikan latin -> bunyi ----------
const GANDA = { sy: 1, sh: 1, ts: 1, th: 1, dz: 1, dh: 1, zh: 1, kh: 1, ch: 1, gh: 1, ng: 1 };
function latin(q) {
  q = q.toLowerCase().replace(/[ʿʾʼ`‘’´]/g, "'").replace(/ñ/g, 'ng').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z']/g, ' ').replace(/oo/g, 'u').replace(/x/g, 'ks').replace(/[pv]/g, 'f').replace(/c(?!h)/g, 'k');
  const T = [];
  const huruf = q.replace(/ +/g, '');
  for (let i = 0; i < huruf.length;) {
    const d = huruf.substr(i, 2); let t = GANDA[d] ? d : huruf[i]; i += t.length; const z = T[T.length - 1];
    if ('aiuoe'.includes(t)) { if (z && z[0] === t && T.length) t = t + '2' }
    else { if (z === t || z === t + '2') continue; if (t.length === 2 && z === t[0]) T.pop(); if (t === 'l' && (z === 'd' || z === 'dh')) t = 'l2' }
    T.push(t);
  }
  return T;
}
const bobot = t => 'aiuoe'.includes(t[0]) ? (t[1] ? 0 : VOKAL) : t === "'" ? 0 : t === 'h' || t === 'w' || t === 'y' ? 70 : t === 'l2' ? 40 : 100;
const BASMALAH = /^b[ie]s?m[ie]l+ah[ie]?r+[oa]h?m[ae]n[ie]r+[oa]h?[ie]*m/;

function arabKe(q) {
  return [...q.normalize('NFC').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u08f0-\u08f2\u0640]/g, '').replace(/[إآٲٳ]/g, 'أ').replace(/ٱ/g, 'ا').replace(/[ڪک]/g, 'ك').replace(/[یے]/g, 'ي').replace(/[ہھۀ]/g, 'ه').replace(/[^ء-ي]/g, '')]
    .filter((c, i, L) => HA[c] && !(c === 'ل' && L[i - 1] === 'ل') && !(c === 'ا' && L[i - 1] === 'ا'));
}
const bobotA = c => 'اأء'.includes(c) ? 30 : c === 'ؤ' || c === 'ئ' ? 60 : 100;

// ---------- hasil ----------
let IB = null, IA = null, ARTI = null;
function rapikan(I, C, W) { // letak-letak -> per ayat, urut paling mirip lalu urutan mushaf
  const per = new Map(), batasKiri = p => p === 0 || I.ay[p - 1] !== I.ay[p] || !I.K[p - 1], batasKanan = p => p + 1 >= I.n || I.ay[p + 1] !== I.ay[p];
  const mulai = p => { while (!batasKiri(p) && I.awal[p - 1] === 0 && I.kt[p - 1] === I.kt[p]) p--; return batasKiri(p) }, habis = p => { while (!batasKanan(p) && I.kt[p + 1] === I.kt[p] && I.ujung[p]) p++; return batasKanan(p) };
  for (const c of C) { const a = I.ay[c.s]; (per.get(a) || per.set(a, []).get(a)).push(c) }
  const H = [];
  for (const [a, L] of per) {
    const h = Math.min(...L.map(c => c.h)), b = I.ay[L.find(c => c.h === h).e];
    const w = L.filter(c => c.h <= h + 25).map(c => [I.kt[c.s] - I.kataAyat[a], I.kt[c.e] - I.kataAyat[a]]);   // nomor kata dihitung dari ayat pertama, boleh lewat ke ayat berikut
    H.push({ i: a, n: b - a + 1, h, w, t: Math.round(h / Math.max(8, W * .02)) - (L.some(c => c.h === h && mulai(c.s) && habis(c.e)) ? 1.5 : 0) });   // beda sangat kecil dianggap sama; ketikan = satu ayat utuh didahulukan
  }
  H.sort((x, y) => x.t - y.t || x.i - y.i); return H;
}
function jalankan(I, M, tok, harga, W) {
  const saring = (H, jarak) => { const a = Math.min(...H.map(x => x.h)); return H.filter(x => x.h <= a + jarak) };
  let H = rapikan(I, telusur(I, M, tok, harga, Math.max(20, W * .09)), W);                                   // putaran 1: cocok (hanya beda ejaan). Batas kecil = cepat
  if (H.length) return { hasil: saring(H, W <= 330 ? 7 : Math.max(10, W * .06)), mungkin: false };
  H = rapikan(I, telusur(I, M, tok, harga, W <= 200 ? W * .2 : W <= 330 ? W * .3 : W * .36), W);             // putaran 2: "Mungkin maksudnya"
  if (H.length) H = saring(H, Math.max(40, W * .08)).slice(0, 30);
  return { hasil: H, mungkin: H.length > 0 };
}
function cariBunyi(q) {
  const kerja = q => { const T = latin(q), W = T.reduce((x, t) => x + bobot(t), 0); if (q.replace(/[^a-z]/gi, '').length < 3 || T.length < 2) return { hasil: [], pendek: true }; return jalankan(IB, MB, T, T.map(t => TB[t] === undefined ? 100 : TB[t]), W) };
  const R = kerja(q); if (R.hasil.length && !R.mungkin) return R;
  const h = q.toLowerCase().replace(/[^a-z]/g, ''), m = h.match(BASMALAH); if (m && h.length - m[0].length > 3) { const S = kerja(h.slice(m[0].length)); if (S.hasil.length) return S } return R;
}
function cariArab(q) {
  const kerja = T => { if (T.length < 2) return T.length ? { hasil: [], pendek: true } : { hasil: [] }; return jalankan(IA, MA, T, T.map(c => TA[c] === undefined ? 100 : TA[c]), T.reduce((x, c) => x + bobotA(c), 0)) };
  const T = arabKe(q), R = kerja(T); if (R.hasil.length && !R.mungkin) return R;
  const s = T.join(''), b = arabKe('بسم الله الرحمن الرحيم').join(''); if (s.startsWith(b) && s.length > b.length + 1) { const S = kerja(T.slice(b.length)); if (S.hasil.length) return S } return R;
}

// ---------- arti ----------
const UMUM = new Set('yang dan di ke dari itu ini adalah dengan untuk pada akan tidak ada atau sebagai oleh dalam para bagi maka'.split(' '));
const SAMA = [[/\b(sholat|shalat|solat|sholawat)\b/g, 'salat'], [/\b(alquran|alqur an|al quran|al qur an|quran|koran)\b/g, 'al-quran'], [/\b(sholeh|soleh|shaleh)\b/g, 'saleh'], [/\badzab\b/g, 'azab'], [/\b(dzalim|zhalim|dhalim|dholim|lalim)\b/g, 'zalim'], [/\bjin\b/g, 'jin'], [/\bsetan|syetan|syaitan|syaithan\b/g, 'setan'], [/\bramadhan\b/g, 'ramadan'], [/\b(fir aun)\b/g, 'firaun'], [/\bsyurga\b/g, 'surga'], [/\bdo a\b/g, 'doa']];
function rapiArti(q) { q = q.toLowerCase().replace(/(\w)['’‘`](?=\w)/g, '$1').replace(/[^0-9a-zà-ÿ-]+/g, ' ').trim(); for (const [a, b] of SAMA) q = q.replace(a, b); return q }
function cariArti(q) {
  q = rapiArti(q); const semua = q.split(' ').filter(Boolean); let kata = [...new Set(semua)]; const inti = kata.filter(k => !UMUM.has(k) && k.length > 1); if (inti.length) kata = inti; if (!kata.length || kata.join('').length < 2) return { hasil: [], pendek: true };
  const { t } = ARTI, N = t.length, nilai = kata.map(k => { const pola = ' ' + k, d = pangkal(k); let ada = 0; const p = new Uint8Array(N);   // mutu: 4 kata utuh, 3 awal kata, 2 di dalam kata, 1 kata dasarnya saja
    for (let i = 0; i < N; i++) { const x = t[i], u = x.indexOf(pola); if (u >= 0) { const z = x.charCodeAt(u + pola.length); p[i] = z === 32 || z === 45 || x.indexOf(pola + ' ') >= 0 ? 4 : 3; ada++ } else if (k.length > 2 && x.indexOf(k) >= 0) { p[i] = 2; ada++ } else if (d && x.indexOf(d) >= 0) { p[i] = 1; ada++ } }
    return { k, d, p, idf: ada ? Math.log(1 + N / ada) : 0, ada } });
  const hidup = nilai.filter(v => v.ada), total = hidup.reduce((x, v) => x + v.idf, 0); if (!hidup.length) return { hasil: [], kata: [] };
  const frasa = ' ' + semua.join(' '), H = [];
  for (let i = 0; i < N; i++) { let s = 0, n = 0, mutu = 0; for (const v of hidup) if (v.p[i]) { s += v.idf; n++; mutu += v.p[i] } if (!n) continue;
    H.push({ i, n: 1, s: s / total, semua: n === kata.length, m: mutu / n, f: semua.length > 1 && t[i].includes(frasa) ? 1 : 0 }) }
  const penuh = H.filter(x => x.semua), L = penuh.length ? penuh : H.filter(x => x.s >= .5);
  if (hidup.length > 1 && L.length < 2000) for (const x of L) x.r = Math.round(rentang(t[x.i], hidup.filter(v => v.p[x.i]).map(v => v.p[x.i] === 1 ? v.d : v.k)) / 25);   // kata-katanya berdekatan = lebih mungkin
  L.sort((x, y) => y.f - x.f || Math.round(y.s * 20) - Math.round(x.s * 20) || Math.round(y.m) - Math.round(x.m) || (x.r || 0) - (y.r || 0) || x.i - y.i);
  return { hasil: (penuh.length ? L : L.slice(0, 60)).map(x => ({ i: x.i, n: 1 })), mungkin: !penuh.length && L.length > 0, kata: hidup.flatMap(v => v.d ? [v.k, v.d] : [v.k]) };
}
// kata dasar kasar: jenismu -> jenis, bersabar -> sabar
function pangkal(k) { let d = k; if (k.length > 6) d = d.replace(/(nya|lah|kah|ku|mu)$/, ''); if (d.length > 6) d = d.replace(/^(ber|ter|di)/, ''); return d !== k && d.length > 3 ? d : '' }
function rentang(x, K) { // jarak huruf terpendek yang memuat semua kata
  const L = []; K.forEach((k, n) => { let i = -1; while ((i = x.indexOf(k, i + 1)) >= 0) L.push([i, n]) }); L.sort((a, b) => a[0] - b[0]);
  const c = K.map(() => 0); let ada = 0, a = 0, r = 9999; for (let b = 0; b < L.length; b++) { if (!c[L[b][1]]++) ada++; while (ada === K.length) { r = Math.min(r, L[b][0] - L[a][0]); if (!--c[L[a++][1]]) ada-- } } return r;
}

function pasangAyat(j) { IB = susun(j.b, MB, AKHIRB); IA = susun(j.r, MA, AKHIRA) }
function pasangArti(j) { ARTI = { t: j.t.map(x => ' ' + x + ' ') } }
const ARAB = /[\u0621-\u064a\u0671]/;
function cari(q, cara) { const r = cara === 'arti' ? cariArti(q) : ARAB.test(q) ? cariArab(q) : cariBunyi(q); r.jenis = cara === 'arti' ? 'arti' : ARAB.test(q) ? 'arab' : 'bunyi'; r.hasil = r.hasil.map(x => ({ s: SA[x.i][0], a: SA[x.i][1], n: x.n, w: x.w, h: x.h })); return r }

if (typeof module !== 'undefined' && module.exports) module.exports = { cari, pasangAyat, pasangArti, latin, SA };
else if (typeof importScripts === 'function') {
  const v = new URL(self.location.href).search, muat = {};
  const ambil = n => muat[n] || (muat[n] = fetch(n + '.json' + v).then(r => { if (!r.ok) throw new Error('indeks ' + n + ' ' + r.status); return r.json() }).then(n === 'ayat' ? pasangAyat : pasangArti).catch(e => { delete muat[n]; throw e }));
  self.onmessage = async e => { const { id, q, cara } = e.data; try { await ambil(cara === 'arti' ? 'arti' : 'ayat'); const t = performance.now(), r = q ? cari(q, cara) : { hasil: [] }; r.ms = performance.now() - t; self.postMessage({ id, q, r }) } catch (x) { self.postMessage({ id, q, galat: String(x && x.message || x) }) } };
}
