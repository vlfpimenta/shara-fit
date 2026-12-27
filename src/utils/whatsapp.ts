/**
 * Utilitário seguro para abertura de conversa no WhatsApp em 1 toque.
 */

export function limparTelefoneBrasil(contato?: string): string | null {
  if (!contato) return null;
  const digitos = contato.replace(/\D/g, '');
  if (digitos.length < 10 || digitos.length > 15) return null;
  if (digitos.length === 10 || digitos.length === 11) {
    return `55${digitos}`;
  }
  return digitos;
}

export function montarLinkWhatsApp(contato?: string, mensagem?: string): string | null {
  const numero = limparTelefoneBrasil(contato);
  if (!numero) return null;
  const base = `https://wa.me/${numero}`;
  if (!mensagem || !mensagem.trim()) return base;
  return `${base}?text=${encodeURIComponent(mensagem.trim())}`;
}
