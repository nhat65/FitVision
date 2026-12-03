/**
 * Giá mặc định dùng chung cho UI khi chương trình chưa cấu hình giá trong DB.
 * Đơn vị: USD (PayPal là cổng thanh toán hiện tại).
 */
export const AI_MONTHLY_PRICE = 4.99;

/** Gói 3 tháng: quy đổi $3.99/tháng, thu một lần $11.97 (tiết kiệm 20%). */
export const AI_QUARTERLY_MONTHLY_PRICE = 3.99;
export const AI_QUARTERLY_TOTAL_PRICE = 11.97;
export const AI_QUARTERLY_MONTHS = 3;

/** Giá mặc định khi admin bật "trả phí" cho một chương trình. */
export const DEFAULT_PREMIUM_PROGRAM_PRICE = 9.99;
