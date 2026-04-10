import * as htmlToImage from 'html-to-image';

export const exportarCartel = async () => {
  const elemento = document.getElementById('cartel-canvas');
  if (!elemento) return;

  // Quitamos temporalmente la UI de adorno para la foto
  const overlay = elemento.querySelector('.canvas-border-overlay') as HTMLElement | null;
  const originalShadow = elemento.style.boxShadow;
  const originalBorderRadius = elemento.style.borderRadius;
  
  if (overlay) overlay.style.display = 'none';
  elemento.classList.remove('shadow-xl', 'shadow-slate-300/70', 'overflow-hidden');
  elemento.style.boxShadow = 'none';
  elemento.style.borderRadius = '0';

  try {
    // Al usar html-to-image (basado en SVG puro) evitamos por completo los 
    // fallos de html2canvas con el desplazamiento de texto y los saltos de línea flexbox
    const dataUrl = await htmlToImage.toPng(elemento, {
      pixelRatio: 4, // Escala equivalente a 300dpi (877x4 = ~3508px)
      width: 877,
      height: 620,
      style: {
        transform: 'none',
        margin: '0',
        padding: '0',
        borderRadius: '0', // Evitar cortes de borde raros en exportación
      }
    });

    const link = document.createElement('a');
    link.download = `cartel-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  } catch (err) {
    console.error('Error exportando cartel:', err);
  } finally {
    // Restaurar los estilos originales del UI 
    if (overlay) overlay.style.display = 'block';
    elemento.classList.add('shadow-xl', 'shadow-slate-300/70', 'overflow-hidden');
    elemento.style.boxShadow = originalShadow;
    elemento.style.borderRadius = originalBorderRadius;
  }
};
