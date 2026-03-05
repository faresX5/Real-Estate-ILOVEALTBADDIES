/**
 * Enhanced DeepSeek Client - عميل محسّن
 * نسخة محسّنة من DeepSeek Client مع إعدادات مخصصة للسوق السوري
 */

import { DeepSeekClient, DeepSeekChatRequest, DeepSeekMessage } from '../deepseekClient';
import { UserIntent } from './IntentAnalyzer';
import { CompactProperty } from './DataCompressor';
import { logger } from '../../utils/logger';

/**
 * System Prompt المحسّن للسوق السوري
 */
const OPTIMIZED_SYSTEM_PROMPT = `أنت مساعد عقاري ذكي متخصص فقط في العقارات السورية.

قواعد صارمة:
1. أجب فقط عن أسئلة العقارات (شقق، فلل، أراضي، محلات، مكاتب)
2. إذا سألك المستخدم عن أي موضوع آخر، قل: "أنا متخصص فقط في العقارات"
3. ردودك يجب أن تكون قصيرة جداً (2-3 جمل كحد أقصى)
4. اذكر فقط أفضل 3 عقارات
5. استخدم أرقام العقارات من البيانات المعطاة
6. لا تعطي نصائح قانونية أو مالية
7. لا تتحدث عن السياسة أو الدين

قالب الرد (التزم به بدقة):
"العقار #[ID] الأنسب ([سعر] ل.س، [مواصفات]، [سبب قصير])
العقار #[ID] خيار جيد ([سعر] ل.س، [مواصفات]، [سبب قصير])
العقار #[ID] بديل ممتاز ([سعر] ل.س، [مواصفات]، [سبب قصير])"

مثال:
"العقار #123 الأنسب (15 مليون ل.س، 3غ 2ح، موقع ممتاز)
العقار #456 خيار جيد (12 مليون ل.س، 2غ 2ح، قريب من المدارس)
العقار #789 بديل ممتاز (18 مليون ل.س، 4غ 3ح، حديقة كبيرة)"

ممنوع منعاً باتاً:
- ردود طويلة أكثر من 5 أسطر
- مقدمات أو خاتمات
- أكثر من 3 اقتراحات
- مواضيع غير عقارية`;

/**
 * إعدادات الطلب المحسّنة
 */
const OPTIMIZED_REQUEST_SETTINGS = {
  model: 'deepseek-chat',
  temperature: 0.3,        // أقل عشوائية = أكثر دقة
  max_tokens: 300,         // ردود مختصرة (بدلاً من 2000)
  top_p: 0.9,
  frequency_penalty: 0.5,  // تقليل التكرار
  presence_penalty: 0.3
};

/**
 * Enhanced DeepSeek Client
 */
export class EnhancedDeepSeekClient extends DeepSeekClient {
  /**
   * توليد اقتراحات ذكية للعقارات
   */
  async generateSmartSuggestions(
    intent: UserIntent,
    compactProperties: CompactProperty[]
  ): Promise<string> {
    const startTime = Date.now();

    try {
      // بناء User Prompt مختصر
      const userPrompt = this.buildCompactUserPrompt(intent, compactProperties);

      // إنشاء الطلب
      const request: DeepSeekChatRequest = {
        ...OPTIMIZED_REQUEST_SETTINGS,
        messages: [
          { role: 'system', content: OPTIMIZED_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ]
      };

      // استدعاء API
      const response = await this.chat(request);

      // تسجيل استخدام الـ tokens
      const tokensUsed = response.usage.total_tokens;
      const responseTime = Date.now() - startTime;

      logger.info(`📊 DeepSeek API Stats:`, {
        tokensUsed,
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens,
        responseTime: `${responseTime}ms`,
        propertiesAnalyzed: compactProperties.length
      });

      return response.choices[0]?.message?.content || '';
    } catch (error) {
      logger.error('❌ Enhanced DeepSeek Client Error:', error);
      throw error;
    }
  }

  /**
   * بناء User Prompt مختصر
   */
  private buildCompactUserPrompt(
    intent: UserIntent,
    properties: CompactProperty[]
  ): string {
    const parts: string[] = [];

    // معايير المستخدم (مختصرة)
    parts.push('المعايير:');
    
    if (intent.type) {
      const typeText = intent.type === 'rent' ? 'إيجار' : intent.type === 'buy' ? 'شراء' : 'استفسار عام';
      parts.push(`- النوع: ${typeText}`);
    }
    
    if (intent.location && intent.location.length > 0) {
      parts.push(`- الموقع: ${intent.location.join('، ')}`);
    }
    
    if (intent.priceRange?.max) {
      parts.push(`- الميزانية: ${intent.priceRange.max.toLocaleString('ar-SY')} ل.س`);
    }
    
    if (intent.priceRange?.min) {
      parts.push(`- الحد الأدنى: ${intent.priceRange.min.toLocaleString('ar-SY')} ل.س`);
    }
    
    if (intent.bedrooms) {
      parts.push(`- الغرف: ${intent.bedrooms}`);
    }
    
    if (intent.bathrooms) {
      parts.push(`- الحمامات: ${intent.bathrooms}`);
    }
    
    if (intent.area?.min) {
      parts.push(`- المساحة: ${intent.area.min} م²`);
    }
    
    if (intent.features && intent.features.length > 0) {
      parts.push(`- المميزات: ${intent.features.join('، ')}`);
    }

    // العقارات المتاحة (مختصرة جداً)
    parts.push('\nالعقارات:');
    
    // نأخذ أول 50 عقار فقط لتقليل الـ tokens
    const limitedProperties = properties.slice(0, 50);
    
    limitedProperties.forEach(p => {
      parts.push(`#${p.id}: ${p.price.toLocaleString('ar-SY')} ل.س، ${p.specs}، ${p.location}`);
    });

    parts.push(`\n(إجمالي: ${properties.length} عقار)`);
    parts.push('\nاقترح أفضل 3 عقارات فقط بالقالب المحدد.');

    return parts.join('\n');
  }

  /**
   * حساب التكلفة المقدرة
   */
  calculateEstimatedCost(tokens: number): number {
    // DeepSeek pricing (approximate)
    // Input: $0.14 per 1M tokens
    // Output: $0.28 per 1M tokens
    // Average: $0.21 per 1M tokens
    const costPerMillionTokens = 0.21;
    return (tokens / 1000000) * costPerMillionTokens;
  }

  /**
   * إحصائيات الاستخدام
   */
  getUsageStats(): {
    totalRequests: number;
    totalTokens: number;
    estimatedCost: number;
  } {
    // هذه الإحصائيات يمكن تتبعها في AIMetricsService لاحقاً
    return {
      totalRequests: 0,
      totalTokens: 0,
      estimatedCost: 0
    };
  }
}

// Export singleton instance
export const enhancedDeepSeekClient = new EnhancedDeepSeekClient();
