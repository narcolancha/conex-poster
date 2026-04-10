export const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }

      reject(new Error('No se pudo leer la imagen.'));
    };

    reader.onerror = () => {
      reject(new Error('No se pudo leer la imagen.'));
    };

    reader.readAsDataURL(file);
  });
};
