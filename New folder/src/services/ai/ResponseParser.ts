/**
 * Response Parser - محلل الاستجابة
 * يستخرج النتائج من رد الـ AI ويحولها إلى بيانات منظمة
 */

import { Property } from './SmartDatabaseFilter';
import { logger } from '../../utils/logger';

/**
 * اقتراح عقار مع السبب ودرجة التطابق
 */
export interface PropertySuggestion {
  property: Property;
  reason: string;
  matchScore: number;
}

/**
 * Response Parser
 */
export class ResponseParser {
  /**
   * تحليل رد الـ AI واستخراج الاقتراحات
   */
  parse(aiResponse: string, properties: Property[]): PropertySuggestion[] {
    try {
      const suggestions: PropertySuggestion[] = [];
      
      // تقسيم الرد إلى أسطر
      const lines = aiResponse.split('\n').filter(l => l.trim());

      logger.info(`📝 Parsing AI response: ${lines.length} lines`);

      for (let i = 0; i < lines.length && suggestions.length < 3; i++) {
        const line = lines[i];
        if (!line) continue;
        
        const trimmedLine = line.trim();
        
        // استخراج معرف العقار
        const propertyId = this.extractPropertyId(trimmedLine);
        if (!propertyId) continue;

        // البحث عن العقار
        const property = properties.find(p => p.id === propertyId);
        if (!property) {
          logger.warn(`⚠️ Property ${propertyId} not found in available properties`);
          continue;
        }

        // استخراج السبب
        const reason = this.extractReason(trimmedLine);

        // حساب درجة التطابق (الأول = 95، الثاني = 90، الثالث = 85)
        const matchScore = this.calculateMatchScore(suggestions.length);

        suggestions.push({
          property,
          reason,
          matchScore
        });

        logger.info(`✅ Parsed suggestion ${suggestions.length}: ${propertyId} (score: ${matchScore})`);
      }

      if (suggestions.length === 0) {
        logger.warn('⚠️ No valid suggestions found in AI response');
      }

      return suggestions;
    } catch (error) {
      logger.error('❌ Error parsing AI response:', error);
      return [];
    }
  }

  /**
   * استخراج معرف العقار من السطر
   */
  private extractPropertyId(line: string): string | null {
    // البحث عن نمط #prop_xxx أو #xxx
    const match = line.match(/#([a-zA-Z0-9_-]+)/);
    return match && match[1] ? match[1] : null;
  }

  /**
   * استخراج السبب من السطر
   */
  private extractReason(line: string): string {
    // إزالة معرف العقار والحصول على الباقي
    const withoutId = line.replace(/#[a-zA-Z0-9_-]+/, '').trim();
    
    // إزالة "العقار" أو "الأنسب" أو "خيار جيد" من البداية
    const cleaned = withoutId
      .replace(/^(العقار|الأنسب|خيار جيد|بديل ممتاز|خيار مناسب)\s*/i, '')
      .trim();

    return cleaned || withoutId || 'عقار مناسب';
  }

  /**
   * حساب درجة التطابق بناءً على الترتيب
   */
  private calculateMatchScore(position: number): number {
    const scores = [95, 90, 85, 80, 75];
    return scores[position] || 70;
  }

  /**
   * التحقق من صحة الرد
   */
  validateResponse(aiResponse: string): {
    isValid: boolean;
    issues: string[];
  } {
    const issues: string[] = [];

    // التحقق من أن الرد ليس فارغاً
    if (!aiResponse || aiResponse.trim().length === 0) {
      issues.push('الرد فارغ');
    }

    // التحقق من وجود معرفات عقارات
    const propertyIds = aiResponse.match(/#[a-zA-Z0-9_-]+/g);
    if (!propertyIds || propertyIds.length === 0) {
      issues.push('لا يوجد معرفات عقارات في الرد');
    }

    // التحقق من عدد الاقتراحات (يجب أن يكون 1-3)
    if (propertyIds && (propertyIds.length < 1 || propertyIds.length > 3)) {
      issues.push(`عدد الاقتراحات غير صحيح: ${propertyIds.length} (يجب أن يكون 1-3)`);
    }

    // التحقق من طول الرد (يجب أن يكون معقولاً)
    if (aiResponse.length > 1000) {
      issues.push('الرد طويل جداً (أكثر من 1000 حرف)');
    }

    return {
      isValid: issues.length === 0,
      issues
    };
  }

  /**
   * استخراج إحصائيات من الرد
   */
  getResponseStats(aiResponse: string): {
    lineCount: number;
    characterCount: number;
    propertyCount: number;
    avgReasonLength: number;
  } {
    const lines = aiResponse.split('\n').filter(l => l.trim());
    const propertyIds = aiResponse.match(/#[a-zA-Z0-9_-]+/g) || [];
    
    // حساب متوسط طول السبب
    let totalReasonLength = 0;
    lines.forEach(line => {
      const reason = this.extractReason(line);
      if (reason) {
        totalReasonLength += reason.length;
      }
    });
    const avgReasonLength = lines.length > 0 ? Math.round(totalReasonLength / lines.length) : 0;

    return {
      lineCount: lines.length,
      characterCount: aiResponse.length,
      propertyCount: propertyIds.length,
      avgReasonLength
    };
  }
}

// Export singleton instance
export const responseParser = new ResponseParser();
