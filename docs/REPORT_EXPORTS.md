# Descargas del informe

El PDF se genera desde los datos, sin capturas ni impresión del dashboard. Usa láminas horizontales 16:9 con la paleta negro, blanco y naranja de Pizza Deprizza y el PNG original de la marca. Incluye portada, índice clicable, enlaces para volver al índice y secciones de resultados, inversión, plataformas, campañas híbridas, detalle de campañas, publicaciones, competencia, proyecciones, sentiment y conclusiones según los datos disponibles.

Los hallazgos aparecen inmediatamente después de los resultados de su sección, con sus indicadores de contexto en la misma lámina. Conservan los títulos, listas, imágenes y texto completo; el contenido largo continúa en otra lámina. Los aprendizajes y recomendaciones se presentan por separado.

Las imágenes de hallazgos se leen desde el almacenamiento protegido de la sesión. Si una no puede cargarse, se informa el error antes de descargar. Una miniatura externa de publicaciones puede no permitir descarga por CORS; en ese caso el PDF muestra un enlace a la fuente, sin eliminar los datos del post.

El Excel contiene datos estructurados y hojas separadas para Meta híbridas, aprendizajes y recomendaciones. Su resumen incluye la inversión de Campañas una sola vez; las proyecciones y desgloses cruzan plataforma, mes, tipo de campaña, objetivo y plaza.

Las funciones aceptan `download:false` para verificar el archivo generado sin abrir una descarga. Las pruebas reabren el Excel con ExcelJS y verifican los destinos del PDF, sus imágenes y la conservación de un hallazgo largo. La ruta de descarga con Blob también se prueba.

En Paid Media, las etiquetas de plaza conservan los totales generales arriba y filtran el detalle inferior. Proyecciones incluye etiquetas por plaza y agrupa las filas del mismo objetivo y mes para evitar barras repetidas o resultados generales copiados a cada plaza.
