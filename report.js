import { metrics, modules } from "./model.js";

export function createReport(data) {
  const { jsPDF } = globalThis.jspdf;
  const doc = new jsPDF({ format: "a4", unit: "mm", compress: true });
  const margin = 18;
  const width = doc.internal.pageSize.width - 2 * margin;
  const bottom = doc.internal.pageSize.height - 20;
  let y = 20;

  function space(height) {
    if (y + height <= bottom) return;
    doc.addPage();
    y = 20;
  }

  const lineHeight = size => size * 0.43 + 1;

  function wrap(value, { size = 10, bold = false, indent = 0 } = {}) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    return doc.splitTextToSize(String(value), width - indent);
  }

  function write(value, { size = 10, bold = false, gap = 0, indent = 0 } = {}) {
    const leading = lineHeight(size);
    const lines = wrap(value, { size, bold, indent });
    doc.setTextColor(20, 37, 47);
    for (const line of lines) {
      space(leading);
      doc.text(line, margin + indent, y + size * 0.35);
      y += leading;
    }
    y += gap;
  }

  function pair(label, value) {
    write(`${label}: ${value || "Pendiente de registrar"}`);
  }

  function imageLayout(source) {
    const size = doc.getImageProperties(source);
    const scale = Math.min(width / size.width, 138 / size.height);
    return { imageWidth: size.width * scale, imageHeight: size.height * scale, format: size.fileType };
  }

  function image(source, { imageWidth, imageHeight, format }) {
    space(imageHeight + 3);
    doc.addImage(source, format, margin, y, imageWidth, imageHeight);
    y += imageHeight + 3;
  }

  function comparison(records) {
    const columns = [
      ["Proveedor", "provider", 29], ["Servicio", "services", 43],
      ["Disponibilidad", "availability", 55], ["Costo estimado", "cost", 47],
    ];
    const rows = [columns.map(([title]) => title), ...records.map(record =>
      columns.map(([, key]) => record[key] || "Pendiente"))];
    for (const [index, row] of rows.entries()) {
      doc.setFont("helvetica", index === 0 ? "bold" : "normal");
      doc.setFontSize(8);
      const cells = columns.map(([, , span], column) => doc.splitTextToSize(row[column], span - 5));
      const lineCount = Math.max(...cells.map(cell => cell.length));
      for (let line = 0; line < lineCount; line += 1) {
        space(4);
        let x = margin + 2;
        columns.forEach(([, , span], column) => {
          doc.text(cells[column][line] || "", x, y + 3);
          x += span;
        });
        y += 4;
      }
      doc.setDrawColor(206, 219, 223);
      doc.line(margin, y + 0.75, margin + width, y + 0.75);
      y += 2;
    }
    y += 3;
  }

  doc.setProperties({ title: data.project.title, author: data.project.student, subject: "TI3062 · Proyecto integrador" });
  write("Proyecto integrador · TI3062", { size: 13, bold: true, gap: 2 });
  write(data.project.title, { size: 24, bold: true, gap: 5 });
  pair("Estudiante", data.project.student);
  pair("Número de lista", data.project.number);
  pair("Fecha de generación", new Intl.DateTimeFormat("es-CL", {
    dateStyle: "long", timeZone: "America/Santiago",
  }).format(new Date()));
  pair("Sistema de gestión", data.project.systemUrl);
  pair("Repositorio GitHub", data.project.repoUrl);
  doc.addPage();
  y = 20;
  const summary = metrics(data);

  for (const [index, module] of modules.entries()) {
    space(25);
    write(`${index + 1}. ${module.title}`, { size: 16, bold: true, gap: 2 });
    if (module.key === "planificacion") pair("Avance", `${summary.progress}% (${summary.complete}/${data.tasks.length})`);
    for (const section of module.sections) {
      space(18);
      write(section.title, { size: 12, bold: true, gap: 1 });
      const records = data[section.key];
      if (!records.length) write("Pendiente de registrar.", { gap: 3 });
      if (section.key === "alternatives" && records.length) comparison(records);
      for (const record of records) {
        const heading = [record.id, record.title || record.provider || record.component || record.dimension].filter(Boolean).join(" · ");
        const fields = section.fields.filter(({ key }) =>
          !["title", "id"].includes(key) && record[key]);
        const attachment = fields.find(({ type }) => type === "image");
        const layout = attachment ? imageLayout(record[attachment.key]) : null;
        let recordHeight = 16;
        if (layout) {
          const headingHeight = heading ? wrap(heading, { bold: true }).length * lineHeight(10) + 0.5 : 0;
          const captionHeight = fields
            .filter(({ type }) => type !== "image")
            .reduce((height, { key, label }) =>
              height + wrap(`${label}: ${record[key]}`, { indent: 2 }).length * lineHeight(10), 0);
          recordHeight = headingHeight + captionHeight + layout.imageHeight + 3;
        }
        space(recordHeight <= bottom - 20 ? recordHeight : 16);
        if (heading) write(heading, { bold: true, gap: 0.5 });
        for (const { key, label, type } of fields) {
          if (type === "image") image(record[key], layout);
          else write(`${label}: ${record[key]}`, { indent: 2 });
        }
        y += 2.5;
      }
    }
    y += 4;
  }

  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(69, 95, 107);
    doc.text(`TI3062 · ${data.project.number}`, margin, 285);
    doc.text(`${page} / ${total}`, margin + width, 285, { align: "right" });
  }
  return doc;
}

export function downloadReport(data) {
  createReport(data).save(`proyecto-${data.project.number}.pdf`);
}
