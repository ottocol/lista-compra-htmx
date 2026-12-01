// Equivalente a src/servicios/api.js de la versión Vue, pero ejecutándose en el servidor.
// Diferencia clave: en Vue la sesión la guardaba supabase-js en el navegador.
// Aquí viaja en cookies, y cada petición crea su propio cliente de Supabase
// "como ese usuario", así que las políticas RLS siguen funcionando igual.
import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'
import { SUPABASE_URL, SUPABASE_KEY } from './config.js'

// Un cliente por petición (nunca compartido entre usuarios).
// getAll/setAll le dicen a Supabase cómo leer y escribir las cookies de sesión.
export function crearCliente(req, res) {
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return parseCookieHeader(req.headers.cookie ?? '')
      },
      setAll(cookies, cabeceras) {
        for (const { name, value, options } of cookies)
          res.appendHeader('Set-Cookie', serializeCookieHeader(name, value, options))
        //cabeceras anti-caché para que ningún proxy sirva la sesión de un usuario a otro
        for (const [nombre, valor] of Object.entries(cabeceras ?? {}))
          res.setHeader(nombre, valor)
      },
    },
  })
}

export async function login(supabase, email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error('Error al hacer login: ' + error.message)
}

export async function logout(supabase) {
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw new Error('Error al cerrar sesión: ' + error.message)
}

// En el servidor hay que usar getUser(), que valida el token con Supabase.
// (getSession() solo lee la cookie, y una cookie la puede manipular cualquiera)
export async function getUsuario(supabase) {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

const CAMPOS = 'id, nombre, comprado, usuario'

export async function obtenerProductos(supabase) {
  const { data, error } = await supabase.from('lista').select(CAMPOS).order('id')
  if (error) throw new Error('Error al obtener productos: ' + error.message)
  return data
}

// Crea un producto y devuelve el objeto creado (con su id asignado por la BD)
export async function crearProducto(supabase, usuario, nombre) {
  const { data, error } = await supabase
    .from('lista')
    .insert({ nombre, comprado: false, usuario: usuario.id })
    .select(CAMPOS)
    .single()
  if (error) throw new Error('Error al crear producto: ' + error.message)
  return data
}

// Las modificaciones devuelven el producto actualizado: el servidor lo necesita
// para pintar el <li> nuevo (en Vue, el cliente ya tenía los datos en memoria)
export async function setComprado(supabase, id, valor) {
  const { data, error } = await supabase
    .from('lista')
    .update({ comprado: valor })
    .eq('id', id)
    .select(CAMPOS)
    .single()
  if (error) throw new Error('Error al actualizar producto: ' + error.message)
  return data
}

export async function borrarProducto(supabase, id) {
  const { error } = await supabase.from('lista').delete().eq('id', id)
  if (error) throw new Error('Error al borrar producto: ' + error.message)
}

export async function obtenerProducto(supabase, id) {
  const { data, error } = await supabase.from('lista').select(CAMPOS).eq('id', id).single()
  if (error) throw new Error('Error al obtener producto: ' + error.message)
  return data
}

export async function setNombre(supabase, id, nombre) {
  const { data, error } = await supabase
    .from('lista')
    .update({ nombre })
    .eq('id', id)
    .select(CAMPOS)
    .single()
  if (error) throw new Error('Error al editar producto: ' + error.message)
  return data
}
