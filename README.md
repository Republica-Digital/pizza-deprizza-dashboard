# Pizza Deprizza Dashboard

Dashboard de resultados digitales para una sola marca, adaptado **exclusivamente del ZIP `mega-report-3.1-main (4).zip`** entregado por la usuaria. Conserva navegación por plataforma, análisis orgánico y de pauta, históricos, comparativos de competencia, proyecciones, top posts, sentiment y exportaciones PDF/Excel de esa base. No incluye acceso multimarcas ni Google Ads.

## Puesta en marcha local

Requiere Node.js 22 o superior.

```sh
npm ci
```

Copia `.env.example` a `.env`. Define `ADMIN_PASSWORD`, `CLIENT_PASSWORD` y `SESSION_SECRET`. Las dos contraseñas deben ser distintas. Genera la clave de sesión con:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Para desarrollo, `LOCAL_STORAGE=true` guarda los comentarios en `.local-data/` (excluida de Git). Luego ejecuta:

```sh
npm run dev
```

Abre `http://127.0.0.1:5173`. La contraseña ingresada determina el rol; no hay selector de rol ni contraseñas incorporadas al frontend. La sesión dura 12 horas; cambiar las contraseñas invalida las sesiones previas.

## Google Drive y contraseñas en Vercel

El almacenamiento compartido usa **Google Drive + Apps Script**. Las imágenes se guardan como archivos binarios privados y los hallazgos como un documento JSON por mes. Las métricas siguen viniendo del Sheet; no se escriben hallazgos en él.

Sigue la guía [Conectar Google Drive y configurar las contraseñas](docs/GOOGLE_DRIVE_SETUP.md). Incluye el código que debes copiar, la autorización del script, la implementación `/exec`, las propiedades y las variables de Vercel.

El proyecto de Vercel conserva `npm run build`, el directorio `dist` y la función Node `api/index.js`. Para activar el guardado, autoriza y publica el script [`google-apps-script/Code.gs`](google-apps-script/Code.gs) en tu cuenta y configura:

| Variable de Vercel | Uso |
| --- | --- |
| `ADMIN_PASSWORD` | Contraseña del equipo que edita. |
| `CLIENT_PASSWORD` | Contraseña distinta para el cliente. |
| `SESSION_SECRET` | Clave aleatoria de sesiones, mínimo 32 caracteres. |
| `GOOGLE_STORAGE_URL` | URL `/exec` de Apps Script. |
| `GOOGLE_STORAGE_SECRET` | Valor de `STORAGE_SECRET` generado en Apps Script. |
| `CONTENT_NAMESPACE` | `pizza-deprizza:v1`; usa otro para Preview. |
| `SHEET_ID` | `1L4D2uoSel4MPh059J1i3kfXhdSXBZtB0_i94vbBwtEU` |

Guarda contraseñas y claves sólo en el servidor; nunca uses prefijo `VITE_`. Upstash ya no se utiliza. En Vercel no hay fallback a disco temporal ni `localStorage`. Si la conexión falla, se muestra el error.

El Sheet debe permitir lectura mediante enlace o publicación CSV. Los archivos de Drive permanecen privados: los sirve la API del dashboard después de validar la sesión. Apps Script comprueba una firma HMAC y antigüedad de la solicitud antes de acceder a los datos. La configuración de la cuenta y la prueba real de extremo a extremo quedan pendientes hasta autorizar el script y guardar esas variables.

## Datos del Sheet

| Pestaña exacta | Uso |
| --- | --- |
| Facebook | Comunidad, alcance, impresiones, interacciones, video y visitas |
| Instagram | Comunidad, alcance, impresiones, interacciones, video y visitas |
| TikTok | Comunidad, reproducciones de video y completas, VTR e interacción |
| Proyección | Medio, objetivo, plaza, CPR, presupuesto, resultados, alcance, impresiones y RTR% |
| Campañas | Medio, tipo y nombre de campaña, plaza, objetivo, inversión y resultados |
| Top Post | Plataforma, tipo, descripción, alcance, interacciones, views, imagen y embed |
| Sentiment | Porcentajes positivo, neutro y negativo, y descripción |
| sentiment_capturas | Título, descripción y embed |
| Competencia | Competidor, plataforma, seguidores, crecimiento, posts, engagement e interacción |

El parser combina `año` y `mes` (número, nombre español o `YYYY-MM`), lee fechas `DD/MM/YYYY` e ISO, acepta miles con coma y dinero en formato mexicano (`$1,234.56`). Los porcentajes deben venir como razón decimal (`0.062`) o con símbolo (`6.2%`). Los vacíos no se convierten en ceros durante el parseo. `Interacción Total` e `Interacciónes` se reconocen. `Medio` se usa como plataforma explícita; no se sustituye por inferencias del nombre de campaña. Las reproducciones completas conservan su significado: no se muestran como views de seis segundos.

La hoja revisada estaba vacía de registros al iniciar la adaptación. Sin registros, se muestra un estado vacío; se puede elegir un periodo para preparar comentarios. No se incluyen resultados ficticios. Se conserva el criterio de la base: con fecha se agregan registros del periodo; sin fecha se toma el registro mensual. Evita mezclar filas diarias con totales mensuales del mismo periodo.

## Hallazgos y recomendaciones

- Los foquitos junto a títulos, KPIs y gráficas permiten agregar varios bloques por punto. También se pueden crear puntos con nombre desde la franja superior de cada sección.
- Cada punto admite títulos, subtítulos, párrafos, viñetas, numeración, color, tamaño, negrita, cursiva, subrayado e imágenes opcionales. El formato se aplica al bloque completo. Los bloques se pueden ordenar y eliminar.
- Imágenes PNG, JPG o WebP de hasta 2 MB cada una, guardadas por separado en Drive. El máximo de 2.5 MB por periodo se aplica al texto y formato, no al total de imágenes. Se mantienen 120 puntos y 50 bloques por punto/sección. La capacidad total depende del espacio disponible en la cuenta de Google.
- Haz clic en **Guardar hallazgos** o **Guardar comentarios** para compartir los cambios. Cerrar sin guardar solicita descartar el borrador del popover. No hay publicación separada: lo guardado queda visible al cliente.
- El contenido se identifica por mes, página y tarjeta. Los modos de rango no muestran hallazgos mensuales para evitar atribuirlos a otro periodo.
- Aprendizajes y recomendaciones se editan en su sección y permanecen visibles, sin popover. **Ver como cliente** oculta las herramientas; la contraseña de cliente tiene además permisos de sólo lectura en el servidor.
- Si dos asesores editan el mismo periodo, el segundo guardado recibe un conflicto para evitar sobrescribir cambios. Copia tu borrador antes de recargar.
- El PDF agrega un anexo con los hallazgos, recomendaciones e imágenes guardados; Excel incluye el texto y señala las imágenes. El editor no interpreta HTML pegado.

## Comprobaciones

```sh
npm test
npm run build
```

Las pruebas cubren el mapeo del Sheet, separación de métricas de video, sesiones firmadas, permisos de lectura y escritura, validación de contenido, guardado compartido y conflictos. La integración de API y el código real de Apps Script se prueban en proceso con servicios de Google simulados, sin llamadas de red. Se verifican firmas, archivos binarios, reutilización de imágenes, acceso privado y límites de intentos. Estas pruebas no sustituyen la prueba con tu cuenta autorizada. GitHub Actions ejecuta pruebas y compilación en cada push a `main`.

## Procedencia

ZIP base: `mega-report-3.1-main (4).zip`.

SHA-256: `3C039CE456A7F38C1CF7F58BACBF83D5B945C55659B251C17B71C7B9AE5B26AC`.

No se usó la versión descargada del repositorio de República como fuente de esta implementación.
