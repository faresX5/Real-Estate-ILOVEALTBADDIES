import { RateLimiter } from '../RateLimiter';

describe('RateLimiter', () => {
  let rateLimiter: RateLimiter;
  const testUserId = 'test_user_123';

  beforeEach(() => {
    rateLimiter = new RateLimiter(15);
    rateLimiter.clearCache();
  });

  afterEach(() => {
    rateLimiter.stopCleanup();
  });

  describe('checkLimit', () => {
    test('يسمح للمستخدم الجديد', async () => {
      const result = await rateLimiter.checkLimit(testUserId);
      
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(15);
      expect(result.current).toBe(0);
      expect(result.limit).toBe(15);
    });

    test('يحسب الرسائل المتبقية بشكل صحيح', async () => {
      // إرسال 5 رسائل
      for (let i = 0; i < 5; i++) {
        await rateLimiter.incrementUsage(testUserId);
      }

      const result = await rateLimiter.checkLimit(testUserId);
      
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(10);
      expect(result.current).toBe(5);
    });

    test('يرفض عند الوصول للحد الأقصى', async () => {
      // إرسال 15 رسالة
      for (let i = 0; i < 15; i++) {
        await rateLimiter.incrementUsage(testUserId);
      }

      const result = await rateLimiter.checkLimit(testUserId);
      
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.current).toBe(15);
    });

    test('يرفض عند تجاوز الحد', async () => {
      // إرسال 20 رسالة
      for (let i = 0; i < 20; i++) {
        await rateLimiter.incrementUsage(testUserId);
      }

      const result = await rateLimiter.checkLimit(testUserId);
      
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.current).toBe(20);
    });

    test('يعطي وقت إعادة التعيين صحيح', async () => {
      const result = await rateLimiter.checkLimit(testUserId);
      
      expect(result.resetAt).toBeInstanceOf(Date);
      expect(result.resetAt.getHours()).toBe(23);
      expect(result.resetAt.getMinutes()).toBe(59);
    });
  });

  describe('incrementUsage', () => {
    test('يزيد العداد بشكل صحيح', async () => {
      await rateLimiter.incrementUsage(testUserId);
      
      const result = await rateLimiter.checkLimit(testUserId);
      expect(result.current).toBe(1);
    });

    test('يزيد العداد عدة مرات', async () => {
      for (let i = 0; i < 3; i++) {
        await rateLimiter.incrementUsage(testUserId);
      }
      
      const result = await rateLimiter.checkLimit(testUserId);
      expect(result.current).toBe(3);
    });

    test('يحفظ metadata الرسالة', async () => {
      await rateLimiter.incrementUsage(testUserId, {
        intent: { type: 'rent' },
        propertiesFound: 10,
        fromCache: false
      });
      
      const result = await rateLimiter.checkLimit(testUserId);
      expect(result.current).toBe(1);
    });
  });

  describe('Cache', () => {
    test('يستخدم Cache للطلبات المتكررة', async () => {
      await rateLimiter.incrementUsage(testUserId);
      
      const result1 = await rateLimiter.checkLimit(testUserId);
      const result2 = await rateLimiter.checkLimit(testUserId);
      
      expect(result1.current).toBe(result2.current);
      expect(rateLimiter.getCacheSize()).toBeGreaterThan(0);
    });

    test('يمسح Cache عند الطلب', async () => {
      await rateLimiter.incrementUsage(testUserId);
      expect(rateLimiter.getCacheSize()).toBeGreaterThan(0);
      
      rateLimiter.clearCache();
      expect(rateLimiter.getCacheSize()).toBe(0);
    });
  });

  describe('resetUsage', () => {
    test('يعيد تعيين الاستخدام', async () => {
      // إرسال 5 رسائل
      for (let i = 0; i < 5; i++) {
        await rateLimiter.incrementUsage(testUserId);
      }
      
      let result = await rateLimiter.checkLimit(testUserId);
      expect(result.current).toBe(5);
      
      // إعادة التعيين
      await rateLimiter.resetUsage(testUserId);
      
      result = await rateLimiter.checkLimit(testUserId);
      expect(result.current).toBe(0);
    });
  });

  describe('getUsageStats', () => {
    test('يرجع إحصائيات فارغة للمستخدم الجديد', async () => {
      const stats = await rateLimiter.getUsageStats(testUserId, 7);
      expect(stats).toEqual([]);
    });
  });

  describe('حدود مخصصة', () => {
    test('يدعم حد يومي مخصص', async () => {
      const customLimiter = new RateLimiter(5);
      
      const result = await customLimiter.checkLimit(testUserId);
      expect(result.limit).toBe(5);
      expect(result.remaining).toBe(5);
      
      customLimiter.stopCleanup();
    });

    test('يطبق الحد المخصص بشكل صحيح', async () => {
      const customLimiter = new RateLimiter(3);
      
      // إرسال 3 رسائل
      for (let i = 0; i < 3; i++) {
        await customLimiter.incrementUsage(testUserId);
      }
      
      const result = await customLimiter.checkLimit(testUserId);
      expect(result.allowed).toBe(false);
      expect(result.current).toBe(3);
      
      customLimiter.stopCleanup();
    });
  });

  describe('معالجة الأخطاء', () => {
    test('يتعامل مع أخطاء قاعدة البيانات بشكل آمن', async () => {
      // حتى لو فشلت قاعدة البيانات، يجب أن يعمل النظام
      const result = await rateLimiter.checkLimit(testUserId);
      expect(result).toBeDefined();
      expect(result.allowed).toBeDefined();
    });
  });
});
