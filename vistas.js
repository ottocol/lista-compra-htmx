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
  <title>Lista de la compra</title>
</head>
<body>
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
export function lista(email, productos) {
  return `
    <div class="bienvenida">
      Bienvenid@, <span id="usuario">${esc(email)}</span>
      <form class="logout" method="post" action="/logout"><button>Logout</button></form>
    </div>
    <ul id="lista">${productos.map(producto).join('')}</ul>
    <p class="ayuda vacia">La lista está vacía.</p>`
}

// Equivale a Producto.vue
export function producto(p) {
  return `<li id="producto-${p.id}"><span class="producto ${p.comprado ? 'comprado' : ''}">${esc(p.nombre)}</span></li>`
}
