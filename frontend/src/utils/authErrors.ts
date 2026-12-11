export const MENSAJE_SIN_CONFIGURACION =
  'Supabase no está configurado. Revisa frontend/.env.local.';

const MENSAJES: Record<string, string> = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Debes confirmar tu correo antes de iniciar sesión.',
  'User already registered': 'Ya existe una cuenta con ese correo.',
  'Failed to fetch': 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.',
  'Password should be at least 8 characters.': 'La contraseña debe tener al menos 8 caracteres.',
};

export function traducirErrorAuth(message: string): string {
  if (/security purposes|rate limit|too many/i.test(message)) {
    return 'Espera un momento antes de volver a intentarlo.';
  }
  if (/email.*invalid/i.test(message)) {
    return 'El correo no es válido para registrarse. Usa una dirección real.';
  }
  return MENSAJES[message] ?? 'No fue posible completar la operación. Intenta de nuevo.';
}
