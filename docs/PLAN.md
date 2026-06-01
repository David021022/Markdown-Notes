# Markdown Notes v1 设计计划

## Summary
基于 `React + TypeScript + Vite + Tailwind CSS` 从零搭建一个单页 Markdown 笔记应用，包含笔记列表、创建/删除、标题与内容编辑、标题搜索、实时预览、代码高亮、LocalStorage 持久化，并支持导出当前笔记为 `MD` 和 `PDF`。

桌面端采用三栏布局（左侧列表 + 中间编辑 + 右侧预览），移动端采用顶部 Tab 切换“编辑/预览”。

## Key Changes
1. 工程与依赖
- 初始化 Vite React TS 项目，接入 Tailwind CSS。
- 集成 `react-markdown`、`react-syntax-highlighter`、`remark-gfm`。
- 导出能力使用浏览器 Blob（MD）和 `html2canvas + jspdf`（PDF）。

2. 数据模型与存储
- `Note`:
  - `id: string`
  - `title: string`
  - `content: string`
  - `updatedAt: number`
- LocalStorage 键：`markdown-notes:v1`
- 启动读取本地数据；无数据时生成默认欢迎笔记。
- 笔记增删改后自动保存。
- 删除当前笔记后自动选中相邻项；删空则自动新建空笔记。

3. 核心 UI/交互
- 左侧：应用标题、搜索框、笔记列表、新建按钮。
- 中间：标题输入框、Markdown 文本编辑器。
- 右侧：Markdown 实时预览 + 代码语法高亮。
- 顶部：导出 MD、导出 PDF、删除笔记。
- 移动端：Tab 切换编辑/预览。

4. 导出行为
- MD：下载当前笔记内容，文件名优先使用标题。
- PDF：抓取预览面板导出，支持长内容分页。

## Public Interfaces / Types
- `Note` 类型。
- `NotesStorage`：
  - `loadNotes(defaultContent): Note[]`
  - `saveNotes(notes): void`
  - `createEmptyNote(): Note`
- 导出方法：
  - `exportMarkdown()`
  - `exportPdf()`

## Test Plan
1. 数据状态：首次初始化、新建、编辑后刷新、删除后选中逻辑。
2. 搜索与列表：按标题搜索、空结果展示、切换笔记正确。
3. Markdown 渲染：GFM 内容和代码高亮可用。
4. 导出：MD 内容正确，PDF 可打开，长文可分页。
5. 响应式：桌面三栏、移动端 Tab 正常。

## Assumptions
- v1 不做云同步、登录、标签、历史版本。
- 搜索仅按标题。
- PDF 基于前端渲染，允许少量字体差异。
- 风格贴近深色霓虹参考图，不做像素级复刻。
