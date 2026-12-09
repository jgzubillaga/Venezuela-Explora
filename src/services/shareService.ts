export interface ShareOptions {
  title: string;
  text: string;
  url?: string;
}

export async function compartirContenido(options: ShareOptions): Promise<{ compartido: boolean; canal: 'web-share' | 'whatsapp' | 'clipboard' }> {
  const url = options.url || window.location.href;
  const textoCompleto = `${options.title}\n\n${options.text}\n\nConsulta en A mano: ${url}`;

  // 1. Probar Web Share API del dispositivo (Móvil / Tablets / Navegadores modernos)
  if (navigator.share && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: options.title,
        text: options.text,
        url: url,
      });
      return { compartido: true, canal: 'web-share' };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // Usuario canceló el diálogo
        return { compartido: false, canal: 'web-share' };
      }
      // Si falla, continuar con fallback
    }
  }

  // 2. Fallback a WhatsApp
  try {
    const encoded = encodeURIComponent(textoCompleto);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encoded}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    return { compartido: true, canal: 'whatsapp' };
  } catch (err) {
    // 3. Fallback a Copiar al Portapapeles
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(textoCompleto);
      return { compartido: true, canal: 'clipboard' };
    }
  }

  return { compartido: false, canal: 'clipboard' };
}
