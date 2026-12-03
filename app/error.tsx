"use client"
// Ecrã de erro: mostra a mensagem real (para se poder enviar uma captura) e dá saídas simples.
import { useEffect } from "react"

export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("[app/error]", error) }, [error])

  const usarPortugues = () => {
    try { localStorage.setItem("jb-i18n-seguro", "1") } catch {}
    window.location.reload()
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4 text-center">
        <h1 className="text-xl font-black">Algo correu mal</h1>
        <p className="text-sm text-muted-foreground">Não perdeste nada do que já estava guardado. Tenta de novo.</p>
        <pre className="text-left text-[11px] leading-snug rounded-xl bg-muted/60 p-3 whitespace-pre-wrap break-words max-h-40 overflow-auto" translate="no">
          {error?.message || "Erro desconhecido"}{error?.digest ? `\n(${error.digest})` : ""}
        </pre>
        <div className="space-y-2">
          <button onClick={reset} className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold active:scale-[0.98]">Tentar novamente</button>
          <button onClick={() => window.location.reload()} className="w-full h-11 rounded-xl border border-border text-sm font-semibold active:scale-[0.98]">Recarregar a app</button>
          <button onClick={usarPortugues} className="w-full h-10 rounded-xl text-xs font-semibold text-muted-foreground active:scale-[0.98]" translate="no">
            Usar português neste telemóvel · পর্তুগিজ ব্যবহার করুন
          </button>
        </div>
      </div>
    </div>
  )
}
