import express from 'express'
import { PUERTO } from './config.js'
import { crearCliente, login, logout, getUsuario, obtenerProductos } from './datos.js'
import * as vistas from './vistas.js'

const app = express()
app.use(express.urlencoded({ extended: false }))   // datos de formularios
app.use(express.static('public'))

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
  res.redirect('/login')
})

app.get('/', async (req, res) => {
  const productos = await obtenerProductos(req.supabase)
  res.send(vistas.pagina(vistas.lista(req.usuario.email, productos)))
})

// Cualquier error: se registra y se devuelve el mensaje como texto
app.use((error, req, res, next) => {
  console.error(error)
  res.status(500).send(error.message)
})

app.listen(PUERTO, () => console.log(`Servidor en http://localhost:${PUERTO}`))
