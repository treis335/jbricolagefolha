// lib/i18n/translator.ts
// Tradução em tempo de execução, SEM mexer em cada ecrã.
//  - Dicionário de frases (pt → en/bn); frases com {0},{1} funcionam como padrões (ex.: "{0} dias").
//  - Só altera o TEXTO dos nós já existentes (nodeValue) e atributos placeholder/title/aria-label/alt —
//    nunca cria nem remove elementos, por isso o React continua a funcionar normalmente.
//  - Com o idioma "pt" (padrão) nada disto arranca.
import { DICIONARIO } from "./dicionario"

export type Lang = "pt" | "en" | "bn"
type Alvo = "en" | "bn"
interface Matchers { exact: Map<string, string>; patterns: { re: RegExp; tpl: string }[] }

const cache: Partial<Record<Alvo, Matchers>> = {}
const norm = (s: string) => s.replace(/\s+/g, " ").trim()

function matchers(lang: Alvo): Matchers {
  const c = cache[lang]
  if (c) return c
  const exact = new Map<string, string>()
  const patterns: { re: RegExp; tpl: string }[] = []
  for (const [pt, en, bn] of DICIONARIO) {
    const tr = lang === "en" ? en : bn
    const key = norm(pt)
    if (/\{\d+\}/.test(key)) {
      const esc = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      patterns.push({ re: new RegExp("^" + esc.replace(/\\\{(\d+)\\\}/g, "(.*?)") + "$"), tpl: tr })
    } else exact.set(key, tr)
  }
  return (cache[lang] = { exact, patterns })
}

/** Devolve a tradução, ou null se não houver. Mantém os espaços do início/fim. */
export function traduzir(texto: string, lang: Lang): string | null {
  if (lang === "pt") return null
  const key = norm(texto)
  if (!key) return null
  const m = matchers(lang)
  let out = m.exact.get(key) ?? null
  if (out === null) {
    for (const p of m.patterns) {
      const r = key.match(p.re)
      if (r) { out = p.tpl.replace(/\{(\d+)\}/g, (_, i) => r[Number(i) + 1] ?? ""); break }
    }
  }
  if (out === null) return null
  return (texto.match(/^\s*/)?.[0] ?? "") + out + (texto.match(/\s*$/)?.[0] ?? "")
}

// ── DOM ──────────────────────────────────────────────────────────────────────
const ATTRS = ["placeholder", "title", "aria-label", "alt"]
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "NOSCRIPT", "CODE", "PRE"])
const ignorar = (el: Element | null) => !!el?.closest('[translate="no"],.notranslate,[contenteditable="true"]')

function noTexto(n: Text, lang: Lang) {
  try { noTextoImpl(n, lang) } catch { /* o tradutor nunca pode partir a app */ }
}
function noTextoImpl(n: Text, lang: Lang) {
  const p = n.parentElement
  if (!p || SKIP.has(p.tagName) || ignorar(p)) return
  const v = n.nodeValue
  if (!v || !v.trim()) return
  const t = traduzir(v, lang)
  if (t !== null && t !== v) n.nodeValue = t
}
function noElemento(e: Element, lang: Lang) {
  try { noElementoImpl(e, lang) } catch { /* idem */ }
}
function noElementoImpl(e: Element, lang: Lang) {
  for (const a of ATTRS) {
    const v = e.getAttribute(a)
    if (!v) continue
    const t = traduzir(v, lang)
    if (t !== null && t !== v) e.setAttribute(a, t)
  }
}
function varrer(raiz: Node, lang: Lang) {
  try { varrerImpl(raiz, lang) } catch { /* idem */ }
}
function varrerImpl(raiz: Node, lang: Lang) {
  if (raiz.nodeType === 3) { noTexto(raiz as Text, lang); return }
  if (raiz.nodeType !== 1) return
  const r = raiz as Element
  if (ignorar(r)) return
  noElemento(r, lang)
  const w = r.ownerDocument.createTreeWalker(r, 1 /* ELEMENT */ | 4 /* TEXT */)
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) noTexto(n as Text, lang); else noElemento(n as Element, lang)
  }
}

/** Arranca o tradutor. Devolve a função para o parar. */
export function iniciarTradutor(lang: Lang, doc: Document = document): () => void {
  try { return iniciarTradutorImpl(lang, doc) } catch { return () => {} }
}
function iniciarTradutorImpl(lang: Lang, doc: Document): () => void {
  if (lang === "pt" || !doc.body) return () => {}
  varrer(doc.body, lang)
  const obs = new MutationObserver(recs => {
    try {
      for (const r of recs) {
        if (r.type === "characterData") noTexto(r.target as Text, lang)
        else if (r.type === "attributes") noElemento(r.target as Element, lang)
        else r.addedNodes.forEach(n => varrer(n, lang))
      }
    } catch { /* idem */ }
  })
  obs.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS })

  // alert()/confirm() também são traduzidos
  const win = doc.defaultView
  const alertOrig = win?.alert, confirmOrig = win?.confirm
  if (win && alertOrig) win.alert = (m?: unknown) => alertOrig.call(win, typeof m === "string" ? (traduzir(m, lang) ?? m) : m)
  if (win && confirmOrig) win.confirm = (m?: string) => confirmOrig.call(win, typeof m === "string" ? (traduzir(m, lang) ?? m) : m)

  return () => {
    obs.disconnect()
    if (win && alertOrig) win.alert = alertOrig
    if (win && confirmOrig) win.confirm = confirmOrig
  }
}

// ── Datas e números ──────────────────────────────────────────────────────────
// O código usa "pt-PT" em muitos sítios. Com outro idioma, trocamos só esse argumento
// (datas no idioma escolhido; números com dígitos latinos para os valores em € ficarem claros).
let localePatched = false
export function aplicarLocale(lang: Lang) {
  if (lang === "pt" || localePatched || typeof window === "undefined") return
  localePatched = true
  const dateLoc = lang === "bn" ? "bn-BD-u-nu-latn" : "en-GB"
  const numLoc = "en-GB"
  const isPt = (l: unknown) => l === "pt-PT" || l === "pt" || l === "pt-BR"
  const mapa = (alvo: string) => (l: unknown) => (isPt(l) ? alvo : Array.isArray(l) && isPt(l[0]) ? alvo : l)
  const mapDate = mapa(dateLoc), mapNum = mapa(numLoc)

  const dp = Date.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
  for (const m of ["toLocaleDateString", "toLocaleString", "toLocaleTimeString"]) {
    const o = dp[m]
    dp[m] = function (this: Date, l?: unknown, ...r: unknown[]) {
      try { return Reflect.apply(o, this, [mapDate(l), ...r]) } catch { return Reflect.apply(o, this, [l, ...r]) }
    }
  }
  const np = Number.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
  const on = np.toLocaleString
  np.toLocaleString = function (this: number, l?: unknown, ...r: unknown[]) {
    try { return Reflect.apply(on, this, [mapNum(l), ...r]) } catch { return Reflect.apply(on, this, [l, ...r]) }
  }

  const I = Intl as unknown as Record<string, unknown>
  const embrulhar = (nome: string, map: (l: unknown) => unknown) => {
    const orig = I[nome] as new (...a: unknown[]) => unknown
    I[nome] = new Proxy(orig, {
      construct(t, a, nt) {
        try { return Reflect.construct(t, [map(a[0]), ...a.slice(1)], nt) } catch { return Reflect.construct(t, a, nt) }
      },
      apply(t, th, a) {
        try { return Reflect.apply(t, th, [map(a[0]), ...a.slice(1)]) } catch { return Reflect.apply(t, th, a) }
      },
    })
  }
  embrulhar("DateTimeFormat", mapDate)
  embrulhar("NumberFormat", mapNum)
}
