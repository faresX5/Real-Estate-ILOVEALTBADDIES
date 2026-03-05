/**
 * DataCompressor - ضاغط البيانات
 * يقلل حجم البيانات المرسلة للـ AI بنسبة 60-70%
 */

import { Property, Location, Specifications } from './SmartDatabaseFilter';
import { logger } from '../../utils/logger';

export interface CompactProperty {
  id: string;
  title: string;
  price: number;
  location: string;
  specs: string;
  features: string;
}

export class DataCompressor {
  /**
   * ضغط قائمة العقارات
   */
  compress(properties: Property[]): CompactProperty[] {
    const originalSize = this.calculateSize(properties);
    
    const compressed = properties.map(p => ({
      id: p.id,
      title: p.title,
      price: p.price,
      location: this.compressLocation(p.location),
      specs: this.compressSpecs(p.specifications),
      features: this.compressFeatures(p.features)
    }));

    const compressedSize = this.calculateSize(compressed);
    const savings = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);

    logger.info(`📦 ضغط البيانات: ${originalSize} → ${compressedSize} حرف (توفير ${savings}%)`);

    return compressed;
  }

  /**
   * ضغط معلومات الموقع
   */
  private compressLocation(location: Location): string {
    return `${location.area}، ${location.city}`;
  }

  /**
   * ضغط المواصفات
   */
  private compressSpecs(specs: Specifications): string {
    const parts: string[] = [];

    if (specs.bedrooms) {
      parts.push(`${specs.bedrooms}غ`);
    }

    if (specs.bathrooms) {
      parts.push(`${specs.bathrooms}ح`);
    }

    if (specs.area) {
      parts.push(`${specs.area}م²`);
    }

    if (specs.furnished) {
      parts.push('مفروش');
    }

    if (specs.floor) {
      parts.push(`ط${specs.floor}`);
    }

    return parts.join('، ');
  }

  /**
   * ضغط المميزات (أول 3 فقط)
   */
  private compressFeatures(features: string[]): string {
    return features.slice(0, 3).join('، ');
  }

  /**
   * حساب حجم البيانات بالأحرف
   */
  private calculateSize(data: any): number {
    return JSON.stringify(data).length;
  }

  /**
   * إحصائيات الضغط
   */
  getCompressionStats(original: Property[], compressed: CompactProperty[]): {
    originalSize: number;
    compressedSize: number;
    savingsPercent: number;
    savingsBytes: number;
  } {
    const originalSize = this.calculateSize(original);
    const compressedSize = this.calculateSize(compressed);
    const savingsBytes = originalSize - compressedSize;
    const savingsPercent = (savingsBytes / originalSize) * 100;

    return {
      originalSize,
      compressedSize,
      savingsPercent: parseFloat(savingsPercent.toFixed(1)),
      savingsBytes
    };
  }

  /**
   * مثال على التحويل
   */
  getCompressionExample(property: Property): {
    before: string;
    after: string;
    savings: string;
  } {
    const before = JSON.stringify(property, null, 2);
    const after = JSON.stringify(this.compress([property])[0], null, 2);
    const beforeSize = before.length;
    const afterSize = after.length;
    const savings = ((beforeSize - afterSize) / beforeSize * 100).toFixed(1);

    return {
      before,
      after,
      savings: `${savings}%`
    };
  }
}
