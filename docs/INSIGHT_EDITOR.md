# Hallazgos sobre elementos

En la vista editable, **Agregar hallazgo** activa la selección con el cursor. El elemento bajo el cursor se resalta; al hacer clic se abre el editor. Durante la selección, el clic no ejecuta la acción habitual del elemento. **Cancelar** o **Esc** salen del modo de selección.

El editor permite cambiar el título, agregar y dar formato a los bloques de texto, insertar imágenes y guardar. Un foquito aparece junto al elemento cuando hay contenido guardado; se puede abrir para editarlo o usar **Eliminar hallazgo** para borrar el punto completo y todos sus bloques, previa confirmación. Los puntos personalizados creados con la interfaz anterior también incluyen esta opción.

Cada punto se guarda por mes y sección. La vista cliente muestra los foquitos con contenido y permite leerlos, sin controles para agregar, editar o eliminar.

Los puntos se vinculan a la estructura del elemento, sin coordenadas fijas. Las tarjetas, gráficas, encabezados y filas de tabla tienen anclas semánticas para conservar la asociación cuando cambian sus valores. El resto de elementos utiliza su posición en la estructura de la página. Si un elemento deja de estar disponible, el hallazgo aparece arriba como un punto accesible, de modo que todavía puede consultarse, editarse o borrarse.

Las gráficas SVG y los contenidos incrustados se seleccionan como elementos completos; no se accede al interior de documentos externos. Una modificación estructural del dashboard puede requerir volver a crear la asociación de un elemento genérico.

## Tarjetas individuales

Cada punto puede contener varios hallazgos. Cada hallazgo tiene un título propio y un recuadro, con uno o varios textos en formato de párrafo, viñetas o numeración. En las listas, cada renglón se muestra como un elemento independiente.

**Agregar imagen a este hallazgo** coloca la imagen en esa tarjeta, junto a su descripción. Se pueden agregar varias imágenes y textos. En escritorio, las imágenes aparecen a la izquierda y el texto a la derecha; en pantallas pequeñas se apilan. Sin imágenes, el texto ocupa todo el ancho. Aprendizajes y recomendaciones utiliza el mismo editor y diseño.

Las tarjetas se pueden ordenar y eliminar por separado. Los bloques anteriores se muestran en una tarjeta conservando su contenido y formato; adquieren la asociación de tarjeta al editarlos. Los títulos se incluyen en PDF y Excel. La información se guarda como bloques planos con metadatos `findingId` y `findingTitle`, compatibles con el Apps Script existente; no requiere volver a configurarlo.

## Aprendizajes y recomendaciones

La sección muestra dos columnas: **Aprendizajes** a la izquierda y **Recomendaciones** a la derecha. Cada columna permite agregar, editar, ordenar y eliminar sus propias tarjetas y guardarlas sin sobrescribir la otra columna. En pantallas pequeñas se apilan.

La categoría se conserva en `findingCategory` (`learning` o `recommendation`) dentro de los bloques existentes. No requiere modificar ni volver a implementar Apps Script. Los comentarios anteriores sin categoría se conservan en Aprendizajes para evitar perderlos o atribuirles automáticamente una intención. PDF y Excel separan ambas categorías.
