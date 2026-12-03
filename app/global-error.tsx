"use client"
// Último recurso: erro no próprio layout. Mostra a mensagem e deixa recarregar.
export default function ErroGlobal({ error }: { error: Error & { digest?: string } }) {
  const usarPortugues = () => {
    try { localStorage.setItem("jb-i18n-seguro", "1") } catch {}
    window.location.reload()
  }
  return (
    <html lang="pt-PT">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, maxWidth: 420, margin: "0 auto" }}>
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>Algo correu mal</h1>
        <p style={{ fontSize: 14, color: "#666" }}>Os dados guardados não foram perdidos.</p>
        <pre style={{ fontSize: 11, background: "#f2f2f2", padding: 12, borderRadius: 12, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {error?.message || "Erro desconhecido"}{error?.digest ? `\n(${error.digest})` : ""}
        </pre>
        <button onClick={() => window.location.reload()} style={{ width: "100%", height: 44, borderRadius: 12, border: 0, background: "#111", color: "#fff", fontWeight: 700, marginBottom: 8 }}>Recarregar a app</button>
        <button onClick={usarPortugues} style={{ width: "100%", height: 40, borderRadius: 12, border: "1px solid #ccc", background: "#fff", fontSize: 12 }}>Usar português neste telemóvel · পর্তুগিজ ব্যবহার করুন</button>
      </body>
    </html>
  )
}
