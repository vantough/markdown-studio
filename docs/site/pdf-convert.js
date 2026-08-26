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
