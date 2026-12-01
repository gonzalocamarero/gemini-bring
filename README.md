# GeminiBring

Cloudflare Worker sin dependencias para enviar listas de la compra a la app **Bring!** en un toque, ya sea pegando texto desde el móvil o mediante un enlace directo.

## Qué hace

Bring! permite importar listas externas a través de su endpoint de recetas (`api.getbring.com/rest/bringrecipes/deeplink`), pero necesita una URL pública que devuelva una página HTML con datos estructurados de **Schema.org (`Recipe`)**.

Este Worker resuelve eso en un único archivo (`worker.js`) con dos modos:

1. **Mini-app web (ruta raíz `/`):** interfaz pensada para el móvil donde puedes pegar una lista en texto plano o Markdown, limpiarla automáticamente, desmarcar lo que ya tengas en casa y enviarla a Bring! o copiar el enlace para compartirlo.
2. **Generador de receta Schema.org (`/?i=...`):** cuando la URL incluye los productos en el parámetro `i`, devuelve el HTML con microdatos y JSON-LD (`schema.org/Recipe`) que el servidor de Bring! lee para importar todos los ingredientes en tu lista.

## Cómo funciona

### 1. Limpieza y preparación de la lista (modo mini-app)

Al pegar una lista en la web:

- **Limpieza automática:** elimina viñetas (`-`, `*`, `•`, `1.`), casillas (`[ ]`, `[x]`), negritas Markdown (`**`), separadores y encabezados de sección habituales (`Frutería`, `Pescadería`, `Carnicería`, `Lácteos`, `Despensa`, `Congelados`, `Charcutería`, `Panadería`, `Opcional`).
- **Limpieza de notas:** quita etiquetas como `(opcional)` o anotaciones tras guion largo dentro de paréntesis (por ejemplo, `(3 lomos — cena martes)` pasa a `(3 lomos)`).
- **Reordenación de cantidades (activable):** convierte `Calabacines (3 unidades)` en `3 unidades Calabacines` para que Bring! reconozca mejor tanto el icono como la cantidad.
- **Vista previa interactiva:** muestra cada producto con su casilla marcada para que puedas desmarcar lo que ya tienes antes de enviarlo.
- **División automática de listas largas:** si el enlace resultante supera los 3500 caracteres, lo divide en 2 bloques para evitar recortes en el deeplink de Bring!.

### 2. Endpoint para Bring! (parámetros URL)

Puedes generar enlaces directos sin pasar por la mini-app usando los siguientes parámetros:

| Parámetro | Obligatorio | Descripción | Valor por defecto |
| --- | --- | --- | --- |
| `i` | Sí | Productos separados por `\|` o saltos de línea | — |
| `t` | No | Título de la lista / receta en Bring! | `Compra Mercadona` |

Ejemplo:

```text
https://tu-worker.tuusuario.workers.dev/?t=Compra%20semanal&i=Leche|Huevos|3%20unidades%20Calabacines
```

Al abrir esa URL con `?i=...`, el Worker responde con un HTML cacheable (`max-age=3600`) que contiene el marcado `schema.org/Recipe` y el botón hacia `https://api.getbring.com/rest/bringrecipes/deeplink`. Si pasas esa misma URL codificada al deeplink de Bring!, la app importa directamente la lista.

## Despliegue en Cloudflare Workers (gratis y en 3 minutos)

El plan gratuito de Cloudflare Workers incluye 100.000 peticiones al día, más que suficiente para uso personal o familiar:

1. Entra en [dash.cloudflare.com](https://dash.cloudflare.com) e inicia sesión o crea una cuenta gratuita.
2. En el menú lateral ve a **Compute (Workers)** → **Workers & Pages** → **Create** → **Create Worker**.
3. Elige un nombre sencillo (por ejemplo, `bring-mercadona`) y pulsa **Deploy**.
4. Pulsa **Edit code**, sustituye el contenido de ejemplo por el código de [worker.js](worker.js) y vuelve a pulsar **Deploy**.
5. Cloudflare te asignará una URL fija del tipo:
   ```text
   https://bring-mercadona.tuusuario.workers.dev
   ```

## Cómo usarlo

- **Como acceso directo en el móvil:** abre tu URL de `workers.dev` en Chrome (Android) o Safari (iOS) y añádela a la pantalla de inicio (*Añadir a pantalla de inicio*). Cada vez que tengas una lista (por ejemplo, generada por un asistente o escrita en notas), abre el acceso directo, pulsa **Pegar portapapeles**, desmarca lo que ya tengas y toca **Abrir en Bring!**.
- **Para compartir con otra persona:** después de seleccionar los productos, pulsa **Copiar enlace** para obtener el deeplink listo para enviar por WhatsApp o mensajería.
- **En 1 clic desde un asistente o automatización:** si le facilitas tu URL base de `workers.dev` a tu asistente o script, puede construir directamente el enlace `https://api.getbring.com/rest/bringrecipes/deeplink?url=<URL_DE_TU_WORKER_CODIFICADA>&source=web&baseQuantity=1&requestedQuantity=1` al final de cada lista para abrir Bring! sin copiar ni pegar.
