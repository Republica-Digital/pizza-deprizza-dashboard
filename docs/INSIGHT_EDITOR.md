# Hallazgos sobre elementos

En la vista editable, **Agregar hallazgo** activa la selección con el cursor. El elemento bajo el cursor se resalta; al hacer clic se abre el editor. Durante la selección, el clic no ejecuta la acción habitual del elemento. **Cancelar** o **Esc** salen del modo de selección.

El editor permite cambiar el título, agregar y dar formato a los bloques de texto, insertar imágenes y guardar. Un foquito aparece junto al elemento cuando hay contenido guardado; se puede abrir para editarlo o usar **Eliminar hallazgo** para borrar el punto completo y todos sus bloques, previa confirmación. Los puntos personalizados creados con la interfaz anterior también incluyen esta opción.

Cada punto se guarda por mes y sección. La vista cliente muestra los foquitos con contenido y permite leerlos, sin controles para agregar, editar o eliminar.

Los puntos se vinculan a la estructura del elemento, sin coordenadas fijas. Las tarjetas, gráficas, encabezados y filas de tabla tienen anclas semánticas para conservar la asociación cuando cambian sus valores. El resto de elementos utiliza su posición en la estructura de la página. Si un elemento deja de estar disponible, el hallazgo aparece arriba como un punto accesible, de modo que todavía puede consultarse, editarse o borrarse.

Las gráficas SVG y los contenidos incrustados se seleccionan como elementos completos; no se accede al interior de documentos externos. Una modificación estructural del dashboard puede requerir volver a crear la asociación de un elemento genérico.
