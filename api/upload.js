import { handleUpload } from '@vercel/blob/client';
import { getBlobToken } from './_lib/templateStorage.js';

export default async function handler(request, response) {
  const token = getBlobToken();

  if (!token) {
    return response.status(400).json({ error: 'Falta token de base de datos.' });
  }

  try {
    const jsonResponse = await handleUpload({
      body: request.body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        return {
          allowedContentTypes: ['application/json'],
          addRandomSuffix: false, // Ensures it over-writes the same file instead of piling up
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        console.log('blob upload completed', blob.url);
      },
      token
    });

    return response.status(200).json(jsonResponse);
  } catch (error) {
    return response.status(400).json({ error: error.message });
  }
}
