import type { Note } from '../types/note'

const STORAGE_KEY = 'markdown-notes:v1'

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export const createEmptyNote = (): Note => ({
  id: makeId(),
  title: '未命名笔记',
  content: '',
  updatedAt: Date.now(),
})

export const loadNotes = (defaultContent: string): Note[] => {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return [
      {
        id: makeId(),
        title: 'Vibe Coding 学习笔记',
        content: defaultContent,
        updatedAt: Date.now(),
      },
    ]
  }
  try {
    const parsed = JSON.parse(raw) as Note[]
    if (!Array.isArray(parsed) || parsed.length === 0) return [createEmptyNote()]
    return parsed
  } catch {
    return [createEmptyNote()]
  }
}

export const saveNotes = (notes: Note[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
}

export const formatTime = (value: number) =>
  new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(value)
