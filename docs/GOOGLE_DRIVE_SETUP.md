# Conectar Google Drive y configurar las contraseñas

Esta versión guarda los hallazgos y las imágenes en tu Google Drive mediante Apps Script. No requiere Upstash. Las métricas siguen viniendo del Sheet; el equipo escribe los hallazgos desde el dashboard.

El código está preparado, pero la conexión real requiere que autorices el script en tu cuenta y agregues su URL y su clave a Vercel.

## 1. Crear el proyecto de Apps Script

1. Abre [script.google.com](https://script.google.com/) con la cuenta de Google donde quieres conservar los informes.
2. Haz clic en **Nuevo proyecto** y ponle `Pizza Deprizza - Almacenamiento`.
3. Abre el archivo [`google-apps-script/Code.gs`](../google-apps-script/Code.gs) de este repositorio. En GitHub puedes pulsar **Raw** y copiar todo el código.
4. Reemplaza el contenido del archivo `Código.gs` / `Code.gs` del proyecto con ese código y guarda.
5. En **Configuración del proyecto**, activa **Mostrar el archivo de manifiesto appsscript.json en el editor**. Regresa al editor, abre `appsscript.json` y reemplázalo con [`google-apps-script/appsscript.json`](../google-apps-script/appsscript.json). Guarda.

## 2. Crear la carpeta privada y la clave de conexión

1. En el selector de funciones de la parte superior, selecciona **initializeStorage**.
2. Pulsa **Ejecutar** y autoriza el acceso a Drive que solicita tu propio script.
3. La función crea en tu Drive una carpeta llamada **Pizza Deprizza - Dashboard** y genera una clave interna. Ejecutarla otra vez reutiliza la configuración; no crea otra carpeta.
4. Abre **Configuración del proyecto → Propiedades de la secuencia de comandos**. Si la pantalla ya estaba abierta, actualízala.
5. Encontrarás estas dos propiedades:

| Propiedad de Apps Script | Para qué sirve |
| --- | --- |
| `DRIVE_FOLDER_ID` | Identifica la carpeta creada en Drive. Déjala como está. |
| `STORAGE_SECRET` | Clave de conexión que después copiarás a Vercel. |

No compartas la carpeta mediante enlace público. No pegues la clave en el código ni en GitHub. La función imprime el enlace de la carpeta en el registro de ejecución, pero no imprime la clave.

Si Google muestra una revisión o aviso durante la autorización, revisa que se trate del proyecto y del código que acabas de crear antes de continuar. Algunas cuentas de Workspace requieren autorización del administrador.

## 3. Implementar Apps Script como aplicación web

1. Pulsa **Implementar → Nueva implementación**.
2. En el selector de tipo, elige **Aplicación web**.
3. En **Ejecutar como**, selecciona **Yo**, la cuenta propietaria del script.
4. En **Quién tiene acceso**, selecciona **Cualquier persona**. Esto permite que el servidor de Vercel llame al script sin una sesión de Google; el código rechaza cualquier operación sin firma válida. Los archivos de Drive siguen siendo privados.
5. Pulsa **Implementar** y copia la **URL de la aplicación web**, que termina en `/exec`. No uses la URL del editor ni una URL terminada en `/dev`.

Abrir `/exec` en el navegador sólo muestra un mensaje genérico del servicio. No muestra hallazgos, imágenes, contraseñas ni claves.

Si tu cuenta de Workspace no ofrece **Cualquier persona**, no se puede usar este método sin que el administrador habilite esa opción o sin implementar otra forma de autenticación. No selecciones una opción diferente suponiendo que funcionará con Vercel.

## 4. Configurar las variables en Vercel

En el proyecto de Pizza Deprizza, entra a **Settings → Environment Variables**. Agrega o actualiza estas variables para **Production**. Usa valores sin comillas ni espacios al inicio o al final.

| Nombre exacto en Vercel | Valor que debes poner |
| --- | --- |
| `ADMIN_PASSWORD` | Contraseña que tú elijas para el equipo que edita. |
| `CLIENT_PASSWORD` | Otra contraseña distinta para el cliente. |
| `SESSION_SECRET` | Cadena aleatoria de al menos 32 caracteres para firmar las sesiones. |
| `GOOGLE_STORAGE_URL` | URL `/exec` del paso anterior. |
| `GOOGLE_STORAGE_SECRET` | Mismo valor de `STORAGE_SECRET` en las propiedades de Apps Script. |
| `CONTENT_NAMESPACE` | `pizza-deprizza:v1` |
| `SHEET_ID` | `1L4D2uoSel4MPh059J1i3kfXhdSXBZtB0_i94vbBwtEU` |

Guarda las contraseñas y las dos claves como **Secret/Sensitive** si aparece esa opción. No agregues prefijo `VITE_` a ninguna clave.

Para generar `SESSION_SECRET`, ejecuta en una terminal con Node.js:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`SESSION_SECRET` y `GOOGLE_STORAGE_SECRET` son dos claves diferentes. Ninguna es la contraseña del equipo ni la del cliente. Si ya tenías las dos contraseñas y `SESSION_SECRET`, consérvalas; sólo agrega la conexión de Google.

Las variables `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` ya no se usan en esta versión. `LOCAL_STORAGE` no es necesaria en Vercel. Para un Preview que no deba modificar producción, utiliza otro `CONTENT_NAMESPACE`, por ejemplo `pizza-deprizza:preview`.

## 5. Aplicar los cambios y probar

1. Haz **Redeploy** en Vercel para aplicar las variables y el código nuevo.
2. Abre el dashboard e ingresa con la contraseña del equipo.
3. Selecciona un mes, abre un foquito y escribe un hallazgo. Agrega una imagen si quieres.
4. Espera a que termine la subida de la imagen y pulsa **Guardar hallazgos**. Los textos no se guardan automáticamente.
5. Abre la misma liga en una ventana de incógnito e ingresa con la contraseña del cliente.
6. Selecciona el mismo mes: el hallazgo y la imagen deben aparecer, sin herramientas de edición.
7. Prueba también la sección de aprendizajes y recomendaciones y la exportación PDF.

La subida de imágenes y el guardado pueden tardar unos segundos. Si se produce un error, el dashboard lo muestra; no cambia a almacenamiento local ni indica que se guardó si el servicio falló.

## Cómo queda organizado Drive

Dentro de **Pizza Deprizza - Dashboard** el script crea una carpeta por espacio de trabajo. Dentro hay carpetas por periodo:

- `2026-11/hallazgos.json`: hallazgos, formato y recomendaciones del mes.
- `2026-11/imagenes/`: imágenes como archivos binarios privados.
- `intentos-acceso.json`: contadores temporales para limitar intentos de contraseña; las direcciones se guardan como identificadores hash, sin la IP original. Los contadores vencidos se depuran en el siguiente intento de acceso.

No necesitas crear, editar ni compartir esos archivos manualmente. No cambies sus nombres ni los muevas: el script los busca en esas ubicaciones.

Cada imagen puede pesar hasta **2 MB**. El límite de **2.5 MB por periodo** se aplica al documento de texto y formato, no a la suma de imágenes. Siguen existiendo los límites del editor de 120 puntos por periodo y 50 bloques por punto/sección.

Si se sube la misma imagen varias veces en el mismo periodo, se reutiliza su archivo. Si cancelas la edición después de subir una imagen, ese archivo puede permanecer en Drive sin estar enlazado al informe; no se borra automáticamente para evitar eliminar archivos de otro borrador.

La capacidad depende del espacio disponible en tu cuenta de Google y de las cuotas de Apps Script. No es almacenamiento ilimitado ni incluye una garantía de disponibilidad. Si ya tenías hallazgos guardados con el proveedor anterior, no se migran automáticamente: conserva esa base hasta trasladarlos.

## Solución de errores

| Mensaje o síntoma | Qué revisar |
| --- | --- |
| Falta conectar Google Drive | Faltan las dos variables `GOOGLE_STORAGE_*` en Production o no se hizo Redeploy. |
| No se pudo comunicar con Apps Script | URL `/exec`, implementación vigente, permisos de acceso y que Apps Script esté disponible. |
| La clave de conexión no coincide | `GOOGLE_STORAGE_SECRET` en Vercel debe coincidir exactamente con `STORAGE_SECRET` en Apps Script. |
| No se pudo acceder a Drive | La cuenta debe conservar acceso a la carpeta, espacio disponible y cuotas de Apps Script. |
| Otro asesor guardó cambios | Copia tu borrador, recarga los hallazgos y aplica tus cambios sobre la versión nueva. |
| Demasiados intentos | Espera 15 minutos desde que comenzó ese bloque de intentos. |
| Imagen no encontrada | Revisa que el archivo no se haya eliminado o movido de la carpeta del periodo. |

Al actualizar el código de Apps Script después de la primera configuración, entra a **Implementar → Gestionar implementaciones → Editar → Nueva versión → Implementar**, conservando la URL `/exec` existente.

## Referencias oficiales

- [Aplicaciones web de Apps Script](https://developers.google.com/apps-script/guides/web)
- [Cuotas de Apps Script](https://developers.google.com/apps-script/guides/services/quotas)
- [Almacenamiento de Google](https://support.google.com/accounts/answer/6374270?hl=es)
