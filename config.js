// Mismo proyecto de Supabase que la versión Vue (lista-compra-escritorio).
// La clave "publishable" es pública: en la versión Vue ya iba en el código del navegador.
// Lo que protege los datos son las políticas RLS de la tabla.
// NUNCA pongas aquí la clave secreta (service_role): se salta RLS y cualquiera
// podría leer o borrar las listas de los demás.
export const SUPABASE_URL = 'https://tynmtgjjapyxukbxxpoc.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_J6r6CiO19PjO5sAHXMd6mA_AS1ZF9pj'

export const PUERTO = process.env.PORT || 3000
