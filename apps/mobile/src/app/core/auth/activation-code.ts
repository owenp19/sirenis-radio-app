/**
 * Normaliza un código de activación mientras el usuario lo escribe.
 *
 * Reglas:
 * - Solo admite letras y números (mayúsculas).
 * - Agrupa en bloques de 4 caracteres separados por guion.
 * - Limita la longitud al código real del backend (12 caracteres).
 */
export function formatActivationCode(raw: string): string {
  const normalized = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);

  return normalized.match(/.{1,4}/g)?.join('-') ?? '';
}

export function isCompleteActivationCode(value: string): boolean {
  return value.replace(/[^A-Z0-9]/g, '').length === 12;
}
