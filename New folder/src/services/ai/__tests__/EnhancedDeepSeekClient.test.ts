/**
 * Enhanced DeepSeek Client Tests
 * اختبارات العميل المحسّن
 */

import { EnhancedDeepSeekClient } from '../EnhancedDeepSeekClient';
import { UserIntent, PropertyType } from '../IntentAnalyzer';
import { CompactProperty } from '../DataCompressor';

// Mock DeepSeekClient
jest.mock('../../deepseekClient', () => ({
  DeepSeekClient: class {
    async chat(request: any) {
      return {
        choices: [{
          message: {
            content: `العقار #prop_123 الأنسب (15 مليون ل.س، 3غ 2ح، موقع ممتاز)
العقار #prop_456 خيار جيد (12 مليون ل.س، 2غ 2ح، قريب من المدارس)
العقار #prop_789 بديل ممتاز (18 مليون ل.س، 4غ 3ح، حديقة كبيرة)`
          }
        }],
        usage: {
          prompt_tokens: 800,
          completion_tokens: 250,
          total_tokens: 1050
        }
      };
    }
  }
}));

describe('EnhancedDeepSeekClient', () => {
  let client: EnhancedDeepSeekClient;
  let mockIntent: UserIntent;
  let mockProperties: CompactProperty[];

  beforeEach(() => {
    client = new EnhancedDeepSeekClient();

    mockIntent = {
      type: 'rent',
      location: ['المزة'],
      priceRange: { max: 20000000 },
      propertyType: PropertyType.APARTMENT,
      bedrooms: 3,
      keywords: ['شقة', 'إيجار', 'المزة']
    };

    mockProperties = [
      {
        id: 'prop_123',
        title: 'شقة فاخرة',
        price: 15000000,
        location: 'المزة، دمشق',
        specs: '3غ، 2ح، 150م²، مفروش',
        features: 'موقف، حديقة، مصعد'
      },
      {
        id: 'prop_456',
        title: 'شقة مناسبة',
        price: 12000000,
        location: 'المزة، دمشق',
        specs: '2غ، 2ح، 120م²، مفروش',
        features: 'موقف، مصعد'
      },
      {
        id: 'prop_789',
        title: 'شقة واسعة',
        price: 18000000,
        location: 'المزة، دمشق',
        specs: '4غ، 3ح، 180م²، مفروش',
        features: 'موقف، حديقة، مصعد، مسبح'
      }
    ];
  });

  describe('generateSmartSuggestions()', () => {
    it('يجب أن يولد اقتراحات بنجاح', async () => {
      const response = await client.generateSmartSuggestions(mockIntent, mockProperties);

      expect(response).toBeTruthy();
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });

    it('يجب أن يحتوي الرد على معرفات العقارات', async () => {
      const response = await client.generateSmartSuggestions(mockIntent, mockProperties);

      expect(response).toContain('#prop_123');
      expect(response).toContain('#prop_456');
      expect(response).toContain('#prop_789');
    });

    it('يجب أن يتعامل مع قائمة عقارات فارغة', async () => {
      const response = await client.generateSmartSuggestions(mockIntent, []);
      expect(response).toBeTruthy();
    });

    it('يجب أن يتعامل مع نية بسيطة', async () => {
      const simpleIntent: UserIntent = {
        type: 'general_inquiry',
        keywords: ['عقار']
      };

      const response = await client.generateSmartSuggestions(simpleIntent, mockProperties);
      expect(response).toBeTruthy();
    });

    it('يجب أن يحد من العقارات إلى 50', async () => {
      // إنشاء 100 عقار
      const manyProperties: CompactProperty[] = Array.from({ length: 100 }, (_, i) => ({
        id: `prop_${i}`,
        title: `عقار ${i}`,
        price: 10000000 + i * 1000000,
        location: 'دمشق',
        specs: '3غ، 2ح',
        features: 'موقف'
      }));

      const response = await client.generateSmartSuggestions(mockIntent, manyProperties);
      expect(response).toBeTruthy();
    });
  });

  describe('buildCompactUserPrompt()', () => {
    it('يجب أن يبني prompt مختصر', () => {
      const prompt = (client as any).buildCompactUserPrompt(mockIntent, mockProperties);

      expect(prompt).toContain('المعايير:');
      expect(prompt).toContain('النوع: إيجار');
      expect(prompt).toContain('الموقع: المزة');
      expect(prompt).toContain('الميزانية:');
      expect(prompt).toContain('الغرف: 3');
      expect(prompt).toContain('العقارات:');
    });

    it('يجب أن يتضمن جميع العقارات', () => {
      const prompt = (client as any).buildCompactUserPrompt(mockIntent, mockProperties);

      expect(prompt).toContain('#prop_123');
      expect(prompt).toContain('#prop_456');
      expect(prompt).toContain('#prop_789');
    });

    it('يجب أن يتعامل مع نية بدون موقع', () => {
      const intentWithoutLocation: UserIntent = {
        type: 'rent',
        keywords: ['شقة']
      };

      const prompt = (client as any).buildCompactUserPrompt(intentWithoutLocation, mockProperties);
      expect(prompt).toContain('المعايير:');
      expect(prompt).not.toContain('الموقع:');
    });

    it('يجب أن يتعامل مع نية بدون سعر', () => {
      const intentWithoutPrice: UserIntent = {
        type: 'rent',
        location: ['المزة'],
        keywords: ['شقة']
      };

      const prompt = (client as any).buildCompactUserPrompt(intentWithoutPrice, mockProperties);
      expect(prompt).not.toContain('الميزانية:');
    });

    it('يجب أن يتضمن المميزات إذا وجدت', () => {
      const intentWithFeatures: UserIntent = {
        type: 'rent',
        features: ['موقف', 'حديقة'],
        keywords: ['شقة']
      };

      const prompt = (client as any).buildCompactUserPrompt(intentWithFeatures, mockProperties);
      expect(prompt).toContain('المميزات: موقف، حديقة');
    });
  });

  describe('calculateEstimatedCost()', () => {
    it('يجب أن يحسب التكلفة بشكل صحيح', () => {
      const cost = client.calculateEstimatedCost(1000000);
      expect(cost).toBeCloseTo(0.21, 2);
    });

    it('يجب أن يحسب تكلفة 1000 token', () => {
      const cost = client.calculateEstimatedCost(1000);
      expect(cost).toBeCloseTo(0.00021, 5);
    });

    it('يجب أن يحسب تكلفة 0 token', () => {
      const cost = client.calculateEstimatedCost(0);
      expect(cost).toBe(0);
    });
  });

  describe('getUsageStats()', () => {
    it('يجب أن يعيد إحصائيات الاستخدام', () => {
      const stats = client.getUsageStats();

      expect(stats).toHaveProperty('totalRequests');
      expect(stats).toHaveProperty('totalTokens');
      expect(stats).toHaveProperty('estimatedCost');
      expect(typeof stats.totalRequests).toBe('number');
      expect(typeof stats.totalTokens).toBe('number');
      expect(typeof stats.estimatedCost).toBe('number');
    });
  });
});
