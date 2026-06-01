# Markdown Notes v1 实现说明

## 已完成功能
- 笔记列表展示与切换。
- 新建笔记、删除当前笔记。
- 标题搜索（大小写不敏感，按标题匹配）。
- Markdown 标题与正文编辑。
- 实时预览（`react-markdown` + `remark-gfm`）。
- 代码块语法高亮（`react-syntax-highlighter`）。
- LocalStorage 持久化（键：`markdown-notes:v1`）。
- 导出 MD。
- 导出 PDF（基于预览区截图并分页）。
- 响应式布局：桌面三栏、移动端 Tab（编辑/预览）。

## 关键文件
- `src/App.tsx`: 页面结构、核心状态、笔记管理、导出逻辑、移动端切换。
- `src/lib/notesStorage.ts`: Note 存储读写、默认数据、时间格式化。
- `src/types/note.ts`: 笔记类型定义。
- `src/types/react-syntax-highlighter.d.ts`: 语法高亮库类型声明补充。
- `src/index.css`: 全局样式、深色霓虹风格、按钮与预览区样式。
- `vite.config.ts`: 注册 `@tailwindcss/vite` 插件。

## 数据结构
```ts
type Note = {
  id: string
  title: string
  content: string
  updatedAt: number
}
```

## 本地存储
- Storage Key: `markdown-notes:v1`
- 初始化流程：
  - 若本地无数据，创建默认欢迎笔记。
  - 若本地数据损坏或为空，回退到空笔记。

## 导出说明
- MD 导出：
  - 通过 Blob 下载当前 `content`。
  - 文件名为标题清洗后的结果，空标题时使用 `untitled.md`。
- PDF 导出：
  - 使用 `html2canvas` 抓取预览区域。
  - 使用 `jspdf` 写入 A4 页面。
  - 当内容高度超出一页时自动追加分页。

## 构建验证
- 已执行：`npm run build`
- 结果：通过。
- 说明：有大包体积提示（chunk size warning），不影响功能，可后续再优化按需拆包。
