import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { MAX_FILE_SIZE } from 'src/constants/upload.constants'; 

export function UploadVideoInterceptor(
  fieldName: string,
  folderPath: string = 'videos',
) {
  return FileInterceptor(fieldName, {
    storage: diskStorage({
      destination: (req, file, callback) => {
        const dynamicPath = `./public/uploads/${folderPath}/`;

        const fs = require('fs');
        if (!fs.existsSync(dynamicPath)) {
          fs.mkdirSync(dynamicPath, { recursive: true });
        }

        callback(null, dynamicPath);
      },
      filename: (req, file, callback) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname).toLowerCase();
        callback(null, `${fieldName}-${uniqueSuffix}${ext}`);
      },
    }),
    limits: { fileSize: MAX_FILE_SIZE }, 
    //          hoặc định nghĩa const MAX_VIDEO_SIZE = 500 * 1024 * 1024;
    fileFilter: (req, file, callback) => {
      // Danh sách MIME type video phổ biến (có thể mở rộng)
      const allowedMimeTypes = [
        'video/mp4',        // .mp4 — phổ biến nhất hiện nay
        'video/quicktime',  // .mov
        'video/x-msvideo',  // .avi
        'video/x-matroska', // .mkv
        'video/webm',       // .webm
        'video/mpeg',       // .mpeg, .mpg
        'video/3gpp',       // .3gp
        'video/x-flv',      // .flv (ít dùng hơn)
      ];

      if (!allowedMimeTypes.includes(file.mimetype)) {
        return callback(
          new Error(
            'Invalid file type! Only video files are allowed (mp4, mov, webm, mkv, avi, ...)'
          ),
          false
        );
      }

      callback(null, true);
    },
  });
}