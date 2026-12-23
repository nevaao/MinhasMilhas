import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

const CLOSE_MS = 220
const ClosingContext = createContext(false)
/** Verdadeiro enquanto a janela está no tempo de fechamento. */
export const useClosing = () => useContext(ClosingContext)

/**
 * Mantém a janela montada por um instante depois de fechar, para a animação de saída.
 * A remoção é feita por tempo, e não por "fim de animação": assim a janela nunca fica presa
 * por cima do app, mesmo que o conteúdo dela mude enquanto fecha.
 */
export default function Overlay({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const last = useRef(children)
  const wasOpen = useRef(false)
  const opening = useRef(0)
  if (open) {
    last.current = children
    if (!wasOpen.current) opening.current += 1 // cada abertura começa com o formulário limpo
  }
  wasOpen.current = open

  useEffect(() => {
    if (open) { setMounted(true); return }
    const t = setTimeout(() => setMounted(false), CLOSE_MS)
    return () => clearTimeout(t)
  }, [open])

  if (!open && !mounted) return null
  return (
    <ClosingContext.Provider key={opening.current} value={!open}>
      {open ? children : last.current}
    </ClosingContext.Provider>
  )
}
