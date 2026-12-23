import { useSyncExternalStore } from 'react'

interface Toast {
  text: string
  undo?: () => void
}

let current: Toast | null = null
let timer: number | undefined
const listeners = new Set<() => void>()

function set(t: Toast | null) {
  current = t
  listeners.forEach((l) => l())
}

export function showToast(text: string, undo?: () => void) {
  window.clearTimeout(timer)
  set({ text, undo })
  timer = window.setTimeout(() => set(null), 7000)
}

export function hideToast() {
  window.clearTimeout(timer)
  set(null)
}

export const useToast = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
