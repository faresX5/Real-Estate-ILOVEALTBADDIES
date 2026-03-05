/**
 * SmartDatabaseFilter - الفلترة الذكية من قاعدة البيانات
 * يجلب كل العقارات المطابقة للمعايير المستخرجة من نية المستخدم
 */

import { db } from '../../config/firebase';
import { UserIntent } from './IntentAnalyzer';
import { logger } from '../../utils/logger';

// Property interfaces (matching the database schema)
export interface Location {
  area: string;
  city: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

export interface Specifications {
  bedrooms: number;
  bathrooms: number;
  area: number;
  propertyType: string;
  furnished?: boolean;
  floor?: number;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  listingType: 'rent' | 'sale';
  status: string;
  location: Location;
  specifications: Specifications;
  features: string[];
  images: string[];
  contactInfo: any;
  createdAt: Date;
  updatedAt: Date;
}

export class SmartDatabaseFilter {
  /**
   * جلب كل العقارات المطابقة للمعايير
   */
  async getRelevantProperties(intent: UserIntent): Promise<Property[]> {
    try {
      logger.info('🔍 بدء الفلترة الذكية', { intent });

      // بناء الاستعلام الأساسي
      let query = db.collection('properties').where('status', '==', 'ACTIVE');

      // فلتر حسب النوع (إيجار/شراء)
      if (intent.type === 'rent') {
        query = query.where('listingType', '==', 'rent');
      } else if (intent.type === 'buy') {
        query = query.where('listingType', '==', 'sale');
      }

      // فلتر حسب نوع العقار
      if (intent.propertyType) {
        query = query.where('specifications.propertyType', '==', intent.propertyType);
      }

      // فلتر حسب السعر (مع هامش 10%)
      if (intent.priceRange?.min) {
        query = query.where('price', '>=', intent.priceRange.min);
      }
      if (intent.priceRange?.max) {
        const maxWithMargin = intent.priceRange.max * 1.1; // هامش 10%
        query = query.where('price', '<=', maxWithMargin);
      }

      // جلب النتائج من Firestore
      const snapshot = await query.get();
      let properties = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Property));

      logger.info(`📊 تم جلب ${properties.length} عقار من قاعدة البيانات`);

      // فلترة إضافية في الذاكرة (للمعايير المعقدة)
      properties = this.filterInMemory(properties, intent);

      logger.info(`✅ النتيجة النهائية: ${properties.length} عقار بعد الفلترة`);

      return properties;
    } catch (error) {
      logger.error('❌ خطأ في الفلترة الذكية', { error });
      throw error;
    }
  }

  /**
   * فلترة إضافية في الذاكرة للمعايير المعقدة
   */
  private filterInMemory(properties: Property[], intent: UserIntent): Property[] {
    let filtered = properties;

    // فلتر حسب الموقع
    if (intent.location && intent.location.length > 0) {
      filtered = filtered.filter(p =>
        intent.location!.some(loc =>
          p.location.area.includes(loc) ||
          p.location.city.includes(loc)
        )
      );
      logger.info(`📍 بعد فلترة الموقع: ${filtered.length} عقار`);
    }

    // فلتر حسب عدد الغرف (±1)
    if (intent.bedrooms) {
      filtered = filtered.filter(p =>
        p.specifications.bedrooms >= intent.bedrooms! - 1 &&
        p.specifications.bedrooms <= intent.bedrooms! + 1
      );
      logger.info(`🛏️ بعد فلترة الغرف: ${filtered.length} عقار`);
    }

    // فلتر حسب عدد الحمامات
    if (intent.bathrooms) {
      filtered = filtered.filter(p =>
        p.specifications.bathrooms >= intent.bathrooms! - 1 &&
        p.specifications.bathrooms <= intent.bathrooms! + 1
      );
      logger.info(`🚿 بعد فلترة الحمامات: ${filtered.length} عقار`);
    }

    // فلتر حسب المساحة
    if (intent.area?.min) {
      filtered = filtered.filter(p =>
        p.specifications.area >= intent.area!.min! * 0.9 && // هامش 10%
        p.specifications.area <= intent.area!.min! * 1.1
      );
      logger.info(`📏 بعد فلترة المساحة: ${filtered.length} عقار`);
    }

    // فلتر حسب المميزات
    if (intent.features && intent.features.length > 0) {
      filtered = filtered.filter(p =>
        intent.features!.some(feature =>
          p.features.some(pf => pf.includes(feature))
        )
      );
      logger.info(`⭐ بعد فلترة المميزات: ${filtered.length} عقار`);
    }

    return filtered;
  }

  /**
   * بناء استعلام Firestore (للاستخدام المستقبلي)
   */
  private buildFirestoreQuery(intent: UserIntent): any {
    const filters: any = {
      status: 'ACTIVE'
    };

    if (intent.type === 'rent') {
      filters.listingType = 'rent';
    } else if (intent.type === 'buy') {
      filters.listingType = 'sale';
    }

    if (intent.propertyType) {
      filters['specifications.propertyType'] = intent.propertyType;
    }

    if (intent.priceRange?.min) {
      filters.priceMin = intent.priceRange.min;
    }

    if (intent.priceRange?.max) {
      filters.priceMax = intent.priceRange.max * 1.1;
    }

    return filters;
  }

  /**
   * إحصائيات الفلترة
   */
  getFilterStats(properties: Property[], intent: UserIntent): {
    total: number;
    byType: { [key: string]: number };
    byLocation: { [key: string]: number };
    priceRange: { min: number; max: number };
  } {
    const stats = {
      total: properties.length,
      byType: {} as { [key: string]: number },
      byLocation: {} as { [key: string]: number },
      priceRange: {
        min: Math.min(...properties.map(p => p.price)),
        max: Math.max(...properties.map(p => p.price))
      }
    };

    // إحصائيات حسب النوع
    properties.forEach(p => {
      const type = p.specifications.propertyType;
      stats.byType[type] = (stats.byType[type] || 0) + 1;
    });

    // إحصائيات حسب الموقع
    properties.forEach(p => {
      const location = p.location.city;
      stats.byLocation[location] = (stats.byLocation[location] || 0) + 1;
    });

    return stats;
  }
}
