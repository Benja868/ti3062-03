const field = (key, label, type = "text") => ({ key, label, type });
const select = (key, label, options) => ({ key, label, type: "select", options });
const collection = (key, title, fields, table = false) => ({ key, title, fields, table });
const id = field("id", "ID");
const title = field("title", "Título");
const notes = (key, label) => field(key, label, "textarea");
const responsible = field("responsible", "Responsable");
const requirement = field("requirement", "RF o RNF asociado");
const control = field("control", "Control NIST");
const evidence = field("evidence", "Evidencia asociada");

export const projectFields = [
  field("title", "Nombre del proyecto"),
  field("student", "Estudiante"),
  field("systemUrl", "URL del sistema", "url"),
  field("repoUrl", "URL del repositorio", "url"),
];

export const modules = [
  {
    key: "planificacion", title: "Planificación y gestión", sections: [
      collection("tasks", "Cronograma", [
        id, title, field("milestone", "Hito"), field("responsible", "Responsable actual"),
        select("role", "Rol", ["Administración", "Desarrollo", "Auditoría"]),
        field("start", "Inicio", "date"), field("end", "Término", "date"),
        field("dependency", "Dependencia"), select("status", "Estado", ["Pendiente", "En curso", "Completada", "Diferida"]),
      ], true),
    ],
  },
  {
    key: "requerimientos", title: "Problemática y requisitos", sections: [
      collection("problem", "Contexto del caso", [
        title, notes("context", "Contexto e impacto"), notes("actors", "Actores"),
        notes("processes", "Procesos afectados"), notes("needs", "Necesidades críticas"),
        notes("features", "Características clave"), notes("dependencies", "Dependencias"),
        notes("limitations", "Limitaciones"),
      ]),
      collection("requirements", "Requerimientos", [
        id, title, select("type", "Tipo", ["Funcional", "Seguridad", "Disponibilidad", "Rendimiento"]),
        notes("criterion", "Criterio de aceptación"), field("validation", "Prueba asociada"),
      ]),
    ],
  },
  {
    key: "cloud", title: "Alternativas cloud", sections: [
      collection("alternatives", "Comparación de proveedores", [
        field("provider", "Proveedor"), field("services", "Servicios equivalentes"),
        notes("security", "Seguridad"), notes("availability", "Disponibilidad"),
        field("cost", "Costo mensual y supuestos"), field("source", "Fuente del costo", "url"),
        notes("benefits", "Beneficios"), notes("limits", "Limitaciones y riesgos"),
      ], true),
      collection("selection", "Selección", [title, notes("rationale", "Justificación frente a los RF/RNF y Gobierno TI")]),
    ],
  },
  {
    key: "nist", title: "Controles NIST", sections: [
      collection("controls", "Matriz de controles", [
        id, title, notes("risk", "Riesgo mitigado"), field("point", "Punto de aplicación"),
        select("layer", "Capa", ["Identidad", "Red", "Aplicación", "Proveedor"]),
        requirement, select("status", "Estado", ["Pendiente", "Implementado", "Diferido"]),
      ]),
    ],
  },
  {
    key: "implementacion", title: "Implementación y evidencias", sections: [
      collection("topology", "Topología y reglas previstas", [
        field("component", "Componente"), field("value", "Configuración"),
        field("rule", "Acceso o ruteo"),
      ], true),
      collection("log", "Bitácora de implementación", [
        field("date", "Fecha", "date"), title, responsible, field("task", "Tarea asociada"),
        notes("details", "Configuración o comando y justificación"), evidence,
      ]),
      collection("evidence", "Evidencias", [
        id, title, notes("description", "Descripción"), field("reference", "Tarea o control asociado"),
        field("image", "Captura PNG o JPEG", "image"),
      ]),
    ],
  },
  {
    key: "validacion", title: "Validación", sections: [
      collection("tests", "Pruebas", [
        id, title, notes("objective", "Objetivo"), notes("command", "Comando o procedimiento"),
        notes("expected", "Resultado esperado"), notes("observed", "Resultado obtenido"),
        select("status", "Estado", ["Pendiente", "Aprobada", "Fallida", "Diferida"]), control, evidence,
      ]),
      collection("findings", "Hallazgos", [
        id, title, select("type", "Clasificación", ["Falla", "Desviación", "Comportamiento esperado", "Riesgo"]),
        notes("impact", "Impacto y corrección"), requirement, control, evidence,
      ]),
    ],
  },
  {
    key: "cierre", title: "Evaluación final", sections: [
      collection("cia", "Análisis CIA", [
        select("dimension", "Dimensión", ["Confidencialidad", "Integridad", "Disponibilidad"]),
        notes("analysis", "Análisis e impacto operativo"), control, evidence,
      ]),
      collection("risks", "Riesgos residuales", [
        id, title, notes("impact", "Impacto en la continuidad"), control,
        select("status", "Estado", ["Abierto", "Mitigado", "Aceptado"]),
      ]),
      collection("governance", "Gobierno TI", [title, notes("analysis", "Coherencia con políticas, roles y operación"), control]),
      collection("improvements", "Acciones de mejora", [
        title, field("risk", "Riesgo asociado"), notes("action", "Acción e impacto esperado"),
        responsible, control, evidence,
      ]),
    ],
  },
];

const imageData = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;

function validateFields(record, fields) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return false;
  return fields.every(({ key, type, options }) => {
    const value = record[key];
    if (typeof value !== "string") return false;
    if (type === "select") return options.includes(value);
    if (type === "image") return value === "" || (value.length <= 1_400_000 && imageData.test(value));
    return true;
  });
}

export function validateProject(data) {
  if (data?.version !== 1 || data.project?.number !== "03" || !validateFields(data.project, projectFields)) {
    throw new Error("El archivo no corresponde al formato del proyecto 03.");
  }
  for (const { key, title, fields } of modules.flatMap(module => module.sections)) {
    const records = data[key];
    if (!Array.isArray(records) || !records.every(record => validateFields(record, fields))) {
      throw new Error(`Revisa el formato de «${title}».`);
    }
  }
  return data;
}

export function metrics(data) {
  const count = (records, status) => records.filter(record => record.status === status).length;
  const complete = count(data.tasks, "Completada");
  return {
    progress: data.tasks.length ? Math.round(100 * complete / data.tasks.length) : 0,
    complete,
    pending: count(data.tasks, "Pendiente"),
    active: count(data.tasks, "En curso"),
    deferred: count(data.tasks, "Diferida"),
    controls: count(data.controls, "Implementado"),
    passed: count(data.tests, "Aprobada"),
    failed: count(data.tests, "Fallida"),
    risks: data.risks.length,
  };
}
