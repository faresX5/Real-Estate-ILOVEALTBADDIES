import { DataCompressor } from '../DataCompressor';
import { Property } from '../SmartDatabaseFilter';

describe('DataCompressor', () => {
  let compressor: DataCompressor;
  let mockProperty: Property;

  beforeEach(() => {
    compressor = new DataCompressor();

    mockProperty = {
      id: 'prop_123',
      title: 'شقة فاخرة للإيجار في المزة',
      description: 'شقة جميلة مع إطلالة رائعة',
      price: 15000000,
      currency: 'SYP',
      listingType: 'rent',
      status: 'ACTIVE',
      location: {
        area: 'المزة',
        city: 'دمشق',
        coordinates: {
          latitude: 33.5138,
          longitude: 36.2765
        }
      },
      specifications: {
        bedrooms: 3,
        bathrooms: 2,
        area: 150,
        propertyType: 'APARTMENT',
        furnished: true,
        floor: 5
      },
      features: ['موقف سيارات', 'حديقة', 'مصعد', 'أمن 24/7', 'تدفئة مركزية'],
      images: ['image1.jpg', 'image2.jpg'],
      contactInfo: {
        name: 'أحمد',
        phone: '0123456789'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });

  describe('compress', () => {
    it('يجب أن يضغط العقار بشكل صحيح', () => {
      const compressed = compressor.compress([mockProperty]);

      expect(compressed).toHaveLength(1);
      expect(compressed[0]?.id).toBe('prop_123');
      expect(compressed[0]?.title).toBe('شقة فاخرة للإيجار في المزة');
      expect(compressed[0]?.price).toBe(15000000);
    });

    it('يجب أن يوفر مساحة كبيرة', () => {
      const compressed = compressor.compress([mockProperty]);
      const stats = compressor.getCompressionStats([mockProperty], compressed);

      expect(stats.savingsPercent).toBeGreaterThan(50);
    });
  });

  describe('compressLocation', () => {
    it('يجب أن يضغط الموقع إلى نص قصير', () => {
      const location = (compressor as any).compressLocation(mockProperty.location);

      expect(location).toBe('المزة، دمشق');
    });
  });

  describe('compressSpecs', () => {
    it('يجب أن يضغط المواصفات بشكل مختصر', () => {
      const specs = (compressor as any).compressSpecs(mockProperty.specifications);

      expect(specs).toContain('3غ');
      expect(specs).toContain('2ح');
      expect(specs).toContain('150م²');
      expect(specs).toContain('مفروش');
      expect(specs).toContain('ط5');
    });

    it('يجب أن يتعامل مع المواصفات الناقصة', () => {
      const minimalSpecs = {
        bedrooms: 2,
        bathrooms: 1,
        area: 100,
        propertyType: 'APARTMENT'
      };

      const specs = (compressor as any).compressSpecs(minimalSpecs);

      expect(specs).toContain('2غ');
      expect(specs).toContain('1ح');
      expect(specs).toContain('100م²');
      expect(specs).not.toContain('مفروش');
    });
  });

  describe('compressFeatures', () => {
    it('يجب أن يأخذ أول 3 مميزات فقط', () => {
      const features = (compressor as any).compressFeatures(mockProperty.features);

      expect(features).toBe('موقف سيارات، حديقة، مصعد');
    });

    it('يجب أن يتعامل مع قائمة قصيرة', () => {
      const shortFeatures = ['موقف', 'حديقة'];
      const features = (compressor as any).compressFeatures(shortFeatures);

      expect(features).toBe('موقف، حديقة');
    });

    it('يجب أن يتعامل مع قائمة فارغة', () => {
      const features = (compressor as any).compressFeatures([]);

      expect(features).toBe('');
    });
  });

  describe('getCompressionStats', () => {
    it('يجب أن يحسب إحصائيات الضغط', () => {
      const compressed = compressor.compress([mockProperty]);
      const stats = compressor.getCompressionStats([mockProperty], compressed);

      expect(stats.originalSize).toBeGreaterThan(0);
      expect(stats.compressedSize).toBeGreaterThan(0);
      expect(stats.originalSize).toBeGreaterThan(stats.compressedSize);
      expect(stats.savingsPercent).toBeGreaterThan(0);
      expect(stats.savingsBytes).toBeGreaterThan(0);
    });
  });

  describe('getCompressionExample', () => {
    it('يجب أن يعطي مثال على الضغط', () => {
      const example = compressor.getCompressionExample(mockProperty);

      expect(example.before).toContain('prop_123');
      expect(example.after).toContain('prop_123');
      expect(example.savings).toMatch(/\d+\.\d+%/);
    });
  });

  describe('ضغط عقارات متعددة', () => {
    it('يجب أن يضغط عدة عقارات', () => {
      const properties: Property[] = [
        mockProperty,
        { ...mockProperty, id: 'prop_456' },
        { ...mockProperty, id: 'prop_789' }
      ];

      const compressed = compressor.compress(properties);

      expect(compressed).toHaveLength(3);
      expect(compressed[0]?.id).toBe('prop_123');
      expect(compressed[1]?.id).toBe('prop_456');
      expect(compressed[2]?.id).toBe('prop_789');
    });
  });
});
