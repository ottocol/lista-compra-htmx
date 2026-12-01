# Lista de la compra (HTMX + Express + Supabase)

La misma aplicación que [lista-compra-escritorio](https://github.com/ottocol/lista-compra-escritorio) (Vue + Supabase), pero hecha "a la manera hipermedia": el servidor genera el HTML y [htmx](https://htmx.org) se encarga de pedir y colocar trozos de página. Mismo proyecto de Supabase, mismos usuarios, mismos datos y mismo aspecto.

No es una recomendación de usar htmx, sino un ejemplo de lo que pasa cuando alguien cuestiona algo que damos por hecho: que el servidor tiene que devolver JSON y que el estado de la interfaz tiene que vivir en el navegador.

```bash
npm install
npm run dev
```

Y abrir <http://localhost:3000>. Se entra con los mismos usuarios que en la versión Vue.

## Ficheros

| Fichero | Qué hace | Equivale en la versión Vue a |
| --- | --- | --- |
| `server.js` | Rutas de Express: páginas completas y fragmentos de HTML | La lógica de `App.vue` y `ListaCompra.vue` |
| `vistas.js` | Funciones que devuelven HTML como texto | Los `<template>` de los componentes |
| `datos.js` | Llamadas a Supabase, ahora desde el servidor | `src/servicios/api.js` |
| `config.js` | URL y clave pública de Supabase | Las constantes de `api.js` |
| `public/style.css` | Los mismos estilos | `style.css` + los `<style scoped>` |

## Pasos (etiquetas de git)

| Etiqueta | Qué añade |
| --- | --- |
| `paso-1-listar` | Express, login con la sesión en cookies y la lista renderizada en el servidor. Sin htmx: formularios y redirecciones "de toda la vida". |
| `paso-2-anyadir` | htmx. Añadir producto: `hx-post` y el servidor devuelve solo el `<li>` nuevo. Errores con `alert` y sesión caducada con `HX-Redirect`. |
| `paso-3-marcar-borrar` | Marcar y borrar: cada `<li>` se sustituye por el que devuelve el servidor. La lista vacía se resuelve con CSS (`:empty`). |
| `paso-4-editar` | Editar el nombre con el patrón "click to edit": el modo edición lo decide el servidor, no un estado del cliente. |
| `paso-5-boost` | `hx-boost`: login y logout sin recargar la página, con cuidado de no dejar la lista en el historial tras el logout. |

```bash
git checkout paso-3-marcar-borrar   # para ver un paso concreto
git checkout main                   # para volver al final
```

## Vue frente a htmx

| | Vue + Supabase | htmx + Express + Supabase |
| --- | --- | --- |
| Estado de la interfaz | En el navegador (`ref`, `reactive`) | En el servidor; el navegador solo tiene el HTML |
| Qué viaja por la red | JSON (las filas de la tabla) | Fragmentos de HTML (un `<li>`, la página…) |
| Sesión | La guarda supabase-js en el navegador | Cookies; el servidor crea un cliente de Supabase por petición |
| Backend | Supabase directamente (BaaS genérico) | Un servidor propio entre el navegador y Supabase, acoplado a la interfaz |
| Código propio | ~270 líneas, todas en el cliente | ~240 líneas en el servidor y 2 de JS en el cliente (`hx-on`) |
| JS que descarga el navegador | ~82 KB comprimidos (Vue + supabase-js) | ~17 KB comprimidos (htmx) |
| Sin conexión | Se podría hacer (PWA + datos en local) | No: cada acción necesita al servidor |

Líneas sin contar comentarios, líneas en blanco ni CSS. El código no desaparece: se muda al servidor.

## Lo que Vue te daba hecho y aquí es cosa tuya

- **Escapar el HTML.** En Vue, `{{ }}` escapa solo. Aquí todo lo que escribe el usuario pasa por `esc()` en `vistas.js`; si se olvida, hay un XSS.
- **La sesión.** Va en cookies, y en el servidor hay que usar `getUser()`, que valida el token con Supabase, y no `getSession()`, que solo lee la cookie. Nunca la clave `service_role`: se salta las políticas RLS.
- **CSRF.** Con la sesión en cookies, otra web podría intentar mandar formularios en nombre del usuario. Lo frena que las cookies de `@supabase/ssr` son `SameSite=Lax` (no viajan en un POST desde otro sitio) y que el logout es un POST, no un enlace.
- **El historial.** Con `hx-boost`, htmx guarda copias de las páginas para el botón "atrás". Sin `hx-history="false"`, tras hacer logout se podría volver a ver la lista.

## Despliegue

Cualquier servicio que ejecute Node vale, por ejemplo [Render](https://render.com) (Web Service, *build* `npm install`, *start* `npm start`). En el plan gratuito, el servicio se duerme tras 15 minutos sin tráfico y tarda alrededor de un minuto en despertar.

Usa htmx 2 (la versión `latest` en npm). Para pasar a htmx 4, hay que revisar la herencia de atributos: `hx-boost` está en `<body>` y en htmx 4 la herencia pasa a ser explícita.
