import { SmartDatabaseFilter, Property } from '../SmartDatabaseFilter';
import { UserIntent, PropertyType } from '../IntentAnalyzer';

// Mock Firebase
jest.mock('../../../config/firebase', () => ({
  db: {
    collection: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      get: jest.fn(() => Promise.resolve({
        docs: []
      }))
    }))
  }
}));

describe('SmartDatabaseFilter', () => {
  let filter: SmartDatabaseFilter;
  let mockProperties: Property[];

  beforeEach(() => {
    filter = new SmartDatabaseFilter();

    // بيانات تجريبية
    mockProperties = [
      {
        id: 'prop_1',
        title: 'شقة فاخرة في المزة',
        description: 'شقة جميلة',
        price: 15000000,
        currency: 'SYP',
        listingType: 'rent',
        status: 'ACTIVE',
        location: {
          area: 'المزة',
          city: 'دمشق'
        },
        specifications: {
          bedrooms: 3,
          bathrooms: 2,
          area: 150,
          propertyType: 'APARTMENT',
          furnished: true
        },
        features: ['موقف سيارات', 'حديقة', 'مصعد'],
        images: [],
        contactInfo: {},
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop_2',
        title: 'فيلا في المالكي',
        description: 'فيلا رائعة',
        price: 50000000,
        currency: 'SYP',
        listingType: 'sale',
        status: 'ACTIVE',
        location: {
          area: 'المالكي',
          city: 'دمشق'
        },
        specifications: {
          bedrooms: 5,
          bathrooms: 4,
          area: 300,
          propertyType: 'VILLA',
          furnished: false
        },
        features: ['حديقة', 'مسبح', 'موقف سيارات'],
        images: [],
        contactInfo: {},
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'prop_3',
        title: 'شقة في المزة',
        description: 'شقة عادية',
        price: 12000000,
        currency: 'SYP',
        listingType: 'rent',
        status: 'ACTIVE',
        location: {
          area: 'المزة',
          city: 'دمشق'
        },
        specifications: {
          bedrooms: 2,
          bathrooms: 1,
          area: 100,
          propertyType: 'APARTMENT',
          furnished: false
        },
        features: ['مصعد'],
        images: [],
        contactInfo: {},
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  });

  describe('filterInMemory', () => {
    it('يجب أن يفلتر حسب الموقع', () => {
      const intent: UserIntent = {
        type: 'rent',
        location: ['المزة'],
        keywords: []
      };

      const filtered = (filter as any).filterInMemory(mockProperties, intent);
      
      expect(filtered.length).toBe(2);
      expect(filtered.every((p: Property) => p.location.area === 'المزة')).toBe(true);
    });

    it('يجب أن يفلتر حسب عدد الغرف (±1)', () => {
      const intent: UserIntent = {
        type: 'general_inquiry',
        bedrooms: 3,
        keywords: []
      };

      const filtered = (filter as any).filterInMemory(mockProperties, intent);
      
      // يجب أن يشمل 2-4 غرف (prop_1: 3 غرف، prop_3: 2 غرف)
      expect(filtered.length).toBe(2);
      expect(filtered.some((p: Property) => p.id === 'prop_1')).toBe(true);
      expect(filtered.some((p: Property) => p.id === 'prop_3')).toBe(true);
    });

    it('يجب أن يفلتر حسب المميزات', () => {
      const intent: UserIntent = {
        type: 'general_inquiry',
        features: ['حديقة'],
        keywords: []
      };

      const filtered = (filter as any).filterInMemory(mockProperties, intent);
      
      expect(filtered.length).toBe(2);
      expect(filtered.every((p: Property) => p.features.includes('حديقة'))).toBe(true);
    });

    it('يجب أن يفلتر حسب معايير متعددة', () => {
      const intent: UserIntent = {
        type: 'rent',
        location: ['المزة'],
        bedrooms: 3,
        features: ['موقف سيارات'],
        keywords: []
      };

      const filtered = (filter as any).filterInMemory(mockProperties, intent);
      
      expect(filtered.length).toBe(1);
      expect(filtered[0].id).toBe('prop_1');
    });
  });

  describe('getFilterStats', () => {
    it('يجب أن يحسب الإحصائيات بشكل صحيح', () => {
      const intent: UserIntent = {
        type: 'general_inquiry',
        keywords: []
      };

      const stats = filter.getFilterStats(mockProperties, intent);

      expect(stats.total).toBe(3);
      expect(stats.byType['APARTMENT']).toBe(2);
      expect(stats.byType['VILLA']).toBe(1);
      expect(stats.byLocation['دمشق']).toBe(3);
      expect(stats.priceRange.min).toBe(12000000);
      expect(stats.priceRange.max).toBe(50000000);
    });
  });

  describe('buildFirestoreQuery', () => {
    it('يجب أن يبني استعلام للإيجار', () => {
      const intent: UserIntent = {
        type: 'rent',
        keywords: []
      };

      const query = (filter as any).buildFirestoreQuery(intent);

      expect(query.status).toBe('ACTIVE');
      expect(query.listingType).toBe('rent');
    });

    it('يجب أن يبني استعلام للشراء', () => {
      const intent: UserIntent = {
        type: 'buy',
        keywords: []
      };

      const query = (filter as any).buildFirestoreQuery(intent);

      expect(query.listingType).toBe('sale');
    });

    it('يجب أن يضيف فلتر نوع العقار', () => {
      const intent: UserIntent = {
        type: 'general_inquiry',
        propertyType: PropertyType.APARTMENT,
        keywords: []
      };

      const query = (filter as any).buildFirestoreQuery(intent);

      expect(query['specifications.propertyType']).toBe('APARTMENT');
    });

    it('يجب أن يضيف فلتر السعر مع هامش 10%', () => {
      const intent: UserIntent = {
        type: 'general_inquiry',
        priceRange: { min: 10000000, max: 20000000 },
        keywords: []
      };

      const query = (filter as any).buildFirestoreQuery(intent);

      expect(query.priceMin).toBe(10000000);
      expect(query.priceMax).toBe(22000000); // 20M * 1.1
    });
  });
});
