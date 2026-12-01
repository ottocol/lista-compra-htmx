// Las "plantillas": funciones que devuelven HTML como texto.
// Hacen el papel de los <template> de los componentes Vue.

// Todo texto que venga del usuario pasa por aquí antes de meterlo en el HTML.
// En Vue, {{ }} escapaba solo; aquí, si se nos olvida, tenemos un XSS.
export function esc(texto) {
  return String(texto)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// Página completa (equivale a index.html + App.vue)
export function pagina(contenido) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="stylesheet" href="/style.css">
  <script src="/htmx/htmx.min.js"></script>
  <!-- Si al ir "atrás" htmx no tiene copia de la página, que la recargue entera
       (así el servidor puede redirigir al login si ya no hay sesión) -->
  <meta name="htmx-config" content='{"refreshOnHistoryMiss": true}'>
  <title>Lista de la compra</title>
</head>
<!-- Si el servidor responde con error (4xx/5xx), htmx no cambia nada en la página:
     mostramos el mensaje como hacía la versión Vue con alert() -->
<body hx-boost="true" hx-on::response-error="alert(event.detail.xhr.responseText)">
  <main>
    <h1>Lista de la compra</h1>
    ${contenido}
  </main>
</body>
</html>`
}

// Equivale a Login.vue
export function login(error = '') {
  return `
    <form class="login" method="post" action="/login">
      <label for="email">Email:</label>
      <input type="email" id="email" name="email" required>
      <label for="password">Contraseña:</label>
      <input type="password" id="password" name="password" minlength="8" required>
      ${error ? `<p class="error">${esc(error)}</p>` : ''}
      <input type="submit" value="Entrar">
    </form>`
}

// Equivale a ListaCompra.vue
// Ojo: sin espacios entre los <li> para que #lista:empty funcione (ver style.css)
// hx-history="false": con hx-boost, htmx guarda copias de las páginas visitadas para el botón
// "atrás". Sin esto, tras hacer logout, "atrás" volvería a enseñar la lista del usuario.
export function lista(email, productos) {
  return `
    <div class="bienvenida" hx-history="false">
      Bienvenid@, <span id="usuario">${esc(email)}</span>
      <form class="logout" method="post" action="/logout"><button>Logout</button></form>
    </div>
    ${nuevoProducto()}
    <p class="ayuda">Pulsa un producto para marcarlo como comprado.</p>
    <ul id="lista">${productos.map(producto).join('')}</ul>
    <p class="ayuda vacia">La lista está vacía.</p>`
}

// Equivale a NuevoProducto.vue
// hx-post: envía el formulario por AJAX
// hx-target + hx-swap: el <li> que devuelve el servidor se añade al final de #lista
// hx-on::after-request: si ha ido bien, vacía el formulario
export function nuevoProducto() {
  return `
    <form id="form_producto" hx-post="/productos" hx-target="#lista" hx-swap="beforeend"
          hx-on::after-request="if (event.detail.successful) this.reset()">
      <label for="nuevo_producto">Nuevo producto</label>
      <div class="campos">
        <input id="nuevo_producto" name="nombre" type="text" placeholder="Por ejemplo, café" required>
        <button type="submit">Añadir</button>
      </div>
    </form>`
}

// Equivale a Producto.vue
// Cada botón hace una petición y sustituye el <li> entero (hx-target="closest li", hx-swap="outerHTML")
//  - pulsar el nombre: PUT con el nuevo valor de "comprado"; el servidor devuelve el <li> actualizado
//  - x: DELETE; el servidor devuelve un texto vacío, así que el <li> desaparece
// El <li> no lleva espacios ni saltos de línea por fuera (ver #lista:empty en style.css)
export function producto(p) {
  return `<li id="producto-${p.id}">` +
    `<button class="producto ${p.comprado ? 'comprado' : ''}"
             hx-put="/productos/${p.id}/comprado" hx-vals='{"comprado": ${!p.comprado}}'
             hx-target="closest li" hx-swap="outerHTML">${esc(p.nombre)}</button>
     <button class="accion" title="Editar"
             hx-get="/productos/${p.id}/edicion" hx-target="closest li" hx-swap="outerHTML">✎</button>
     <button class="accion eliminar" title="Eliminar"
             hx-delete="/productos/${p.id}" hx-confirm="¿Eliminar &quot;${esc(p.nombre)}&quot;?"
             hx-target="closest li" hx-swap="outerHTML">x</button>` +
    `</li>`
}

// El <li> en modo edición (el v-else de Producto.vue).
// En Vue, "editando" era estado local del componente; aquí no hay estado en el cliente:
// el servidor devuelve un <li> distinto según el modo.
//  - Guardar: PUT con el nombre; vuelve el <li> normal
//  - Cancelar o Escape: GET del <li> normal, sin cambios
export function productoEdicion(p) {
  const volver = `hx-get="/productos/${p.id}" hx-target="closest li" hx-swap="outerHTML"`
  return `<li id="producto-${p.id}">` +
    `<form class="edicion" hx-put="/productos/${p.id}" hx-target="closest li" hx-swap="outerHTML">
       <input type="text" name="nombre" required value="${esc(p.nombre)}" autofocus
              ${volver} hx-trigger="keyup[key=='Escape']">
       <button type="submit" class="accion">Guardar</button>
       <button type="button" class="accion" ${volver}>Cancelar</button>
     </form>` +
    `</li>`
}
