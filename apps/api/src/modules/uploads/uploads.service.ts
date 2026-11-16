import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

interface CloudinaryCredentials {
  apiSecret: string;
  apiKey: string;
  cloudName: string;
}

@Injectable()
export class UploadsService {
  private getCredentials(): CloudinaryCredentials {
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    if (!apiSecret || !apiKey || !cloudName) {
      throw new InternalServerErrorException(
        'Cloudinary credentials are not configured',
      );
    }
    return { apiSecret, apiKey, cloudName };
  }

  getVideoUploadSignature(folder = 'videos') {
    const { apiSecret, apiKey, cloudName } = this.getCredentials();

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

  /** Chữ ký upload ảnh (ảnh bìa chương trình, thumbnail...) */
  getImageUploadSignature(folder = 'programs') {
    const { apiSecret, apiKey, cloudName } = this.getCredentials();

    const timestamp = Math.round(Date.now() / 1000);
    // Chỉ ký timestamp + folder để không phụ thuộc upload preset phía Cloudinary
    const paramsToSign = { timestamp, folder };

    return {
      signature: cloudinary.utils.api_sign_request(paramsToSign, apiSecret),
      timestamp,
      apiKey,
      cloudName,
      folder,
    };
  }
}
