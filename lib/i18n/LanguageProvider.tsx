// lib/i18n/LanguageProvider.tsx
// Guarda o idioma escolhido (no telemóvel e na conta) e liga o tradutor.
// Com "pt" (padrão) não faz nada. Mudar de idioma recarrega a página para ficar tudo consistente.
"use client"
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { doc, getDoc, updateDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/AuthProvider"
import { aplicarLocale, iniciarTradutor, type Lang } from "./translator"

const KEY = "jb-lang"
const SEGURO = "jb-i18n-seguro" // "1" = modo seguro: ignora o idioma e usa português neste dispositivo
const valido = (v: unknown): v is Lang => v === "pt" || v === "en" || v === "bn"
const modoSeguro = () => { try { return localStorage.getItem(SEGURO) === "1" } catch { return false } }
function lerLocal(): Lang {
  try { if (modoSeguro()) return "pt"; const v = localStorage.getItem(KEY); return valido(v) ? v : "pt" } catch { return "pt" }
}

// Datas e números no idioma certo desde o início (antes de qualquer ecrã desenhar)
if (typeof window !== "undefined") { try { aplicarLocale(lerLocal()) } catch {} }

interface Ctx { lang: Lang; setLang: (l: Lang) => void }
const LangCtx = createContext<Ctx>({ lang: "pt", setLang: () => {} })
export const useIdioma = () => useContext(LangCtx)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [lang, setLangState] = useState<Lang>("pt")

  // ao abrir: idioma guardado neste dispositivo + tradutor
  useEffect(() => {
    const l = lerLocal()
    setLangState(l)
    document.documentElement.lang = l === "pt" ? "pt-PT" : l
    return iniciarTradutor(l)
  }, [])

  // depois de entrar: se a conta tem outro idioma guardado (ex.: noutro telemóvel), usa-o
  useEffect(() => {
    if (!user || modoSeguro()) return
    let ativo = true
    getDoc(doc(db, "users", user.uid)).then(snap => {
      if (!ativo || !snap.exists()) return
      const guardado = snap.data().idioma
      const local = lerLocal()
      if (valido(guardado) && guardado !== local) {
        try { localStorage.setItem(KEY, guardado) } catch {}
        window.location.reload()
      } else if (local !== "pt" && guardado !== local) {
        // escolheu antes de entrar (ex.: no ecrã de login): guarda na conta
        updateDoc(doc(db, "users", user.uid), { idioma: local }).catch(() => {})
      }
    }).catch(() => {})
    return () => { ativo = false }
  }, [user])

  const setLang = useCallback((l: Lang) => {
    try { localStorage.setItem(KEY, l); localStorage.removeItem(SEGURO) } catch {}
    const fim = () => window.location.reload()
    if (user) updateDoc(doc(db, "users", user.uid), { idioma: l }).catch(() => {}).finally(fim)
    else fim()
  }, [user])

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}
