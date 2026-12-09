# TI3062 · Proyecto 03

**Estudiante:** Benjamin.

El gestor de la evaluación registra planificación, requisitos, proveedores, controles, implementación, evidencias, pruebas y evaluación final. Genera un PDF con esos registros. La aplicación del caso es una mesa de ayuda basada en Python y PostgreSQL. El diseño usa dos instancias EC2, una web pública y otra con la base privada.

Benjamin figura en el cronograma como responsable actual del seguimiento. La bitácora pública identifica a los responsables por su rol funcional. El registro privado de evaluación conserva la identificación original de los aportes.

## Abrir el gestor en Windows

Abre PowerShell en esta carpeta y ejecuta lo siguiente con Python instalado.

```powershell
py -m http.server 8765 --bind 127.0.0.1
```

Abre [el gestor local](http://127.0.0.1:8765/) con el servidor en ejecución. Para probar la defensa, cambia un dato, recarga la página y descarga el PDF. Exporta el JSON antes de mover el proyecto a otro navegador o equipo. Desde **Importar JSON** puedes restaurar el archivo del repositorio o el último exportado.

Un JSON exportado reemplaza los datos del navegador al confirmar la importación. Para que una versión revisada quede disponible en GitHub, reemplaza `data/proyecto-03.json` con el archivo exportado y registra el cambio en Git. Las capturas se incluyen en ese JSON y en el PDF. Usa capturas de hasta 1 MB, revisa el contenido antes de publicar y guarda una copia del archivo si acumulas mucha evidencia.

## Estado de la entrega

- Gestor publicado. Se verificaron la importación del JSON y la descarga del PDF. [Gestor del proyecto 03 en Cloudflare Pages](https://ti3062-03-3mc.pages.dev/)
- Repositorio público creado. El gestor ya registra su URL. [ti3062-03 en GitHub](https://github.com/Benja868/ti3062-03)
- Aplicación de tickets verificada por HTTP en EC2 con PostgreSQL 16 privado. El JSON registra las pruebas, hallazgos y respaldos observados en AWS Academy.
- Quedan pendientes la estimación de costos, las capturas de evidencia y el cierre de las pruebas restantes. El TOTP administrativo continúa diferido.

## Orden de implementación

1. El gestor y la aplicación local están implementados. Para repetir la prueba local del caso, sigue los pasos en [caso/README.md](caso/README.md).
2. En AWS Academy, crear `VPC-03`, la subred pública, la subred privada, `IGW-03` y dos tablas de rutas. Usa la [guía del laboratorio](guia-aws.md) para el siguiente paso.
3. Lanzar `web-03` y `bd-03`. Configurar el puerto 22 de `sg-web-03` con **My IP** y actualizarlo cuando cambie la red. En `sg-bd-03`, el origen para TCP 5432 y 22 debe ser `sg-web-03`. Confirmar la ruta exclusivamente local de la subred privada en el estado final.
4. Aplicar endurecimiento en ambas instancias, respaldar en LUKS y verificar una restauración. Registrar fechas, comandos y capturas propias al terminar cada tarea.
5. Publicar el gestor con GitHub y Cloudflare Pages. Guardar las URL en el gestor y volver a exportar el JSON.
6. Completar el TOTP administrativo y ejecutar P6. Si se difiere hasta la entrega, registrar el control pendiente en NIST y el impacto en riesgos residuales. Ejecutar las restantes pruebas y completar CIA, Gobierno TI y acciones de mejora según la evidencia.

La pauta presenta la evaluación como individual. Antes de reutilizar esta base para una entrega distinta, confirmar con el docente las condiciones de colaboración. La infraestructura, el número de lista y la evidencia deben corresponder al estudiante que presenta. Configurar llaves y secretos TOTP en el equipo del titular.

## Configuración de Cloudflare Pages

Vincula el repositorio GitHub `ti3062-03` desde **Workers & Pages → Pages → Import an existing Git repository**. Usa la rama de producción `main`, sin plantilla de framework, con `node build.mjs` como comando de compilación y `dist` como directorio de salida. El comando copia los archivos del gestor y el JSON a `dist`. Usa el nombre `ti3062-03` y confirma la URL que asigna Pages.

Cuando estén disponibles las URL de GitHub y Pages, completa **Resumen → Datos de la entrega**, exporta el JSON y actualiza `data/proyecto-03.json` en el repositorio. Abre la URL de Pages, importa el JSON y repite la prueba del PDF.

## Referencias

- [Páginas estáticas en Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [Reglas de grupos de seguridad de AWS](https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html)
- [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)
- [jsPDF 4.2.1 y licencia MIT](https://github.com/parallax/jsPDF/releases/tag/v4.2.1)
