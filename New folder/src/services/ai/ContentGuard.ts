import { logger } from '../../utils/logger';

/**
 * Content Guard - حارس المحتوى
 * يمنع المستخدمين من الحديث في مواضيع غير عقارية
 */
export class ContentGuard {
  // الكلمات المفتاحية العقارية السورية
  private readonly REAL_ESTATE_KEYWORDS: string[] = [
    // أنواع العقارات
    'عقار', 'شقة', 'فيلا', 'أرض', 'محل', 'مكتب', 'مستودع',
    'بيت', 'دور', 'عمارة', 'استراحة', 'مزرعة', 'قصر', 'شاليه',
    
    // أنواع المعاملات
    'إيجار', 'أجار', 'استئجار', 'شراء', 'بيع', 'ملك', 'تملك',
    'للإيجار', 'للبيع', 'للشراء', 'مستأجر', 'مالك',
    
    // المواصفات
    'غرف', 'غرفة', 'حمام', 'حمامات', 'صالة', 'مطبخ', 'مساحة', 'متر',
    'طابق', 'دور', 'بلكون', 'شرفة',
    
    // المميزات
    'موقف', 'حديقة', 'مصعد', 'أمن', 'مفروش', 'تدفئة', 'تكييف',
    'مسبح', 'جراج', 'مدخل', 'واجهة',
    
    // الموقع
    'موقع', 'منطقة', 'حي', 'شارع', 'قريب', 'بعيد', 'مطل',
    
    // السعر
    'سعر', 'ميزانية', 'ليرة', 'مليون', 'ألف', 'ل.س', 'قسط'
  ];

  // المواضيع المحظورة
  private readonly FORBIDDEN_TOPICS: string[] = [
    'سياسة', 'سياسي', 'حكومة', 'رئيس', 'وزير',
    'دين', 'ديني', 'مذهب', 'طائفة',
    'جنس', 'جنسي', 'إباحي',
    'عنف', 'قتل', 'حرب', 'سلاح',
    'مخدرات', 'مخدر', 'حشيش',
    'قمار', 'مراهنة',
    'برمجة', 'كود', 'بايثون', 'جافا',
    'طبخ', 'وصفة', 'طعام', 'أكل',
    'رياضة', 'كرة', 'مباراة', 'فريق',
    'أخبار', 'خبر', 'جريدة',
    'طقس', 'حرارة', 'مطر', 'شمس',
    'صحة', 'مرض', 'علاج', 'دواء', 'طبيب'
  ];

  /**
   * التحقق من أن الرسالة متعلقة بالعقارات
   */
  isRealEstateRelated(message: string): boolean {
    const lowerMessage = message.toLowerCase().trim();
    
    // رسالة فارغة
    if (!lowerMessage || lowerMessage.length < 3) {
      return false;
    }
    
    // تحقق من وجود كلمات عقارية
    const hasRealEstateKeywords = this.REAL_ESTATE_KEYWORDS.some(
      keyword => lowerMessage.includes(keyword.toLowerCase())
    );
    
    // تحقق من عدم وجود مواضيع محظورة
    const hasForbiddenTopics = this.FORBIDDEN_TOPICS.some(
      topic => lowerMessage.includes(topic.toLowerCase())
    );
    
    // يجب أن تحتوي على كلمات عقارية ولا تحتوي على مواضيع محظورة
    return hasRealEstateKeywords && !hasForbiddenTopics;
  }

  /**
   * الحصول على رسالة التحذير
   */
  getWarningMessage(): string {
    return 'عذراً، أنا مساعد عقاري متخصص. يمكنني مساعدتك فقط في البحث عن العقارات (شقق، فلل، أراضي، محلات). كيف يمكنني مساعدتك في إيجاد العقار المناسب؟';
  }

  /**
   * تسجيل محاولة استخدام غير صحيح
   */
  logInvalidAttempt(userId: string, message: string): void {
    logger.warn('⚠️ Invalid content attempt', {
      userId,
      messageLength: message.length,
      timestamp: new Date().toISOString()
    });
  }
}

// Export singleton instance
export const contentGuard = new ContentGuard();
