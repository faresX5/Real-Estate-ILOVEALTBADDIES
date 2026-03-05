import { AICache, PropertySuggestion } from '../AICache';
import { UserIntent, PropertyType } from '../IntentAnalyzer';

describe('AICache', () => {
  let cache: AICache;
  let mockIntent: UserIntent;
  let mockResult: PropertySuggestion[];

  beforeEach(() => {
    cache = new AICache(1); // 1 minute TTL for testing
    
    mockIntent = {
      type: 'rent',
      location: ['المزة'],
      propertyType: PropertyType.APARTMENT,
      bedrooms: 3,
      keywords: []
    };

    mockResult = [
      {
        property: { id: 'prop_1', title: 'شقة في المزة' },
        reason: 'موقع ممتاز',
        matchScore: 95
      },
      {
        property: { id: 'prop_2', title: 'شقة أخرى' },
        reason: 'سعر مناسب',
        matchScore: 90
      }
    ];
  });

  afterEach(() => {
    cache.stopCleanup();
  });

  describe('generateKey', () => {
    it('يجب أن يولد نفس المفتاح لنفس النية', () => {
      const key1 = cache.generateKey(mockIntent);
      const key2 = cache.generateKey(mockIntent);

      expect(key1).toBe(key2);
    });

    it('يجب أن يولد مفاتيح مختلفة لنيات مختلفة', () => {
      const intent2: UserIntent = {
        ...mockIntent,
        bedrooms: 4
      };

      const key1 = cache.generateKey(mockIntent);
      const key2 = cache.generateKey(intent2);

      expect(key1).not.toBe(key2);
    });

    it('يجب أن يولد نفس المفتاح بغض النظر عن ترتيب المواقع', () => {
      const intent1: UserIntent = {
        type: 'rent',
        location: ['المزة', 'المالكي'],
        keywords: []
      };

      const intent2: UserIntent = {
        type: 'rent',
        location: ['المالكي', 'المزة'],
        keywords: []
      };

      const key1 = cache.generateKey(intent1);
      const key2 = cache.generateKey(intent2);

      expect(key1).toBe(key2);
    });
  });

  describe('set and get', () => {
    it('يجب أن يحفظ ويسترجع النتيجة', () => {
      cache.set(mockIntent, mockResult);
      const retrieved = cache.get(mockIntent);

      expect(retrieved).toEqual(mockResult);
    });

    it('يجب أن يعيد null للنية غير المحفوظة', () => {
      const result = cache.get(mockIntent);

      expect(result).toBeNull();
    });

    it('يجب أن يزيد عداد الـ hits', () => {
      cache.set(mockIntent, mockResult);
      cache.get(mockIntent);
      cache.get(mockIntent);

      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(0);
    });

    it('يجب أن يزيد عداد الـ misses', () => {
      cache.get(mockIntent);
      cache.get(mockIntent);

      const stats = cache.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(2);
    });
  });

  describe('expiration', () => {
    it.skip('يجب أن تنتهي صلاحية المدخل بعد TTL', async () => {
      cache.set(mockIntent, mockResult);
      
      // انتظر أكثر من دقيقة
      await new Promise(resolve => setTimeout(resolve, 61000));
      
      const result = cache.get(mockIntent);
      expect(result).toBeNull();
    }, 65000);

    it.skip('يجب أن يحذف المدخلات المنتهية عند clearExpired', async () => {
      cache.set(mockIntent, mockResult);
      
      // انتظر حتى تنتهي الصلاحية
      await new Promise(resolve => setTimeout(resolve, 61000));
      
      const removed = cache.clearExpired();
      expect(removed).toBe(1);
      expect(cache.getSize()).toBe(0);
    }, 65000);
  });

  describe('clear', () => {
    it('يجب أن يمسح كل المدخلات', () => {
      cache.set(mockIntent, mockResult);
      
      const intent2: UserIntent = { ...mockIntent, bedrooms: 4 };
      cache.set(intent2, mockResult);

      expect(cache.getSize()).toBe(2);

      cache.clear();

      expect(cache.getSize()).toBe(0);
    });

    it('يجب أن يعيد تعيين الإحصائيات', () => {
      cache.set(mockIntent, mockResult);
      cache.get(mockIntent);

      cache.clear();

      const stats = cache.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
    });
  });

  describe('getStats', () => {
    it('يجب أن يحسب Hit Rate بشكل صحيح', () => {
      cache.set(mockIntent, mockResult);
      
      cache.get(mockIntent); // hit
      cache.get(mockIntent); // hit
      cache.get({ ...mockIntent, bedrooms: 4 }); // miss

      const stats = cache.getStats();
      
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(66.67); // 2/3 * 100
    });

    it('يجب أن يعيد 0 للـ Hit Rate عندما لا توجد طلبات', () => {
      const stats = cache.getStats();
      
      expect(stats.hitRate).toBe(0);
    });

    it('يجب أن يتتبع أقدم وأحدث مدخل', () => {
      cache.set(mockIntent, mockResult);
      
      const stats = cache.getStats();
      
      expect(stats.oldestEntry).toBeDefined();
      expect(stats.newestEntry).toBeDefined();
    });
  });

  describe('getTopEntries', () => {
    it('يجب أن يعيد المدخلات الأكثر استخداماً', () => {
      const intent1 = mockIntent;
      const intent2 = { ...mockIntent, bedrooms: 4 };
      const intent3 = { ...mockIntent, bedrooms: 5 };

      cache.set(intent1, mockResult);
      cache.set(intent2, mockResult);
      cache.set(intent3, mockResult);

      // استخدام مختلف
      cache.get(intent1); // 1 hit
      cache.get(intent1); // 2 hits
      cache.get(intent2); // 1 hit

      const top = cache.getTopEntries(2);

      expect(top).toHaveLength(2);
      expect(top[0]?.hitCount).toBe(2); // intent1
      expect(top[1]?.hitCount).toBe(1); // intent2
    });
  });

  describe('has', () => {
    it('يجب أن يتحقق من وجود المفتاح', () => {
      expect(cache.has(mockIntent)).toBe(false);

      cache.set(mockIntent, mockResult);

      expect(cache.has(mockIntent)).toBe(true);
    });
  });

  describe('delete', () => {
    it('يجب أن يحذف مدخل معين', () => {
      cache.set(mockIntent, mockResult);
      
      expect(cache.has(mockIntent)).toBe(true);

      const deleted = cache.delete(mockIntent);

      expect(deleted).toBe(true);
      expect(cache.has(mockIntent)).toBe(false);
    });

    it('يجب أن يعيد false عند حذف مدخل غير موجود', () => {
      const deleted = cache.delete(mockIntent);

      expect(deleted).toBe(false);
    });
  });

  describe('resetStats', () => {
    it('يجب أن يعيد تعيين الإحصائيات فقط', () => {
      cache.set(mockIntent, mockResult);
      cache.get(mockIntent);

      expect(cache.getStats().hits).toBe(1);
      expect(cache.getSize()).toBe(1);

      cache.resetStats();

      expect(cache.getStats().hits).toBe(0);
      expect(cache.getSize()).toBe(1); // المدخلات لا تزال موجودة
    });
  });

  describe('getSize', () => {
    it('يجب أن يعيد عدد المدخلات', () => {
      expect(cache.getSize()).toBe(0);

      cache.set(mockIntent, mockResult);
      expect(cache.getSize()).toBe(1);

      cache.set({ ...mockIntent, bedrooms: 4 }, mockResult);
      expect(cache.getSize()).toBe(2);
    });
  });

  describe('سيناريو كامل', () => {
    it('يجب أن يعمل التدفق الكامل بشكل صحيح', () => {
      // طلب 1: MISS
      let result = cache.get(mockIntent);
      expect(result).toBeNull();

      // حفظ النتيجة
      cache.set(mockIntent, mockResult);

      // طلب 2: HIT
      result = cache.get(mockIntent);
      expect(result).toEqual(mockResult);

      // طلب 3: HIT
      result = cache.get(mockIntent);
      expect(result).toEqual(mockResult);

      // التحقق من الإحصائيات
      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(66.67);
      expect(stats.totalEntries).toBe(1);
    });
  });
});
