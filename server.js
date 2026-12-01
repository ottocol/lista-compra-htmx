import express from 'express'
import { PUERTO } from './config.js'
import { crearCliente, login, logout, getUsuario, obtenerProductos, crearProducto,
         setComprado, borrarProducto, obtenerProducto, setNombre } from './datos.js'
import * as vistas from './vistas.js'

const app = express()
app.use(express.urlencoded({ extended: false }))   // datos de formularios
app.use(express.static('public'))
app.use('/htmx', express.static('node_modules/htmx.org/dist'))  // htmx.min.js

// Cada petición lleva su propio cliente de Supabase con la sesión de sus cookies
app.use((req, res, next) => {
  req.supabase = crearCliente(req, res)
  next()
})

// ---------- Rutas públicas: login y logout ----------

app.get('/login', async (req, res) => {
  if (await getUsuario(req.supabase)) return res.redirect('/')
  res.send(vistas.pagina(vistas.login()))
})

app.post('/login', async (req, res) => {
  try {
    await login(req.supabase, req.body.email, req.body.password)
    res.redirect(303, '/')
  }
  catch (error) {
    console.log(error.message)
    res.send(vistas.pagina(vistas.login('Usuario y/o contraseña incorrectos')))
  }
})

app.post('/logout', async (req, res) => {
  await logout(req.supabase)
  res.redirect(303, '/login')
})

// ---------- A partir de aquí, solo con sesión ----------
// Es el equivalente al v-if de App.vue que mostraba Login o ListaCompra
app.use(async (req, res, next) => {
  const usuario = await getUsuario(req.supabase)
  if (usuario) {
    req.usuario = usuario
    return next()
  }
  // Si la petición viene de htmx (p.ej. al añadir un producto con la sesión caducada),
  // una redirección normal metería la página de login dentro de la lista.
  // Con la cabecera HX-Redirect le pedimos a htmx que cargue /login como página completa.
  if (req.get('HX-Request')) return res.set('HX-Redirect', '/login').end()
  res.redirect('/login')
})

app.get('/', async (req, res) => {
  const productos = await obtenerProductos(req.supabase)
  res.send(vistas.pagina(vistas.lista(req.usuario.email, productos)))
})

// ---------- Rutas que usa htmx: devuelven fragmentos de HTML, no páginas ----------

// Añadir: devuelve solo el <li> nuevo, que htmx pega al final de la lista
app.post('/productos', async (req, res) => {
  const nombre = (req.body.nombre ?? '').trim()
  if (!nombre) return res.status(400).send('El nombre no puede estar vacío')
  const nuevo = await crearProducto(req.supabase, req.usuario, nombre)
  res.send(vistas.producto(nuevo))
})

// Marcar/desmarcar: el valor nuevo lo manda el botón (hx-vals) y se devuelve el <li> actualizado
app.put('/productos/:id/comprado', async (req, res) => {
  const actualizado = await setComprado(req.supabase, req.params.id, req.body.comprado === 'true')
  res.send(vistas.producto(actualizado))
})

// Editar el nombre ("click to edit"): tres rutas para los dos modos del <li>
app.get('/productos/:id', async (req, res) => {
  res.send(vistas.producto(await obtenerProducto(req.supabase, req.params.id)))
})

app.get('/productos/:id/edicion', async (req, res) => {
  res.send(vistas.productoEdicion(await obtenerProducto(req.supabase, req.params.id)))
})

app.put('/productos/:id', async (req, res) => {
  const nombre = (req.body.nombre ?? '').trim()
  if (!nombre) return res.status(400).send('El nombre no puede estar vacío')
  res.send(vistas.producto(await setNombre(req.supabase, req.params.id, nombre)))
})

// Borrar: respuesta vacía -> htmx sustituye el <li> por nada
app.delete('/productos/:id', async (req, res) => {
  await borrarProducto(req.supabase, req.params.id)
  res.send('')
})

// Cualquier error: se registra y se devuelve el mensaje como texto
app.use((error, req, res, next) => {
  console.error(error)
  res.status(500).send(error.message)
})

app.listen(PUERTO, () => console.log(`Servidor en http://localhost:${PUERTO}`))
