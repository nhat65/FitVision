export enum UploadFolder {
  USER = 'user',
  VIDEOS='videos'
}

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
export const ALLOWED_VIDEO_TYPES = [
        'video/mp4',        // .mp4 — phổ biến nhất hiện nay
        'video/quicktime',  // .mov
        'video/x-msvideo',  // .avi
        'video/x-matroska', // .mkv
        'video/webm',       // .webm
        'video/mpeg',       // .mpeg, .mpg
        'video/3gpp',       // .3gp
        'video/x-flv',      // .flv (ít dùng hơn)
      ];