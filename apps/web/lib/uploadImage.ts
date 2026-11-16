import { fetchApi } from './api';

export interface ImageUploadProgressCallback {
  (percent: number): void;
}

export interface ImageUploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

interface ImageSignatureResponse {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
}

async function getImageSignature(folder = 'programs') {
  return fetchApi<ImageSignatureResponse>('/uploads/image-signature', {
    method: 'POST',
    body: JSON.stringify({ folder }),
  });
}

export function uploadImageToCloudinary(
  file: File,
  onProgress?: ImageUploadProgressCallback,
  folder = 'programs',
): Promise<ImageUploadResult> {
  return new Promise(async (resolve, reject) => {
    try {
      const { signature, timestamp, apiKey, cloudName, folder: signedFolder } =
        await getImageSignature(folder);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', timestamp.toString());
      formData.append('signature', signature);
      formData.append('folder', signedFolder);

      const xhr = new XMLHttpRequest();
      xhr.open(
        'POST',
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      );

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const result = JSON.parse(xhr.responseText);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        } else {
          reject(new Error(`Upload ảnh thất bại: ${xhr.responseText}`));
        }
      };

      xhr.onerror = () => reject(new Error('Lỗi kết nối khi upload ảnh'));

      xhr.send(formData);
    } catch (err) {
      reject(err);
    }
  });
}
