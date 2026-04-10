# Generador de Carteles Inmobiliarios

Aplicación web SPA para crear carteles de escaparate en formato A4 horizontal con calidad de impresión 300dpi.

Stack:
- React + Vite + TypeScript
- Tailwind CSS
- Zustand
- html2canvas
- Backend API para plantilla (`/api/template`)
- Persistencia local (`localStorage`) + remota (Vercel Blob)

## Ejecutar en local

Con las dependencias ya instaladas, arranca con un solo comando:

```bash
npm run start
```

## Rutas

- `/` vista para la inmobiliaria
- `/admin` editor de plantilla (password: `admin1234`)
- `/api/template` backend para guardar/cargar la plantilla

## Persistencia Entre Redes (Vercel)

Para que la plantilla sea compartida entre redes/equipos, despliega en Vercel y configura:

1. Crea un store de Vercel Blob en tu proyecto.
2. Añade la variable de entorno `BLOB_READ_WRITE_TOKEN` en Vercel.
3. Redeploy.

Con eso, al guardar en `/admin`, la plantilla se persiste en backend y estará disponible para clientes en otras redes.

Si el backend no está disponible, la app sigue funcionando con cache local del navegador.

## Flujo rápido

1. Entra en `/admin` y sube la imagen base.
2. Crea áreas editables con click + arrastre.
3. Define propiedades de cada campo y guarda la plantilla.
4. Ve a `/`, completa los datos de una propiedad y descarga el cartel final.

## Notas de impresión

- Vista fija del cartel: `877x620` px.
- Exportación con `scale:4` para obtener `3508x2480` px (300dpi exactos).
- El JPG final puede pesar entre 8MB y 20MB.
