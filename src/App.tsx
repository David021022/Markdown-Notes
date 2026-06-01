import { useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import type { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import { createEmptyNote, formatTime, loadNotes, saveNotes } from './lib/notesStorage'
import type { Note } from './types/note'

const markdownComponents: Components = {
  code(props) {
    const { children, className } = props
    const match = /language-(\w+)/.exec(className || '')
    const code = String(children).replace(/\n$/, '')
    if (!match) {
      return <code className="rounded bg-zinc-900 px-1.5 py-0.5 text-emerald-300">{code}</code>
    }
    return (
      <SyntaxHighlighter
        style={oneDark}
        language={match[1]}
        customStyle={{ border: '1px solid #14532d', borderRadius: '0.75rem' }}
      >
        {code}
      </SyntaxHighlighter>
    )
  },
}

const defaultMarkdown = `# 欢迎使用 Markdown Notes

## 特性
- 左侧管理笔记
- 中间编辑 Markdown
- 右侧实时预览

\`\`\`ts
const hello = "Markdown Notes";
console.log(hello);
\`\`\`
`

const sanitizeFilename = (value: string, ext: string) => {
  const base = value.trim() || 'untitled'
  return `${base.replace(/[\\/:*?"<>|]/g, '-').slice(0, 80)}.${ext}`
}

const downloadTextFile = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

const downloadBlobFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const exportImageFallbackPdf = async (content: string, filename: string) => {
  const wrap = document.createElement('div')
  wrap.style.position = 'fixed'
  wrap.style.left = '-20000px'
  wrap.style.top = '0'
  wrap.style.width = '1024px'
  wrap.style.background = '#111111'
  wrap.style.color = '#d4d4d8'
  wrap.style.padding = '24px'
  wrap.style.boxSizing = 'border-box'
  wrap.style.fontFamily = '"Microsoft YaHei", "PingFang SC", sans-serif'
  wrap.style.whiteSpace = 'pre-wrap'
  wrap.style.wordBreak = 'break-word'
  wrap.style.lineHeight = '1.6'
  wrap.textContent = content
  document.body.appendChild(wrap)

  try {
    const fullCanvas = await html2canvas(wrap, {
      scale: 1.25,
      backgroundColor: '#111111',
      useCORS: true,
    })

    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 10
    const usableWidth = pageWidth - margin * 2
    const usableHeight = pageHeight - margin * 2
    const pxPerMm = fullCanvas.width / usableWidth
    const pagePixelHeight = Math.floor(usableHeight * pxPerMm)

    let y = 0
    let page = 0
    while (y < fullCanvas.height) {
      const sliceHeight = Math.min(pagePixelHeight, fullCanvas.height - y)
      const slice = document.createElement('canvas')
      slice.width = fullCanvas.width
      slice.height = sliceHeight
      const ctx = slice.getContext('2d')
      if (!ctx) break
      ctx.drawImage(fullCanvas, 0, y, fullCanvas.width, sliceHeight, 0, 0, fullCanvas.width, sliceHeight)

      const imageData = slice.toDataURL('image/png')
      const imageHeightMm = sliceHeight / pxPerMm
      if (page > 0) pdf.addPage()
      pdf.addImage(imageData, 'PNG', margin, margin, usableWidth, imageHeightMm)

      y += sliceHeight
      page += 1
    }

    const blob = pdf.output('blob')
    downloadBlobFile(blob, filename)
  } finally {
    document.body.removeChild(wrap)
  }
}

function App() {
  const [notes, setNotes] = useState<Note[]>(() => loadNotes(defaultMarkdown))
  const [activeId, setActiveId] = useState<string>(notes[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor')
  const [isExportingPdf, setIsExportingPdf] = useState(false)
  const previewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    saveNotes(notes)
  }, [notes])

  const activeNote = notes.find((note) => note.id === activeId) ?? notes[0]
  const filteredNotes = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return notes
    return notes.filter((note) => note.title.toLowerCase().includes(keyword))
  }, [notes, query])

  const upsertActive = (patch: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === activeNote.id ? { ...note, ...patch, updatedAt: Date.now() } : note,
      ),
    )
  }

  const createNote = () => {
    const note = createEmptyNote()
    setNotes((prev) => [note, ...prev])
    setActiveId(note.id)
  }

  const deleteActive = () => {
    const index = notes.findIndex((note) => note.id === activeNote.id)
    const nextNotes = notes.filter((note) => note.id !== activeNote.id)
    if (nextNotes.length === 0) {
      const empty = createEmptyNote()
      setNotes([empty])
      setActiveId(empty.id)
      return
    }
    const nextIndex = Math.min(index, nextNotes.length - 1)
    setNotes(nextNotes)
    setActiveId(nextNotes[nextIndex].id)
  }

  const exportMarkdown = () => {
    downloadTextFile(activeNote.content, sanitizeFilename(activeNote.title, 'md'))
  }

  const exportPdf = async () => {
    if (isExportingPdf || !previewRef.current) return
    setIsExportingPdf(true)

    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = pdf.internal.pageSize.getWidth()
    const margin = 10
    const usableWidth = pageWidth - margin * 2
    const filename = sanitizeFilename(activeNote.title, 'pdf')

    const outer = document.createElement('div')
    outer.style.position = 'fixed'
    outer.style.left = '-20000px'
    outer.style.top = '0'
    outer.style.width = '1024px'
    outer.style.height = '1400px'
    outer.style.overflow = 'hidden'
    outer.style.background = '#111111'

    const inner = document.createElement('div')
    inner.className = 'markdown-body'
    inner.style.width = '1024px'
    inner.style.padding = '24px'
    inner.style.boxSizing = 'border-box'
    inner.style.background = '#111111'
    inner.style.color = '#d4d4d8'
    inner.innerHTML = previewRef.current.innerHTML
    outer.appendChild(inner)
    document.body.appendChild(outer)

    try {
      const totalHeight = inner.scrollHeight
      const chunkHeight = 1400
      let offset = 0
      let page = 0

      while (offset < totalHeight) {
        inner.style.transform = `translateY(-${offset}px)`
        const currentChunkHeight = Math.min(chunkHeight, totalHeight - offset)

        const canvas = await html2canvas(outer, {
          scale: 1.25,
          backgroundColor: '#111111',
          useCORS: true,
          width: 1024,
          height: currentChunkHeight,
        })

        const imageData = canvas.toDataURL('image/png')
        const imageHeight = (canvas.height * usableWidth) / canvas.width

        if (page > 0) pdf.addPage()
        pdf.addImage(imageData, 'PNG', margin, margin, usableWidth, imageHeight)

        page += 1
        offset += currentChunkHeight
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      }

      if (page === 0) throw new Error('No PDF pages generated')
      const pdfBlob = pdf.output('blob')
      downloadBlobFile(pdfBlob, filename)
    } catch (error) {
      console.error('Styled PDF export failed. Falling back to image PDF.', error)
      await exportImageFallbackPdf(activeNote.content, filename)
    } finally {
      document.body.removeChild(outer)
      setIsExportingPdf(false)
    }
  }

  return (
    <div className="h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 md:px-6">
        <h1 className="text-2xl font-black tracking-wide text-emerald-400">{activeNote.title || '新笔记'}</h1>
        <div className="flex gap-2">
          <button className="btn" onClick={exportMarkdown}>导出 MD</button>
          <button className="btn" onClick={exportPdf} disabled={isExportingPdf}>
            {isExportingPdf ? '导出中...' : '导出 PDF'}
          </button>
          <button className="btn-danger" onClick={deleteActive}>删除</button>
        </div>
      </header>

      <div className="border-b border-zinc-800 px-4 py-2 md:hidden">
        <div className="flex gap-2">
          <button className={`tab ${mobileView === 'editor' ? 'tab-active' : ''}`} onClick={() => setMobileView('editor')}>编辑</button>
          <button className={`tab ${mobileView === 'preview' ? 'tab-active' : ''}`} onClick={() => setMobileView('preview')}>预览</button>
        </div>
      </div>

      <main className="grid h-[calc(100vh-73px)] min-h-0 grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)]">
        <aside className="flex min-h-0 border-r border-zinc-800 md:flex-col">
          <div className="flex h-full w-full min-h-0 flex-col p-4">
            <p className="text-lg font-bold text-emerald-400">MARKDOWN NOTES</p>
            <p className="mt-1 text-sm text-zinc-400">你的笔记本</p>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索笔记..."
              className="mt-4 w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none ring-emerald-500 focus:ring-2"
            />
            <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
              {filteredNotes.map((note) => (
                <button
                  key={note.id}
                  className={`w-full rounded border p-3 text-left transition ${note.id === activeNote.id ? 'border-emerald-500 bg-zinc-900' : 'border-zinc-800 hover:border-zinc-600'}`}
                  onClick={() => setActiveId(note.id)}
                >
                  <p className="truncate font-semibold">{note.title || '无标题笔记'}</p>
                  <p className="mt-1 text-xs text-zinc-500">{formatTime(note.updatedAt)}</p>
                </button>
              ))}
              {filteredNotes.length === 0 && <p className="text-sm text-zinc-500">没有匹配的笔记</p>}
            </div>
            <button className="mt-4 w-full rounded bg-emerald-500 px-4 py-2 font-semibold text-zinc-950 hover:bg-emerald-400" onClick={createNote}>
              + 新建笔记
            </button>
          </div>
        </aside>

        <section className={`${mobileView === 'preview' ? 'hidden md:block' : 'block'} min-h-0 min-w-0 border-r border-zinc-800`}>
          <div className="flex h-full min-h-0 flex-col p-4">
            <input
              value={activeNote.title}
              onChange={(e) => upsertActive({ title: e.target.value })}
              placeholder="笔记标题"
              className="mb-3 w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-lg font-bold outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <textarea
              value={activeNote.content}
              onChange={(e) => upsertActive({ content: e.target.value })}
              className="h-full min-h-0 w-full resize-none rounded border border-zinc-700 bg-zinc-950 p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </section>

        <section className={`${mobileView === 'editor' ? 'hidden md:block' : 'block'} min-h-0 min-w-0`}>
          <div ref={previewRef} className="markdown-body h-full overflow-y-auto overflow-x-hidden p-4 md:p-6">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {activeNote.content}
            </ReactMarkdown>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
