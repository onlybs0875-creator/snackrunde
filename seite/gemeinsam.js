const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const euro = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const summe = p => p.reduce((a, x) => a + (x.cent + (x.pfand || 0)) * x.menge, 0); // mit Pfand
// "4,50", "4.50", "1.234,50" -> Cent; null bei ungültiger Eingabe
function centAus(t) {
  let s = String(t).replace(/[€\s]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return /^\d{1,4}(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : null;
}
// Der Warenkorb steckt im Teil hinter dem #. Diesen Teil schickt der Browser nie an einen Server.
function packe(korb) {
  const b = new TextEncoder().encode(JSON.stringify([1, korb.wer, korb.name, korb.am, korb.posten.map(p => [p.name, p.cent, p.menge, p.ort || '', p.pfand || 0])]));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// Links können von jedem kommen, darum wird alles geprüft und gekürzt. null = unbrauchbar.
function entpacke(text) {
  const k = String(text).match(/#korb=([\w-]+)/)?.[1]; if (!k || k.length > 20000) return null;
  try {
    const [v, wer, name, am, posten] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    const ganz = (n, von, bis) => Number.isInteger(n) && n >= von && n <= bis;
    if (v !== 1 || typeof wer !== 'string' || !wer || typeof name !== 'string' || !name.trim() || !ganz(am, 1, 1e14) || !Array.isArray(posten) || !posten.length || posten.length > 100) return null;
    if (!posten.every(p => Array.isArray(p) && typeof p[0] === 'string' && p[0].trim() && ganz(p[1], 0, 1e6) && ganz(p[2], 1, 99) && ganz(p[4], 0, 1e5))) return null;
    return { wer: wer.slice(0, 40), name: name.trim().slice(0, 30), am, posten: posten.map(p => ({ name: p[0].slice(0, 80), cent: p[1], menge: p[2], ort: String(p[3] || '').slice(0, 60), pfand: p[4] })) };
  } catch { return null; }
}
let toastZeit;
// Teilt eine Liste nach Läden auf: [[Laden, Produkte], …]
const LADENFOLGE = ['Edeka', 'Penny', 'Aldi', 'Rewe', 'dm', 'Uber Eats'];
function nachLaden(posten) {
  const m = new Map(); for (const p of posten) { const o = p.ort || 'Andere'; m.has(o) ? m.get(o).push(p) : m.set(o, [p]); }
  const rang = o => { const i = LADENFOLGE.indexOf(o); return i < 0 ? 99 : i; };
  return [...m].sort(([a], [b]) => rang(a) - rang(b) || a.localeCompare(b, 'de'));
}
function toast(t) { $('#toast').textContent = t; $('#toast').hidden = false; clearTimeout(toastZeit); toastZeit = setTimeout(() => { $('#toast').hidden = true; }, 3500); }
// Öffnet das Teilen-Menü des Handys, sonst wird der Text kopiert.
async function teile(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); return true; } catch (f) { if (f.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('Link kopiert. Füg ihn jetzt in WhatsApp ein.'); return true; }
  catch { toast('Teilen klappt in diesem Browser nicht.'); return false; }
}
function frage(html, fertig, ja = 'Speichern', zwang = false) {
  const f = $('#dialog form');
  f.innerHTML = html + `<p class="fehler" role="alert" hidden></p><div class="knoepfe">${zwang ? '' : '<button type="button" class="rand">Abbrechen</button>'}<button class="voll">${ja}</button></div>`;
  if (!zwang) f.querySelector('.rand').onclick = () => $('#dialog').close();
  $('#dialog').oncancel = e => { if (zwang) e.preventDefault(); };
  f.onsubmit = e => { const s = fertig(new FormData(f)); if (s) { e.preventDefault(); f.querySelector('.fehler').textContent = s; f.querySelector('.fehler').hidden = false; } };
  $('#dialog').showModal();
}
navigator.serviceWorker?.register('sw.js');
