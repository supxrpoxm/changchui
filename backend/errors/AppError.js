// คลาส Error มาตรฐานสำหรับชั้น Business Logic (Service)
// เพื่อแยกการตัดสินใจกฎธุรกิจออกจากการส่ง HTTP Response ในชั้น Routes
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
