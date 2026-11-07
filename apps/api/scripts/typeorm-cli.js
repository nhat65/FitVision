/**
 * Chạy TypeORM CLI bằng đúng bản `typeorm` mà app API khai báo.
 *
 * Trong monorepo, npm có thể hoist một bản typeorm khác lên node_modules ở root
 * (do @nestjs/typeorm yêu cầu), nên không trỏ cứng vào node_modules/typeorm/cli.js.
 * require() từ file này sẽ ưu tiên apps/api/node_modules trước.
 */
require('typeorm/cli.js');
