/**
 * نماذج البيانات الأساسية لنظام العقارات
 * تحتوي على جميع الواجهات والأنواع المطلوبة للخدمات الأربع:
 * 1. خدمة إدارة العقارات
 * 2. خدمة الذكاء الاصطناعي
 * 3. خدمة الحجز والواتساب
 * 4. خدمة الإحصائيات
 */

// ================================
// التعدادات الأساسية (Enums)
// ================================

/**
 * أنواع العقارات المدعومة في النظام
 */
export enum PropertyType {
  APARTMENT = 'apartment', // شقة
  VILLA = 'villa',         // فيلا
  OFFICE = 'office',       // مكتب
  SHOP = 'shop',           // محل تجاري
  WAREHOUSE = 'warehouse', // مستودع
  LAND = 'land'            // أرض
}

/**
 * حالات العقار
 */
export enum PropertyStatus {
  ACTIVE = 'active',     // نشط ومتاح
  SOLD = 'sold',         // تم البيع
  RENTED = 'rented',     // تم الإيجار
  PENDING = 'pending',   // في انتظار المراجعة
  INACTIVE = 'inactive'  // غير نشط
}

/**
 * نوع الإعلان - بيع أو إيجار
 */
export enum ListingType {
  SALE = 'sale', // للبيع
  RENT = 'rent'  // للإيجار
}

/**
 * أنواع الحجز المختلفة
 */
export enum BookingType {
  VIEWING = 'viewing',   // طلب زيارة
  INQUIRY = 'inquiry',   // استفسار
  PURCHASE = 'purchase', // طلب شراء
  RENT = 'rent'          // طلب إيجار
}

/**
 * حالات الحجز
 */
export enum BookingStatus {
  PENDING = 'pending',     // في الانتظار
  CONFIRMED = 'confirmed', // مؤكد
  COMPLETED = 'completed', // مكتمل
  CANCELLED = 'cancelled'  // ملغي
}

// ================================
// الواجهات الأساسية للعقار
// ================================

/**
 * معلومات الموقع الجغرافي
 */
export interface Location {
  area: string;  // المنطقة (مثل: الملقا، النرجس)
  city: string;  // المدينة (مثل: الرياض، جدة)
  coordinates: {
    latitude: number;  // خط العرض
    longitude: number; // خط الطول
  };
}

/**
 * مواصفات العقار التقنية
 */
export interface PropertySpecifications {
  bedrooms: number;           // عدد غرف النوم
  bathrooms: number;          // عدد دورات المياه
  area: number;               // المساحة بالمتر المربع
  propertyType: PropertyType; // نوع العقار
  furnished: boolean;         // مفروش أم لا
}

/**
 * معلومات الاتصال بالوكيل
 */
export interface ContactInfo {
  agentName: string;   // اسم الوكيل
  phoneNumber: string; // رقم الهاتف
  email: string;       // البريد الإلكتروني
}

/**
 * تفاصيل الإيجار (للعقارات المؤجرة فقط)
 */
export interface RentDetails {
  monthlyRent: number;      // الإيجار الشهري
  minRentalPeriod: number;  // أقل مدة للإيجار بالأشهر
  deposit?: number;         // مبلغ التأمين (اختياري)
}

/**
 * نموذج العقار الرئيسي
 * يدعم كلاً من البيع والإيجار مع مرونة في الحقول المطلوبة
 */
export interface Property {
  id: string;                              // معرف فريد للعقار
  title: string;                           // عنوان العقار
  description: string;                     // وصف مفصل
  listingType: ListingType;                // نوع الإعلان (بيع/إيجار)
  price?: number;                          // السعر (اختياري)
  currency?: string;                       // العملة (اختياري)
  rentDetails?: RentDetails;               // تفاصيل الإيجار (للعقارات المؤجرة)
  location?: Location;                     // الموقع (اختياري)
  specifications?: PropertySpecifications; // المواصفات (اختياري)
  images?: PropertyImageData[];            // الصور (اختياري)
  features?: string[];                     // المميزات (اختياري)
  contactInfo?: ContactInfo;               // معلومات الاتصال (اختياري)
  status: PropertyStatus;                  // حالة العقار
  createdAt: Date;                         // تاريخ الإنشاء
  updatedAt: Date;                         // تاريخ آخر تحديث
}

// ================================
// نماذج الحجز والعملاء
// ================================

/**
 * معلومات العميل
 */
export interface CustomerInfo {
  name: string;         // اسم العميل
  phoneNumber: string;  // رقم الهاتف
  email?: string;       // البريد الإلكتروني (اختياري)
}

/**
 * نموذج الحجز
 */
export interface Booking {
  id: string;                      // معرف فريد للحجز
  propertyId: string;              // معرف العقار
  customerInfo: CustomerInfo;      // معلومات العميل
  bookingType: BookingType;        // نوع الحجز
  preferredDate?: Date;            // التاريخ المفضل (اختياري)
  message?: string;                // رسالة إضافية (اختياري)
  status: BookingStatus;           // حالة الحجز
  whatsappLinkGenerated: boolean;  // هل تم إنشاء رابط الواتساب
  createdAt: Date;                 // تاريخ الإنشاء
}

// ================================
// أنواع الطلبات والاستجابات
// ================================

/**
 * طلب إنشاء عقار جديد
 */
export interface CreatePropertyRequest {
  title: string;                           // عنوان العقار (مطلوب)
  description: string;                     // الوصف (مطلوب)
  listingType: ListingType;                // نوع الإعلان (مطلوب)
  price?: number;                          // السعر (اختياري)
  currency?: string;                       // العملة (اختياري)
  rentDetails?: RentDetails;               // تفاصيل الإيجار (اختياري)
  location?: Location;                     // الموقع (اختياري)
  specifications?: PropertySpecifications; // المواصفات (اختياري)
  features?: string[];                     // المميزات (اختياري)
  contactInfo?: ContactInfo;               // معلومات الاتصال (اختياري)
}

/**
 * طلب تحديث عقار موجود
 */
export interface UpdatePropertyRequest {
  title?: string;                             // عنوان العقار
  description?: string;                       // الوصف
  listingType?: ListingType;                  // نوع الإعلان
  price?: number;                             // السعر
  currency?: string;                          // العملة
  rentDetails?: Partial<RentDetails>;         // تفاصيل الإيجار
  location?: Partial<Location>;               // الموقع
  specifications?: Partial<PropertySpecifications>; // المواصفات
  features?: string[];                        // المميزات
  contactInfo?: Partial<ContactInfo>;         // معلومات الاتصال
  status?: PropertyStatus;                    // حالة العقار
}

/**
 * طلب حجز عقار
 */
export interface BookingRequest {
  propertyId: string;           // معرف العقار (مطلوب)
  customerInfo: CustomerInfo;   // معلومات العميل (مطلوب)
  bookingType: BookingType;     // نوع الحجز (مطلوب)
  preferredDate?: Date;         // التاريخ المفضل (اختياري)
  message?: string;             // رسالة إضافية (اختياري)
}

/**
 * نتيجة عملية الحجز
 */
export interface BookingResult {
  success: boolean;      // نجح الحجز أم لا
  booking?: Booking;     // بيانات الحجز (في حالة النجاح)
  whatsappLink?: string; // رابط الواتساب (في حالة النجاح)
  error?: string;        // رسالة الخطأ (في حالة الفشل)
}

// ================================
// أنواع البحث والفلترة
// ================================

/**
 * فلاتر البحث في العقارات
 */
export interface PropertyFilters {
  listingType?: ListingType;    // نوع الإعلان (بيع/إيجار)
  priceRange?: {                // نطاق السعر (للبيع)
    min?: number;
    max?: number;
  };
  rentRange?: {                 // نطاق الإيجار الشهري
    min?: number;
    max?: number;
  };
  location?: {                  // فلتر الموقع
    city?: string;              // المدينة
    area?: string;              // المنطقة
  };
  propertyType?: PropertyType;  // نوع العقار
  bedrooms?: {                  // عدد غرف النوم
    min?: number;
    max?: number;
  };
  bathrooms?: {                 // عدد دورات المياه
    min?: number;
    max?: number;
  };
  area?: {                      // المساحة بالمتر المربع
    min?: number;
    max?: number;
  };
  furnished?: boolean;          // مفروش أم لا
  status?: PropertyStatus;      // حالة العقار
  minRentalPeriod?: number;     // أقل مدة إيجار (للعقارات المؤجرة)
}

/**
 * معايير البحث المتقدم
 */
export interface SearchCriteria extends PropertyFilters {
  maxResults?: number;                           // الحد الأقصى للنتائج
  sortBy?: 'price' | 'area' | 'createdAt';      // ترتيب النتائج حسب
  sortOrder?: 'asc' | 'desc';                   // اتجاه الترتيب
}

// ================================
// أنواع الذكاء الاصطناعي والتحليلات
// ================================

/**
 * معايير المستخدم للبحث الذكي
 */
export interface UserCriteria {
  budget?: number;              // الميزانية المتاحة
  preferredAreas?: string[];    // المناطق المفضلة
  familySize?: number;          // حجم العائلة
  workLocation?: {              // موقع العمل
    latitude: number;
    longitude: number;
  };
  preferences?: string[];       // التفضيلات الإضافية
}

/**
 * اقتراح عقار من الذكاء الاصطناعي
 */
export interface PropertySuggestion {
  property: Property;    // بيانات العقار
  matchScore: number;    // درجة التطابق (0-100)
  reasons: string[];     // أسباب الاقتراح
}

/**
 * ملف المستخدم الشخصي
 */
export interface UserProfile {
  userId: string;                    // معرف المستخدم
  preferences: UserCriteria;         // التفضيلات
  searchHistory: SearchCriteria[];   // تاريخ البحث
  viewedProperties: string[];        // العقارات التي تم عرضها
  createdAt: Date;                   // تاريخ الإنشاء
  updatedAt: Date;                   // تاريخ آخر تحديث
}

/**
 * نطاق الأسعار المتوقع
 */
export interface PriceRange {
  min: number;         // أقل سعر متوقع
  max: number;         // أعلى سعر متوقع
  average: number;     // متوسط السعر
  confidence: number;  // مستوى الثقة في التوقع (0-1)
}

// ================================
// أنواع الإحصائيات والتحليلات
// ================================

/**
 * إحصائيات العقارات الشاملة
 */
export interface PropertyStatistics {
  totalProperties: number;              // إجمالي عدد العقارات
  totalVisits: number;                  // إجمالي الزيارات
  totalBookings: number;                // إجمالي الحجوزات
  popularProperties: Array<{            // العقارات الأكثر طلباً
    property: Property;
    popularity: number;
  }>;
  popularAreas: AreaPopularity[];       // المناطق الأكثر طلباً
  conversionRate: number;               // معدل التحويل من زيارة إلى حجز
  period: TimePeriod;                   // الفترة الزمنية للإحصائية
}

/**
 * شعبية المناطق
 */
export interface AreaPopularity {
  name: string;          // اسم المنطقة
  visits: number;        // عدد الزيارات
  bookings: number;      // عدد الحجوزات
  averagePrice: number;  // متوسط السعر في المنطقة
}

/**
 * تحليلات الزوار
 */
export interface VisitorAnalytics {
  totalVisitors: number;           // إجمالي الزوار
  uniqueVisitors: number;          // الزوار الفريدون
  pageViews: number;               // مشاهدات الصفحات
  averageSessionDuration: number;  // متوسط مدة الجلسة (بالثواني)
  bounceRate: number;              // معدل الارتداد (0-1)
}

/**
 * اتجاهات الحجز
 */
export interface BookingTrends {
  totalBookings: number;                           // إجمالي الحجوزات
  bookingsByType: Record<BookingType, number>;     // الحجوزات حسب النوع
  bookingsByStatus: Record<BookingStatus, number>; // الحجوزات حسب الحالة
  monthlyTrends: Array<{                           // الاتجاهات الشهرية
    month: string;
    bookings: number;
  }>;
}

/**
 * فترة زمنية للتقارير
 */
export interface TimePeriod {
  start: Date;  // تاريخ البداية
  end: Date;    // تاريخ النهاية
}

/**
 * تقرير تحليلي شامل
 */
export interface AnalyticsReport {
  propertyStats: PropertyStatistics;  // إحصائيات العقارات
  visitorAnalytics: VisitorAnalytics; // تحليلات الزوار
  bookingTrends: BookingTrends;       // اتجاهات الحجز
  generatedAt: Date;                  // تاريخ إنشاء التقرير
}

// ================================
// أنواع الصور والملفات
// ================================

/**
 * نتيجة رفع الصورة
 */
export interface ImageUploadResult {
  success: boolean;      // نجح الرفع أم لا
  url?: string;          // رابط الصورة الأساسي
  publicId?: string;     // معرف الصورة العام
  secureUrl?: string;    // رابط آمن للصورة
  thumbnailUrl?: string; // رابط الصورة المصغرة
  mediumUrl?: string;    // رابط الصورة المتوسطة
  largeUrl?: string;     // رابط الصورة الكبيرة
  error?: string;        // رسالة الخطأ (في حالة الفشل)
}

/**
 * بيانات صورة العقار
 */
export interface PropertyImageData {
  url: string;          // رابط الصورة الأساسي
  publicId: string;     // معرف الصورة العام
  thumbnailUrl: string; // رابط الصورة المصغرة
  mediumUrl: string;    // رابط الصورة المتوسطة
  largeUrl: string;     // رابط الصورة الكبيرة
  uploadedAt: Date;     // تاريخ الرفع
}

/**
 * خيارات معالجة الصور
 */
export interface ImageProcessingOptions {
  width?: number;                                           // العرض بالبكسل
  height?: number;                                          // الارتفاع بالبكسل
  quality?: number;                                         // جودة الصورة (1-100)
  format?: 'jpeg' | 'png' | 'webp';                       // تنسيق الصورة
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside'; // طريقة التحجيم
}

/**
 * نتيجة التحقق من صحة الصورة
 */
export interface ImageValidationResult {
  isValid: boolean;     // صالحة أم لا
  metadata?: {          // معلومات إضافية (في حالة الصحة)
    width?: number;     // العرض
    height?: number;    // الارتفاع
    format?: string;    // التنسيق
    size?: number;      // الحجم بالبايت
  };
  error?: string;       // رسالة الخطأ (في حالة عدم الصحة)
}

// ================================
// أنواع استجابات الـ API
// ================================

/**
 * استجابة API عامة
 */
export interface ApiResponse<T = any> {
  success: boolean;  // نجحت العملية أم لا
  data?: T;          // البيانات المرجعة (في حالة النجاح)
  error?: string;    // رسالة الخطأ (في حالة الفشل)
  message?: string;  // رسالة إضافية
  timestamp: string; // وقت الاستجابة
}

/**
 * استجابة مع ترقيم الصفحات
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;      // رقم الصفحة الحالية
    limit: number;     // عدد العناصر في الصفحة
    total: number;     // إجمالي عدد العناصر
    totalPages: number; // إجمالي عدد الصفحات
  };
}

// ================================
// نماذج إضافية للخدمات
// ================================

/**
 * نموذج لتتبع زيارات العقارات
 */
export interface PropertyVisit {
  id: string;           // معرف الزيارة
  propertyId: string;   // معرف العقار
  visitorId?: string;   // معرف الزائر (اختياري)
  ipAddress: string;    // عنوان IP
  userAgent?: string;   // معلومات المتصفح
  referrer?: string;    // المصدر المرجعي
  visitedAt: Date;      // وقت الزيارة
  sessionDuration?: number; // مدة الجلسة بالثواني
}

/**
 * نموذج لتسجيل الأنشطة
 */
export interface ActivityLog {
  id: string;              // معرف النشاط
  entityType: string;      // نوع الكيان (property, booking, user)
  entityId: string;        // معرف الكيان
  action: string;          // نوع العملية (create, update, delete, view)
  userId?: string;         // معرف المستخدم (اختياري)
  details?: Record<string, any>; // تفاصيل إضافية
  timestamp: Date;         // وقت النشاط
}

/**
 * نموذج إعدادات النظام
 */
export interface SystemSettings {
  id: string;                    // معرف الإعدادات
  whatsappSettings: {            // إعدادات الواتساب
    defaultPhoneNumber: string;  // رقم الهاتف الافتراضي
    messageTemplate: string;     // قالب الرسالة
    businessName: string;        // اسم الشركة
  };
  aiSettings: {                  // إعدادات الذكاء الاصطناعي
    deepseekApiKey: string;      // مفتاح DeepSeek API
    maxSuggestions: number;      // الحد الأقصى للاقتراحات
    confidenceThreshold: number; // حد الثقة المطلوب
  };
  imageSettings: {               // إعدادات الصور
    maxFileSize: number;         // الحد الأقصى لحجم الملف (بالبايت)
    allowedFormats: string[];    // التنسيقات المسموحة
    compressionQuality: number;  // جودة الضغط
  };
  updatedAt: Date;               // تاريخ آخر تحديث
}

/**
 * نموذج للإشعارات
 */
export interface Notification {
  id: string;           // معرف الإشعار
  type: 'info' | 'warning' | 'error' | 'success'; // نوع الإشعار
  title: string;        // عنوان الإشعار
  message: string;      // محتوى الإشعار
  userId?: string;      // معرف المستخدم المستهدف (اختياري)
  isRead: boolean;      // هل تم قراءة الإشعار
  createdAt: Date;      // تاريخ الإنشاء
  expiresAt?: Date;     // تاريخ انتهاء الصلاحية (اختياري)
}

// ================================
// Export Admin Types
// ================================

export * from './admin';
