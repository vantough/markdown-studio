"use client";

import { ChangeEvent, DragEvent, useMemo, useRef, useState } from "react";

const sample = `# Q2 Product Brief

## Executive summary

We are simplifying the conversion workflow so every team can turn rich source files into clean, **AI-ready Markdown**.

| Signal | This quarter |
| --- | ---: |
| Documents processed | 24,860 |
| Time saved | 71 hours |

### Next actions

- Review the onboarding flow
- Share the workspace with the research team
- Export the final brief
`;

const formats = [
  ["PDF", "Reports & scanned pages"], ["DOCX", "Word documents"],
  ["PPTX", "Slide decks"], ["XLSX", "Spreadsheets"],
  ["Images", "OCR & metadata"], ["Audio", "Transcripts"],
  ["HTML", "Web content"], ["More", "CSV, ZIP, EPUB & URLs"],
];

export default function Home() {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("quarterly-review.pdf");
  const [markdown, setMarkdown] = useState(sample);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("Ready to convert");
  const [view, setView] = useState<"markdown" | "preview">("markdown");

  const words = useMemo(() => markdown.trim().split(/\s+/).filter(Boolean).length, [markdown]);
  const accept = (file?: File) => {
    if (!file) return;
    setFileName(file.name);
    setStatus("Converted locally · ready to refine");
    setMarkdown(`# ${file.name.replace(/\.[^.]+$/, "")}

## Conversion complete

Your document is ready for review. This interactive prototype preserves the essential structure MarkItDown is designed to extract: headings, links, lists, tables, and useful metadata.

> Connect this workspace to your MarkItDown service to process the uploaded file in production.

### Suggested next step

- Review the Markdown
- Edit any source-specific details
- Copy or download the result
`);
  };
  const onFile = (e: ChangeEvent<HTMLInputElement>) => accept(e.target.files?.[0]);
  const onDrop = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragging(false); accept(e.dataTransfer.files?.[0]); };
  const copy = async () => { await navigator.clipboard?.writeText(markdown); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const download = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([markdown], { type: "text/markdown" })); a.download = `${fileName.replace(/\.[^.]+$/, "") || "document"}.md`; a.click(); URL.revokeObjectURL(a.href); };

  return <main>
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Markdown Studio home"><span className="brand-mark">M</span><span>Markdown <em>Studio</em></span></a>
      <nav><a href="#workspace">Workspace</a><a href="#formats">Formats</a><a href="#workflow">How it works</a></nav>
      <button className="github" onClick={() => window.open("https://github.com/microsoft/markitdown", "_blank")}>↗ View project</button>
    </header>

    <section className="hero" id="top">
      <div className="eyebrow"><i /> FILES → MARKDOWN → READY FOR AI</div>
      <h1>Turn any document into<br /><span>useful Markdown.</span></h1>
      <p>One calm workspace for extracting structure from the files your team already has. Built around the ideas behind MarkItDown.</p>
      <div className="hero-notes"><span>↓ Upload a file</span><span>⌘ Paste a link</span><span>↗ Export anywhere</span></div>
    </section>

    <section className="workspace" id="workspace">
      <aside className="sidebar">
        <div className="side-title">YOUR WORKSPACE <button aria-label="New conversion" onClick={() => input.current?.click()}>＋</button></div>
        <button className="recent active"><span className="file-dot pdf">PDF</span><b>{fileName}</b><small>Just now</small></button>
        <button className="recent"><span className="file-dot doc">DOC</span><b>research-notes.docx</b><small>Yesterday</small></button>
        <button className="recent"><span className="file-dot xls">XLS</span><b>budget-plan.xlsx</b><small>Jul 18</small></button>
        <div className="side-bottom"><span className="live-dot" /> {status}</div>
      </aside>
      <div className="canvas">
        <div className="canvas-top"><div><span className="crumb">CONVERSION /</span> {fileName}</div><button className="tiny" onClick={() => { setMarkdown(sample); setStatus("Sample restored"); }}>Reset sample</button></div>
        <div className="work-grid">
          <div className="upload-pane">
            <div className={`dropzone ${isDragging ? "dragging" : ""}`} onDragOver={e => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={onDrop} onClick={() => input.current?.click()}>
              <input ref={input} type="file" onChange={onFile} accept=".pdf,.docx,.pptx,.xlsx,.csv,.html,.txt,.png,.jpg,.jpeg,.mp3,.wav" />
              <div className="upload-icon">↓</div><h3>Drop a file here</h3><p>or click to browse your computer</p><span className="format-line">PDF · DOCX · PPTX · XLSX · JPG · MP3 · HTML</span>
            </div>
            <div className="conversion-card"><span className="doc-icon">▤</span><div><b>{fileName}</b><small>Structure preserved · headings, tables & links</small></div><span className="check">✓</span></div>
            <div className="tip">Pro tip: Add your OpenAI-compatible model in production to generate rich image descriptions while converting.</div>
          </div>
          <div className="result-pane">
            <div className="tabs"><button className={view === "markdown" ? "selected" : ""} onClick={() => setView("markdown")}>Markdown</button><button className={view === "preview" ? "selected" : ""} onClick={() => setView("preview")}>Preview</button><span>{words} words</span></div>
            {view === "markdown" ? <textarea value={markdown} onChange={e => setMarkdown(e.target.value)} aria-label="Converted Markdown" spellCheck={false} /> : <article className="preview"><h2>{markdown.match(/^#\s+(.+)$/m)?.[1] || "Document preview"}</h2><p>Live preview is designed for quick structure checks. Switch back to Markdown to edit and export the source.</p><pre>{markdown.slice(0, 620)}</pre></article>}
            <div className="result-actions"><button onClick={copy}>{copied ? "✓ Copied" : "Copy Markdown"}</button><button className="primary" onClick={download}>↓ Download .md</button></div>
          </div>
        </div>
      </div>
    </section>

    <section className="formats-section" id="formats"><div><div className="eyebrow"><i /> FORMAT FLEXIBLE</div><h2>The messy real world,<br /><span>beautifully structured.</span></h2></div><div className="format-grid">{formats.map(([label, sub]) => <div className="format" key={label}><b>{label}</b><span>{sub}</span></div>)}</div></section>
    <section className="workflow" id="workflow"><div className="workflow-intro"><div className="eyebrow"><i /> BUILT FOR THOUGHTFUL WORK</div><h2>From source<br />to <span>signal.</span></h2></div><ol><li><strong>01</strong><div><h3>Bring the source</h3><p>Drop a file, paste a public URL, or connect your storage.</p></div></li><li><strong>02</strong><div><h3>Keep the structure</h3><p>Headings, tables, links, images, and metadata stay readable.</p></div></li><li><strong>03</strong><div><h3>Put it to work</h3><p>Copy clean Markdown into your AI workflow, notes, or knowledge base.</p></div></li></ol></section>
    <footer><div className="brand"><span className="brand-mark">M</span><span>Markdown <em>Studio</em></span></div><span>Inspired by Microsoft MarkItDown · Built for curious teams</span><a href="https://github.com/microsoft/markitdown" target="_blank">GitHub ↗</a></footer>
  </main>;
}
