/**
 * Nguồn duy nhất cho toàn bộ enum của ứng dụng.
 * Không định nghĩa lại enum ở entity/DTO/service.
 */

export enum AccountRole {
  ADMIN = 'admin',
  USER = 'user',
}

export enum FitnessLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
}

// Exercise/WorkoutPlan dùng cùng thang độ khó với profile.
export { FitnessLevel as DifficultyLevel };

export enum FitnessGoal {
  WEIGHT_LOSS = 'weight-loss',
  MUSCLE_GAIN = 'muscle-gain',
  ENDURANCE = 'endurance',
  FLEXIBILITY = 'flexibility',
}

export enum DayOfWeek {
  MONDAY = 'Monday',
  TUESDAY = 'Tuesday',
  WEDNESDAY = 'Wednesday',
  THURSDAY = 'Thursday',
  FRIDAY = 'Friday',
  SATURDAY = 'Saturday',
  SUNDAY = 'Sunday',
}

export enum EnrollmentStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DROPPED = 'dropped',
  PAUSED = 'paused',
}

export enum SubscriptionStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
  PENDING = 'pending',
}

export enum PaymentMethod {
  PAYPAL = 'paypal',
  STRIPE = 'stripe',
  CREDIT_CARD = 'credit_card',
  OTHER = 'other',
}

export enum PaymentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum PaymentType {
  AI_MONITORING = 'ai_monitoring',
  COURSE = 'course',
  SUBSCRIPTION = 'subscription',
  OTHER = 'other',
}
