import { metrics, modules, projectFields, validateProject } from "./model.js";
import { downloadReport } from "./report.js";

const storageKey = "ti3062-proyecto-03";
const view = document.querySelector("#view");
const status = document.querySelector("#status");
const editor = document.querySelector("#editor");
const editorForm = document.querySelector("#editor-form");
const editorFields = document.querySelector("#fields");
const editorError = document.querySelector("#editor-error");
const filePicker = document.querySelector("#file");
const navigation = document.querySelector("#navigation");
const screens = [{ key: "resumen", title: "Resumen" }, ...modules];
let data;
let saveEditor;

function el(tag, className = "", content = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function button(label, action, className = "") {
  const node = el("button", className, label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function notify(message, error = false) {
  status.textContent = message;
  status.toggleAttribute("data-error", error);
}

function persist(next) {
  validateProject(next);
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    throw new Error("No se pudo guardar en este navegador. Reduce el tamaño de las capturas o libera espacio.");
  }
  data = next;
  render();
}

function recordTitle(record) {
  const name = record.title || record.provider || record.component || record.dimension;
  return [record.id, name].filter(Boolean).join(" · ") || "Registro";
}

function editorInput(spec, value) {
  if (spec.type === "select") {
    const input = el("select");
    for (const option of spec.options) input.add(new Option(option, option));
    input.value = value || spec.options[0];
    return input;
  }
  if (spec.type === "textarea") {
    const input = el("textarea");
    input.value = value;
    return input;
  }
  const input = el("input");
  if (spec.type === "image") {
    input.type = "file";
    input.accept = "image/png,image/jpeg";
    return input;
  }
  input.type = spec.type;
  input.value = value;
  return input;
}

async function readImage(file) {
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 1_000_000) {
    throw new Error("La captura debe ser PNG o JPEG y pesar hasta 1 MB.");
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No se pudo leer la captura."));
    reader.readAsDataURL(file);
  });
}

function openEditor(heading, specs, current, onSave) {
  document.querySelector("#editor-title").textContent = heading;
  editorFields.replaceChildren();
  editorError.textContent = "";
  const inputs = specs.map(spec => {
    const value = current[spec.key] || "";
    const label = el("label", "", value && spec.type === "image" ? "Reemplazar captura" : spec.label);
    const input = editorInput(spec, value);
    label.append(input);
    editorFields.append(label);
    return [spec, input];
  });
  saveEditor = async () => {
    const record = { ...current };
    for (const [spec, input] of inputs) {
      if (spec.type === "image") {
        record[spec.key] = input.files[0] ? await readImage(input.files[0]) : current[spec.key] || "";
      } else {
        record[spec.key] = input.value.trim();
      }
    }
    if (!recordTitle(record) || recordTitle(record) === "Registro") {
      throw new Error("Ingresa un título o identificador para el registro.");
    }
    if (record.start && record.end && record.end < record.start) {
      throw new Error("La fecha de término debe ser igual o posterior al inicio.");
    }
    onSave(record);
  };
  editor.showModal();
}

editorForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = editorForm.querySelector("[type=submit]");
  submit.disabled = true;
  try {
    await saveEditor();
    editor.close();
    notify("Cambios guardados.");
  } catch (error) {
    editorError.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});
document.querySelector("#cancel").addEventListener("click", () => editor.close());

function drawSummary() {
  const values = metrics(data);
  view.append(el("h1", "", data.project.title), el("p", "lede", "Seguimiento del proyecto"));
  const cards = el("div", "metrics");
  for (const [label, value, detail] of [
    ["Avance", `${values.progress}%`, `${values.complete} de ${data.tasks.length} tareas completadas`],
    ["Tareas en curso", values.active, `${values.pending} pendientes · ${values.deferred} diferidas`],
    ["Controles implementados", values.controls, `De ${data.controls.length} controles registrados`],
    ["Pruebas aprobadas", values.passed, `${values.failed} fallidas`],
    ["Riesgos residuales", values.risks, "Registrados en la evaluación final"],
  ]) {
    const card = el("div", "metric", label);
    card.append(el("strong", "", String(value)), el("small", "", detail));
    cards.append(card);
  }
  view.append(cards);
  const profile = el("section", "group");
  const heading = el("div", "group-heading");
  heading.append(el("h2", "", "Datos de la entrega"), button("Editar", () =>
    openEditor("Datos de la entrega", projectFields, data.project, project => persist({ ...data, project }))));
  profile.append(heading, recordDetails(data.project, projectFields.slice(1)));
  view.append(profile);
}

function recordDetails(record, specs) {
  const details = el("dl");
  for (const { key, label, type } of specs) {
    if (!record[key]) continue;
    const group = el("div");
    group.append(el("dt", "", label));
    const value = el("dd");
    if (type === "image") {
      const img = el("img", "attachment");
      img.src = record[key];
      img.alt = record.description || record.title;
      img.loading = "lazy";
      value.append(img);
    } else {
      value.textContent = record[key];
    }
    group.append(value);
    details.append(group);
  }
  return details;
}

function editRecord(section, position) {
  const records = data[section.key];
  const current = position === undefined ? {} : records[position];
  openEditor(current.title || "Editar registro", section.fields, current, record => {
    const updated = records.slice();
    if (record.id && records.some((item, index) => item.id === record.id && index !== position)) {
      throw new Error(`Ya existe un registro con ID ${record.id}.`);
    }
    if (position === undefined) updated.push(record);
    else updated[position] = record;
    persist({ ...data, [section.key]: updated });
  });
}

function recordActions(section, record, index) {
  const actions = el("div", "actions");
  actions.append(button("Editar", () => editRecord(section, index)));
  actions.append(button("Eliminar", () => {
    if (!confirm(`¿Eliminar «${recordTitle(record)}»?`)) return;
    try {
      persist({ ...data, [section.key]: data[section.key].filter((_, position) => position !== index) });
      notify("Registro eliminado.");
    } catch (error) {
      notify(error.message, true);
    }
  }, "danger"));
  return actions;
}

function drawTable(section, records) {
  const wrapper = el("div", "table-wrap");
  const table = el("table");
  const header = table.createTHead().insertRow();
  for (const { label } of section.fields) header.append(el("th", "", label));
  header.append(el("th", "", "Acciones"));
  const body = table.createTBody();
  records.forEach((record, index) => {
    const row = body.insertRow();
    for (const { key } of section.fields) row.insertCell().textContent = record[key] || "—";
    row.insertCell().append(recordActions(section, record, index));
  });
  wrapper.append(table);
  return wrapper;
}

function drawCards(section, records) {
  const cards = el("div", "cards");
  records.forEach((record, index) => {
    const card = el("article", "record");
    const details = section.fields.filter(({ key }) => !["id", "title"].includes(key));
    card.append(el("h3", "", recordTitle(record)), recordDetails(record, details));
    card.append(recordActions(section, record, index));
    cards.append(card);
  });
  return cards;
}

function render() {
  const selected = screens.find(screen => `#${screen.key}` === location.hash) || screens[0];
  navigation.replaceChildren();
  for (const screen of screens) {
    const link = el("a", "", screen.title);
    link.href = `#${screen.key}`;
    if (screen.key === selected.key) link.setAttribute("aria-current", "page");
    navigation.append(link);
  }
  document.title = `${selected.title} · Proyecto 03`;
  view.replaceChildren();
  if (selected.key === "resumen") {
    drawSummary();
    return;
  }
  view.append(el("h1", "", selected.title));
  for (const section of selected.sections) {
    const group = el("section", "group");
    const heading = el("div", "group-heading");
    heading.append(el("h2", "", section.title), button("Agregar", () => editRecord(section)));
    group.append(heading);
    const records = data[section.key];
    if (!records.length) group.append(el("p", "empty", "Sin registros."));
    else group.append(section.table ? drawTable(section, records) : drawCards(section, records));
    view.append(group);
  }
}

async function defaultProject() {
  const response = await fetch("./data/proyecto-03.json");
  if (!response.ok) throw new Error("No se pudo cargar el proyecto inicial.");
  return validateProject(await response.json());
}

async function init() {
  let saved;
  try {
    const serialized = localStorage.getItem(storageKey);
    if (serialized) saved = validateProject(JSON.parse(serialized));
  } catch {
    notify("El almacenamiento local no está disponible o sus datos son inválidos. Se cargó el proyecto inicial.", true);
  }
  data = saved || await defaultProject();
  render();
  window.addEventListener("hashchange", () => {
    render();
    view.focus();
  });

  document.querySelector("#export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "proyecto-03.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    notify("JSON exportado.");
  });
  document.querySelector("#import").addEventListener("click", () => filePicker.click());
  filePicker.addEventListener("change", async () => {
    const file = filePicker.files[0];
    if (!file) return;
    try {
      const next = validateProject(JSON.parse(await file.text()));
      if (confirm("¿Reemplazar el proyecto guardado en este navegador con el contenido del archivo?")) {
        persist(next);
        notify("Proyecto restaurado desde JSON.");
      }
    } catch (error) {
      notify(`No se pudo importar. ${error.message}`, true);
    } finally {
      filePicker.value = "";
    }
  });
  document.querySelector("#pdf").addEventListener("click", () => {
    try {
      downloadReport(data);
      notify("PDF generado a partir de los datos actuales.");
    } catch (error) {
      notify(`No se pudo generar el PDF. ${error.message}`, true);
    }
  });
}

init().catch(error => {
  view.replaceChildren(el("h1", "", "Error al cargar el proyecto"), el("p", "", error.message));
});
