import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
const file = document.querySelector("#file"), drop = document.querySelector("#drop"), output = document.querySelector("#output"), status = document.querySelector("#status"), title = document.querySelector("#title"), count = document.querySelector("#count");
const escapeMarkdown = (text) => text.replace(/([\\`*_{}\[\]<>()#+!|])/g, "\\$1");

async function convert(pdfFile) {
  title.textContent = pdfFile.name.toUpperCase();
  document.querySelector("#fileName").textContent = pdfFile.name;
  document.querySelector("#fileMeta").textContent = `${(pdfFile.size / 1024 / 1024).toFixed(2)} MB · local only`;
  status.textContent = "Reading PDF…";
  const pdf = await pdfjsLib.getDocument({ data: await pdfFile.arrayBuffer() }).promise, pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    status.textContent = `Converting page ${pageNumber} of ${pdf.numPages}…`;
    const items = (await (await pdf.getPage(pageNumber)).getTextContent()).items.filter((item) => item.str?.trim()).map((item) => ({ text: item.str.trim(), x: item.transform[4], y: item.transform[5] })).sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x);
    let lastY, text = "";
    for (const item of items) { if (lastY !== undefined && Math.abs(item.y - lastY) > 4) text += "\n"; text += `${escapeMarkdown(item.text)} `; lastY = item.y; }
    if (text.trim()) pages.push(`## Page ${pageNumber}\n\n${text.replace(/\s*\n\s*/g, "\n").replace(/[ \t]{2,}/g, " ").trim()}`);
  }
  if (!pages.length) throw new Error("No selectable text was found. This PDF appears to be scanned, so it needs OCR rather than text extraction.");
  output.value = `# ${pdfFile.name.replace(/\.[^.]+$/, "")}\n\n${pages.join("\n\n---\n\n")}`;
  status.textContent = `Converted ${pdf.numPages} page${pdf.numPages === 1 ? "" : "s"}. You can edit, copy, or download the Markdown below.`;
  count.textContent = `${output.value.trim().split(/\s+/).filter(Boolean).length} words`;
}
async function handle(pdfFile) { if (!pdfFile) return; try { await convert(pdfFile); } catch (error) { status.textContent = error.message || "Could not read this PDF."; output.value = ""; count.textContent = "Conversion unavailable"; } }
drop.onclick = () => file.click();
drop.onkeydown = (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); file.click(); } };
file.onchange = () => handle(file.files[0]);
["dragenter", "dragover"].forEach((event) => drop.addEventListener(event, (e) => { e.preventDefault(); drop.classList.add("drag"); }));
["dragleave", "drop"].forEach((event) => drop.addEventListener(event, (e) => { e.preventDefault(); drop.classList.remove("drag"); }));
drop.addEventListener("drop", (event) => handle(event.dataTransfer.files[0]));
document.querySelector("#copy").onclick = async (event) => { await navigator.clipboard.writeText(output.value); event.target.textContent = "✓ Copied"; setTimeout(() => event.target.textContent = "Copy Markdown", 1600); };
document.querySelector("#download").onclick = () => { const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([output.value], { type: "text/markdown" })); link.download = `${title.textContent.replace(/\.[^.]+$/, "").toLowerCase() || "document"}.md`; link.click(); URL.revokeObjectURL(link.href); };

const actions = document.querySelector(".actions");
actions.innerHTML = `<button id="copyMarkdown"><span aria-hidden="true">⧉</span> Copy Markdown</button><button id="copyText"><span aria-hidden="true">T</span> Copy plain text</button><select id="exportFormat" aria-label="Download format"><option value="md">Markdown (.md)</option><option value="txt">Plain text (.txt)</option><option value="html">HTML (.html)</option><option value="docx">Word document (.docx)</option></select><button class="primary" id="downloadFile"><span aria-hidden="true">↓</span> Download</button>`;
const baseName = () => (title.textContent.replace(/\.[^.]+$/, "").toLowerCase() || "document");
const saveBlob = (blob, extension) => { const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${baseName()}.${extension}`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 500); };
const xmlEscape = (value) => value.replace(/[<>&'\"]/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", "\"": "&quot;" }[character]));
const makeDocx = async (value) => {
  const { default: JSZip } = await import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm");
  const paragraphs = value.split(/\n+/).map((line) => `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(line || " ")}</w:t></w:r></w:p>`).join("");
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr/></w:body></w:document>`);
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
};
document.querySelector("#copyMarkdown").onclick = async (event) => { await navigator.clipboard.writeText(output.value); event.currentTarget.innerHTML = "<span aria-hidden=\"true\">✓</span> Copied"; setTimeout(() => event.currentTarget.innerHTML = "<span aria-hidden=\"true\">⧉</span> Copy Markdown", 1600); };
document.querySelector("#copyText").onclick = async (event) => { await navigator.clipboard.writeText(output.value.replace(/^#{1,6}\s/gm, "").replace(/[*_`]/g, "")); event.currentTarget.textContent = "✓ Copied"; setTimeout(() => event.currentTarget.textContent = "T  Copy plain text", 1600); };
document.querySelector("#downloadFile").onclick = async () => { const format = document.querySelector("#exportFormat").value; if (format === "md") saveBlob(new Blob([output.value], { type: "text/markdown" }), "md"); else if (format === "txt") saveBlob(new Blob([output.value.replace(/^#{1,6}\s/gm, "").replace(/[*_`]/g, "")], { type: "text/plain" }), "txt"); else if (format === "html") saveBlob(new Blob([`<!doctype html><meta charset=\"utf-8\"><article><pre>${xmlEscape(output.value)}</pre></article>`], { type: "text/html" }), "html"); else saveBlob(await makeDocx(output.value), "docx"); };
const exportStyles = document.createElement("style");
exportStyles.textContent = ".actions select{min-height:44px;max-width:178px;border:1px solid var(--line);border-radius:7px;padding:0 10px;background:var(--white);color:var(--teal-dark);font:600 11px \"Plus Jakarta Sans\",Arial,sans-serif}.actions select:focus-visible{outline:3px solid #f59e0b;outline-offset:3px}@media(max-width:600px){.actions{flex-wrap:wrap}.actions select{flex:1;min-width:150px}}";
document.head.append(exportStyles);
