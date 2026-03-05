/**
 * Response Parser Tests
 * اختبارات محلل الاستجابة
 */

import { ResponseParser } from '../ResponseParser';
import { Property } from '../SmartDatabaseFilter';
import { PropertyType } from '../IntentAnalyzer';

describe('ResponseParser', () => {
  let parser: ResponseParser;
  let mockProperties: Property[];

  beforeEach(() => {
    parser = new ResponseParser();
    
    // إنشاء عقارات وهمية للاختبار
    mockProperties = [
      {
        id: 'prop_123',
        title: 'شقة فاخرة في المزة',
        description: 'شقة فاخرة للإيجار في المزة',
        price: 15000000,
        currency: 'SYP',
        listingType: 'rent',
        status: 'ACTIVE',
        location: {
          area: 'المزة',
          city: 'دمشق',
          coordinates: { latitude: 33.5138, longitude: 36.2765 }
        },
        specifications: {
          bedrooms: 3,
          bathrooms: 2,
          area: 150,
          propertyType: PropertyType.APARTMENT,
          furnished: true
        },
        features: ['موقف سيارات', 'حديقة', 'مصعد'],
        images: [],
        contactInfo: {
          phone: '+963123456789',
          whatsapp: '+963123456789'
        },
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop_456',
        title: 'فيلا راقية في المالكي',
        description: 'فيلا راقية للبيع في المالكي',
        price: 50000000,
        currency: 'SYP',
        listingType: 'sale',
        status: 'ACTIVE',
        location: {
          area: 'المالكي',
          city: 'دمشق',
          coordinates: { latitude: 33.5138, longitude: 36.2765 }
        },
        specifications: {
          bedrooms: 5,
          bathrooms: 4,
          area: 300,
          propertyType: PropertyType.VILLA,
          furnished: false
        },
        features: ['حديقة كبيرة', 'مسبح', 'موقف 3 سيارات'],
        images: [],
        contactInfo: {
          phone: '+963123456789',
          whatsapp: '+963123456789'
        },
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop_789',
        title: 'محل تجاري في الشعلان',
        description: 'محل تجاري للإيجار في الشعلان',
        price: 8000000,
        currency: 'SYP',
        listingType: 'rent',
        status: 'ACTIVE',
        location: {
          area: 'الشعلان',
          city: 'دمشق',
          coordinates: { latitude: 33.5138, longitude: 36.2765 }
        },
        specifications: {
          bedrooms: 0,
          bathrooms: 1,
          area: 50,
          propertyType: PropertyType.SHOP,
          furnished: false
        },
        features: ['واجهة زجاجية', 'موقع حيوي'],
        images: [],
        contactInfo: {
          phone: '+963123456789',
          whatsapp: '+963123456789'
        },
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  });

  describe('parse()', () => {
    it('يجب أن يستخرج 3 اقتراحات من رد صحيح', () => {
      const aiResponse = `العقار #prop_123 الأنسب (15 مليون ل.س، 3غ 2ح، موقع ممتاز)
العقار #prop_456 خيار جيد (50 مليون ل.س، 5غ 4ح، فيلا راقية)
العقار #prop_789 بديل ممتاز (8 مليون ل.س، محل تجاري، موقع حيوي)`;

      const suggestions = parser.parse(aiResponse, mockProperties);

      expect(suggestions).toHaveLength(3);
      expect(suggestions[0]?.property.id).toBe('prop_123');
      expect(suggestions[1]?.property.id).toBe('prop_456');
      expect(suggestions[2]?.property.id).toBe('prop_789');
    });

    it('يجب أن يحسب درجات التطابق بشكل صحيح', () => {
      const aiResponse = `العقار #prop_123 الأنسب
العقار #prop_456 خيار جيد
العقار #prop_789 بديل ممتاز`;

      const suggestions = parser.parse(aiResponse, mockProperties);

      expect(suggestions[0]?.matchScore).toBe(95);
      expect(suggestions[1]?.matchScore).toBe(90);
      expect(suggestions[2]?.matchScore).toBe(85);
    });

    it('يجب أن يستخرج الأسباب بشكل صحيح', () => {
      const aiResponse = `العقار #prop_123 الأنسب (15 مليون ل.س، 3غ 2ح، موقع ممتاز)`;

      const suggestions = parser.parse(aiResponse, mockProperties);

      expect(suggestions[0]?.reason).toContain('15 مليون ل.س');
      expect(suggestions[0]?.reason).toContain('3غ 2ح');
    });

    it('يجب أن يتجاهل العقارات غير الموجودة', () => {
      const aiResponse = `العقار #prop_999 الأنسب
العقار #prop_123 خيار جيد`;

      const suggestions = parser.parse(aiResponse, mockProperties);

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0]?.property.id).toBe('prop_123');
    });

    it('يجب أن يعيد مصفوفة فارغة للرد الفارغ', () => {
      const suggestions = parser.parse('', mockProperties);
      expect(suggestions).toHaveLength(0);
    });

    it('يجب أن يعيد مصفوفة فارغة للرد بدون معرفات', () => {
      const aiResponse = 'هذا رد بدون معرفات عقارات';
      const suggestions = parser.parse(aiResponse, mockProperties);
      expect(suggestions).toHaveLength(0);
    });

    it('يجب أن يتعامل مع أنماط مختلفة من المعرفات', () => {
      const aiResponse = `#prop_123 عقار ممتاز
العقار #prop_456 خيار جيد
رقم #prop_789 بديل مناسب`;

      const suggestions = parser.parse(aiResponse, mockProperties);
      expect(suggestions).toHaveLength(3);
    });
  });

  describe('extractPropertyId()', () => {
    it('يجب أن يستخرج المعرف من نمط #prop_xxx', () => {
      const id = (parser as any).extractPropertyId('العقار #prop_123 الأنسب');
      expect(id).toBe('prop_123');
    });

    it('يجب أن يستخرج المعرف من نمط #xxx', () => {
      const id = (parser as any).extractPropertyId('العقار #123 الأنسب');
      expect(id).toBe('123');
    });

    it('يجب أن يعيد null للسطر بدون معرف', () => {
      const id = (parser as any).extractPropertyId('عقار بدون معرف');
      expect(id).toBeNull();
    });
  });

  describe('extractReason()', () => {
    it('يجب أن يزيل المعرف ويحتفظ بالسبب', () => {
      const reason = (parser as any).extractReason('العقار #prop_123 الأنسب (15 مليون ل.س)');
      expect(reason).not.toContain('#prop_123');
      expect(reason).toContain('15 مليون ل.س');
    });

    it('يجب أن يزيل الكلمات الافتتاحية', () => {
      const reason = (parser as any).extractReason('العقار #prop_123 الأنسب موقع ممتاز');
      expect(reason).not.toContain('العقار');
      expect(reason).toContain('موقع ممتاز');
    });
  });

  describe('calculateMatchScore()', () => {
    it('يجب أن يعطي 95 للموضع الأول', () => {
      const score = (parser as any).calculateMatchScore(0);
      expect(score).toBe(95);
    });

    it('يجب أن يعطي 90 للموضع الثاني', () => {
      const score = (parser as any).calculateMatchScore(1);
      expect(score).toBe(90);
    });

    it('يجب أن يعطي 85 للموضع الثالث', () => {
      const score = (parser as any).calculateMatchScore(2);
      expect(score).toBe(85);
    });

    it('يجب أن يعطي 70 للمواضع الأخرى', () => {
      const score = (parser as any).calculateMatchScore(10);
      expect(score).toBe(70);
    });
  });

  describe('validateResponse()', () => {
    it('يجب أن يتحقق من صحة الرد الصحيح', () => {
      const aiResponse = `العقار #prop_123 الأنسب
العقار #prop_456 خيار جيد`;

      const validation = parser.validateResponse(aiResponse);
      expect(validation.isValid).toBe(true);
      expect(validation.issues).toHaveLength(0);
    });

    it('يجب أن يرفض الرد الفارغ', () => {
      const validation = parser.validateResponse('');
      expect(validation.isValid).toBe(false);
      expect(validation.issues).toContain('الرد فارغ');
    });

    it('يجب أن يرفض الرد بدون معرفات', () => {
      const validation = parser.validateResponse('رد بدون معرفات عقارات');
      expect(validation.isValid).toBe(false);
      expect(validation.issues.some(i => i.includes('معرفات'))).toBe(true);
    });

    it('يجب أن يرفض الرد الطويل جداً', () => {
      const longResponse = 'x'.repeat(1001);
      const validation = parser.validateResponse(longResponse);
      expect(validation.isValid).toBe(false);
      expect(validation.issues.some(i => i.includes('طويل'))).toBe(true);
    });
  });

  describe('getResponseStats()', () => {
    it('يجب أن يحسب الإحصائيات بشكل صحيح', () => {
      const aiResponse = `العقار #prop_123 الأنسب (15 مليون ل.س)
العقار #prop_456 خيار جيد (50 مليون ل.س)
العقار #prop_789 بديل ممتاز (8 مليون ل.س)`;

      const stats = parser.getResponseStats(aiResponse);

      expect(stats.lineCount).toBe(3);
      expect(stats.propertyCount).toBe(3);
      expect(stats.characterCount).toBeGreaterThan(0);
      expect(stats.avgReasonLength).toBeGreaterThan(0);
    });

    it('يجب أن يتعامل مع الرد الفارغ', () => {
      const stats = parser.getResponseStats('');
      expect(stats.lineCount).toBe(0);
      expect(stats.propertyCount).toBe(0);
      expect(stats.characterCount).toBe(0);
    });
  });
});
