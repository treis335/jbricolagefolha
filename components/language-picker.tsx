// components/language-picker.tsx
// Escolha do idioma: Português · English · বাংলা
"use client"
import { Check } from "lucide-react"
import { useIdioma } from "@/lib/i18n/LanguageProvider"
import type { Lang } from "@/lib/i18n/translator"

const OPCOES: { id: Lang; nome: string; sub: string }[] = [
  { id: "pt", nome: "Português", sub: "Portuguese" },
  { id: "en", nome: "English", sub: "English" },
  { id: "bn", nome: "বাংলা", sub: "Bengali" },
]

export function LanguagePicker({ compacto }: { compacto?: boolean }) {
  const { lang, setLang } = useIdioma()
  if (compacto) {
    return (
      <div className="inline-flex gap-1 p-1 rounded-full bg-muted/60 border border-border/40" translate="no">
        {OPCOES.map(o => (
          <button key={o.id} type="button" onClick={() => o.id !== lang && setLang(o.id)}
            className={`px-3 h-8 rounded-full text-xs font-bold transition-all ${lang === o.id ? "bg-background shadow-sm text-primary" : "text-muted-foreground"}`}>
            {o.nome}
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="space-y-2" translate="no">
      {OPCOES.map(o => (
        <button key={o.id} type="button" onClick={() => o.id !== lang && setLang(o.id)}
          className={`w-full flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] ${lang === o.id ? "border-primary bg-primary/5" : "border-border/50 bg-card"}`}>
          <div className="flex-1">
            <p className="text-base font-black leading-tight">{o.nome}</p>
            <p className="text-[11px] text-muted-foreground">{o.sub}</p>
          </div>
          {lang === o.id && <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center"><Check className="h-3.5 w-3.5" /></span>}
        </button>
      ))}
    </div>
  )
}
