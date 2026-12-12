import { formatActivationCode, isCompleteActivationCode } from './activation-code';

describe('formatActivationCode', () => {
  it('agrupa el código en bloques de cuatro caracteres', () => {
    expect(formatActivationCode('abcd')).toBe('ABCD');
    expect(formatActivationCode('abcdefgh')).toBe('ABCD-EFGH');
    expect(formatActivationCode('abcd-efgh-jkmn')).toBe('ABCD-EFGH-JKMN');
  });

  it('descarta caracteres no alfanuméricos y limita a 12 caracteres', () => {
    expect(formatActivationCode('ab cd!ef@gh#jk mn xyz')).toBe('ABCD-EFGH-JKMN');
  });

  it('devuelve cadena vacía cuando no hay caracteres válidos', () => {
    expect(formatActivationCode('----')).toBe('');
  });
});

describe('isCompleteActivationCode', () => {
  it('acepta un código de 12 caracteres con o sin guiones', () => {
    expect(isCompleteActivationCode('ABCD-EFGH-JKMN')).toBe(true);
    expect(isCompleteActivationCode('ABCDEFGHJKMN')).toBe(true);
  });

  it('rechaza códigos incompletos', () => {
    expect(isCompleteActivationCode('ABCD-EFGH')).toBe(false);
    expect(isCompleteActivationCode('')).toBe(false);
  });
});
