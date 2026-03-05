/**
 * Integration Tests - اختبارات التكامل
 * للتأكد من أن جميع المكونات تعمل معاً بشكل صحيح
 */

import { ContentGuard } from '../ContentGuard';
import { RateLimiter } from '../RateLimiter';
import { IntentAnalyzer, PropertyType } from '../IntentAnalyzer';
import { SmartDatabaseFilter } from '../SmartDatabaseFilter';
import { DataCompressor } from '../DataCompressor';
import { AICache } from '../AICache';

// Mock Firebase
jest.mock('../../../config/firebase', () => ({
  db: {
    collection: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      get: jest.fn(() => Promise.resolve({
        docs: []
      })),
      doc: jest.fn(() => ({
        get: jest.fn(() => Promise.resolve({
          exists: false,
          data: () => null
        })),
        set: jest.fn(() => Promise.resolve())
      }))
    }))
  }
}));

describe('Integration Tests - اختبارات التكامل', () => {
  describe('جميع المكونات يمكن استيرادها', () => {
    it('ContentGuard', () => {
      const guard = new ContentGuard();
      expect(guard).toBeDefined();
      expect(typeof guard.isRealEstateRelated).toBe('function');
    });

    it('RateLimiter', () => {
      const limiter = new RateLimiter();
      expect(limiter).toBeDefined();
      expect(typeof limiter.checkLimit).toBe('function');
    });

    it('IntentAnalyzer', () => {
      const analyzer = new IntentAnalyzer();
      expect(analyzer).toBeDefined();
      expect(typeof analyzer.analyze).toBe('function');
    });

    it('SmartDatabaseFilter', () => {
      const filter = new SmartDatabaseFilter();
      expect(filter).toBeDefined();
      expect(typeof filter.getRelevantProperties).toBe('function');
    });

    it('DataCompressor', () => {
      const compressor = new DataCompressor();
      expect(compressor).toBeDefined();
      expect(typeof compressor.compress).toBe('function');
    });

    it('AICache', () => {
      const cache = new AICache(1);
      expect(cache).toBeDefined();
      expect(typeof cache.get).toBe('function');
      cache.stopCleanup();
    });
  });

  describe('تدفق كامل: من الرسالة إلى النتيجة المضغوطة', () => {
    it('يجب أن يعمل التدفق الكامل', () => {
      // 1. Content Guard
      const guard = new ContentGuard();
      const message = 'بدي شقة للإيجار في المزة 3 غرف';
      expect(guard.isRealEstateRelated(message)).toBe(true);

      // 2. Intent Analyzer
      const analyzer = new IntentAnalyzer();
      const intent = analyzer.analyze(message);
      expect(intent.type).toBe('rent');
      expect(intent.location).toContain('المزة');
      expect(intent.propertyType).toBe(PropertyType.APARTMENT);
      expect(intent.bedrooms).toBe(3);

      // 3. AI Cache
      const cache = new AICache(1);
      expect(cache.has(intent)).toBe(false);
      
      // محاكاة نتيجة
      const mockResult = [
        {
          property: { id: 'prop_1', title: 'شقة في المزة' },
          reason: 'موقع ممتاز',
          matchScore: 95
        }
      ];
      
      cache.set(intent, mockResult);
      expect(cache.has(intent)).toBe(true);
      
      const cached = cache.get(intent);
      expect(cached).toEqual(mockResult);
      
      cache.stopCleanup();
    });
  });

  describe('PropertyType enum', () => {
    it('يجب أن يحتوي على جميع الأنواع', () => {
      expect(PropertyType.APARTMENT).toBe('APARTMENT');
      expect(PropertyType.VILLA).toBe('VILLA');
      expect(PropertyType.LAND).toBe('LAND');
      expect(PropertyType.SHOP).toBe('SHOP');
      expect(PropertyType.OFFICE).toBe('OFFICE');
      expect(PropertyType.WAREHOUSE).toBe('WAREHOUSE');
    });
  });

  describe('معالجة الأخطاء', () => {
    it('ContentGuard يرفض الرسائل غير العقارية', () => {
      const guard = new ContentGuard();
      expect(guard.isRealEstateRelated('ما هو الطقس اليوم؟')).toBe(false);
      expect(guard.getWarningMessage()).toContain('عقاري');
    });

    it('IntentAnalyzer يتعامل مع الرسائل الفارغة', () => {
      const analyzer = new IntentAnalyzer();
      const intent = analyzer.analyze('');
      expect(intent.type).toBe('general_inquiry');
      expect(intent.location).toEqual([]);
      expect(intent.keywords).toEqual([]);
    });

    it('AICache يعيد null للنية غير المحفوظة', () => {
      const cache = new AICache(1);
      const intent = {
        type: 'rent' as const,
        keywords: []
      };
      expect(cache.get(intent)).toBeNull();
      cache.stopCleanup();
    });
  });

  describe('الأداء', () => {
    it('IntentAnalyzer يجب أن يكون سريع', () => {
      const analyzer = new IntentAnalyzer();
      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        analyzer.analyze('بدي شقة للإيجار في المزة');
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // أقل من 100ms لـ 100 تحليل
    });

    it('AICache يجب أن يكون سريع جداً', () => {
      const cache = new AICache(1);
      const intent = {
        type: 'rent' as const,
        location: ['المزة'],
        keywords: []
      };
      
      const mockResult = [
        {
          property: { id: 'prop_1' },
          reason: 'test',
          matchScore: 95
        }
      ];
      
      cache.set(intent, mockResult);
      
      const start = Date.now();
      for (let i = 0; i < 1000; i++) {
        cache.get(intent);
      }
      const duration = Date.now() - start;
      
      expect(duration).toBeLessThan(100); // أقل من 100ms لـ 1000 استعلام (أكثر واقعية)
      
      cache.stopCleanup();
    });
  });
});
