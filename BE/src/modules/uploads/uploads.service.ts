import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class UploadsService {
  getVideoUploadSignature(folder = 'videos') {
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    if (!apiSecret || !apiKey || !cloudName) {
      throw new InternalServerErrorException(
        'Cloudinary credentials are not configured',
      );
    }

    const timestamp = Math.round(Date.now() / 1000);
    const uploadPreset = 'video_upload_signed';
    const paramsToSign = { timestamp, folder, upload_preset: uploadPreset };

    return {
      signature: cloudinary.utils.api_sign_request(paramsToSign, apiSecret),
      timestamp,
      apiKey,
      cloudName,
      folder,
      uploadPreset,
    };
  }
}
