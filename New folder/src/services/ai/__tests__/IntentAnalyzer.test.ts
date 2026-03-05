import { IntentAnalyzer, PropertyType, UserIntent } from '../IntentAnalyzer';

describe('IntentAnalyzer', () => {
  let analyzer: IntentAnalyzer;

  beforeEach(() => {
    analyzer = new IntentAnalyzer();
  });

  describe('extractType', () => {
    it('يجب أن يستخرج نوع الإيجار', () => {
      const testCases = [
        'بدي شقة للإيجار',
        'أبحث عن محل للأجار',
        'بدي استئجار فيلا',
        'شقة ايجار في دمشق'
      ];

      testCases.forEach(message => {
        const intent = analyzer.analyze(message);
        expect(intent.type).toBe('rent');
      });
    });

    it('يجب أن يستخرج نوع الشراء', () => {
      const testCases = [
        'بدي شراء شقة',
        'أبحث عن فيلا للبيع',
        'بدي اشتري أرض',
        'بدي تملك عقار'
      ];

      testCases.forEach(message => {
        const intent = analyzer.analyze(message);
        expect(intent.type).toBe('buy');
      });
    });

    it('يجب أن يعيد general_inquiry عند عدم التحديد', () => {
      const intent = analyzer.analyze('شو في عقارات متاحة؟');
      expect(intent.type).toBe('general_inquiry');
    });
  });

  describe('extractLocations', () => {
    it('يجب أن يستخرج المدن السورية', () => {
      const testCases = [
        { message: 'بدي شقة في دمشق', expected: ['دمشق'] },
        { message: 'أبحث عن فيلا في حلب', expected: ['حلب'] },
        { message: 'محل في اللاذقية', expected: ['اللاذقية'] }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.location).toEqual(expected);
      });
    });

    it('يجب أن يستخرج أحياء دمشق', () => {
      const testCases = [
        { message: 'بدي شقة في المزة', expected: ['المزة'] },
        { message: 'فيلا في المالكي', expected: ['المالكي'] },
        { message: 'محل في أبو رمانة', expected: ['أبو رمانة'] }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.location).toEqual(expected);
      });
    });

    it('يجب أن يستخرج مواقع متعددة', () => {
      const intent = analyzer.analyze('بدي شقة في المزة أو المالكي في دمشق');
      expect(intent.location).toContain('المزة');
      expect(intent.location).toContain('المالكي');
      expect(intent.location).toContain('دمشق');
    });

    it('يجب أن يعيد مصفوفة فارغة عند عدم ذكر موقع', () => {
      const intent = analyzer.analyze('بدي شقة للإيجار');
      expect(intent.location).toEqual([]);
    });
  });

  describe('extractPriceRange', () => {
    it('يجب أن يستخرج السعر بالملايين', () => {
      const testCases = [
        { message: 'عندي ميزانية 50 مليون', expected: { max: 50000000 } },
        { message: 'بدي شقة ب 30 مليون ليرة', expected: { max: 30000000 } },
        { message: 'سعرها 5 ملايين', expected: { max: 5000000 } }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.priceRange).toEqual(expected);
      });
    });

    it('يجب أن يستخرج السعر بالآلاف', () => {
      const testCases = [
        { message: 'بدي شقة ب 500 ألف', expected: { max: 500000 } },
        { message: 'سعرها 250 الف ليرة', expected: { max: 250000 } }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.priceRange).toEqual(expected);
      });
    });

    it('يجب أن يستخرج الحد الأدنى', () => {
      const intent = analyzer.analyze('بدي شقة أكثر من 20 مليون');
      expect(intent.priceRange).toEqual({ min: 20000000 });
    });

    it('يجب أن يستخرج الحد الأقصى', () => {
      const testCases = [
        'بدي شقة أقل من 30 مليون',
        'بدي شقة حتى 30 مليون',
        'بدي شقة لحد 30 مليون'
      ];

      testCases.forEach(message => {
        const intent = analyzer.analyze(message);
        expect(intent.priceRange).toEqual({ max: 30000000 });
      });
    });

    it('يجب أن يعيد undefined عند عدم ذكر سعر', () => {
      const intent = analyzer.analyze('بدي شقة في دمشق');
      expect(intent.priceRange).toBeUndefined();
    });
  });

  describe('extractPropertyType', () => {
    it('يجب أن يستخرج نوع العقار', () => {
      const testCases = [
        { message: 'بدي شقة', expected: PropertyType.APARTMENT },
        { message: 'أبحث عن فيلا', expected: PropertyType.VILLA },
        { message: 'بدي أرض', expected: PropertyType.LAND },
        { message: 'محل للإيجار', expected: PropertyType.SHOP },
        { message: 'مكتب للبيع', expected: PropertyType.OFFICE },
        { message: 'مستودع كبير', expected: PropertyType.WAREHOUSE }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.propertyType).toBe(expected);
      });
    });

    it('يجب أن يعيد undefined عند عدم ذكر نوع', () => {
      const intent = analyzer.analyze('بدي عقار في دمشق');
      expect(intent.propertyType).toBeUndefined();
    });
  });

  describe('extractSpecs', () => {
    it('يجب أن يستخرج عدد الغرف', () => {
      const testCases = [
        { message: 'بدي شقة 3 غرف', expected: 3 },
        { message: 'فيلا 5 غرفة', expected: 5 },
        { message: 'شقة بـ 2 غرفه', expected: 2 }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.bedrooms).toBe(expected);
      });
    });

    it('يجب أن يستخرج عدد الحمامات', () => {
      const testCases = [
        { message: 'شقة 2 حمام', expected: 2 },
        { message: 'فيلا 3 حمامات', expected: 3 }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.bathrooms).toBe(expected);
      });
    });

    it('يجب أن يستخرج المساحة', () => {
      const testCases = [
        { message: 'شقة 150 متر', expected: { min: 150 } },
        { message: 'فيلا 300 م²', expected: { min: 300 } },
        { message: 'أرض 500 م2', expected: { min: 500 } }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.area).toEqual(expected);
      });
    });

    it('يجب أن يستخرج مواصفات متعددة', () => {
      const intent = analyzer.analyze('بدي شقة 3 غرف و 2 حمام مساحة 150 متر');
      expect(intent.bedrooms).toBe(3);
      expect(intent.bathrooms).toBe(2);
      expect(intent.area).toEqual({ min: 150 });
    });
  });

  describe('extractFeatures', () => {
    it('يجب أن يستخرج المميزات', () => {
      const testCases = [
        { message: 'شقة مع موقف', expected: ['موقف سيارات'] },
        { message: 'فيلا مع حديقة', expected: ['حديقة'] },
        { message: 'شقة مع مسبح', expected: ['مسبح'] },
        { message: 'عقار مع مصعد', expected: ['مصعد'] },
        { message: 'شقة مفروشة', expected: ['مفروش'] }
      ];

      testCases.forEach(({ message, expected }) => {
        const intent = analyzer.analyze(message);
        expect(intent.features).toEqual(expected);
      });
    });

    it('يجب أن يستخرج مميزات متعددة', () => {
      const intent = analyzer.analyze('شقة مفروشة مع موقف وحديقة ومصعد');
      expect(intent.features).toContain('مفروش');
      expect(intent.features).toContain('موقف سيارات');
      expect(intent.features).toContain('حديقة');
      expect(intent.features).toContain('مصعد');
    });

    it('يجب أن يعيد مصفوفة فارغة عند عدم ذكر مميزات', () => {
      const intent = analyzer.analyze('بدي شقة في دمشق');
      expect(intent.features).toEqual([]);
    });
  });

  describe('analyze - سيناريوهات كاملة', () => {
    it('سيناريو 1: طلب إيجار شقة في المزة', () => {
      const intent = analyzer.analyze('بدي شقة للإيجار في المزة 3 غرف');
      
      expect(intent.type).toBe('rent');
      expect(intent.location).toContain('المزة');
      expect(intent.propertyType).toBe(PropertyType.APARTMENT);
      expect(intent.bedrooms).toBe(3);
    });

    it('سيناريو 2: طلب شراء فيلا بميزانية محددة', () => {
      const intent = analyzer.analyze('بدي شراء فيلا في دمشق عندي ميزانية 100 مليون');
      
      expect(intent.type).toBe('buy');
      expect(intent.location).toContain('دمشق');
      expect(intent.propertyType).toBe(PropertyType.VILLA);
      expect(intent.priceRange).toEqual({ max: 100000000 });
    });

    it('سيناريو 3: طلب معقد مع مواصفات متعددة', () => {
      const intent = analyzer.analyze(
        'بدي شقة للإيجار في المالكي أو أبو رمانة 3 غرف و 2 حمام مساحة 150 متر مفروشة مع موقف وحديقة ميزانية 20 مليون'
      );
      
      expect(intent.type).toBe('rent');
      expect(intent.location).toContain('المالكي');
      expect(intent.location).toContain('أبو رمانة');
      expect(intent.propertyType).toBe(PropertyType.APARTMENT);
      expect(intent.bedrooms).toBe(3);
      expect(intent.bathrooms).toBe(2);
      expect(intent.area).toEqual({ min: 150 });
      expect(intent.features).toContain('مفروش');
      expect(intent.features).toContain('موقف سيارات');
      expect(intent.features).toContain('حديقة');
      expect(intent.priceRange).toEqual({ max: 20000000 });
    });

    it('سيناريو 4: طلب بسيط', () => {
      const intent = analyzer.analyze('بدي شقة');
      
      expect(intent.type).toBe('general_inquiry');
      expect(intent.propertyType).toBe(PropertyType.APARTMENT);
      expect(intent.location).toEqual([]);
    });

    it('سيناريو 5: طلب محل تجاري', () => {
      const intent = analyzer.analyze('بدي محل للإيجار في حلب سعره أقل من 5 مليون');
      
      expect(intent.type).toBe('rent');
      expect(intent.location).toContain('حلب');
      expect(intent.propertyType).toBe(PropertyType.SHOP);
      expect(intent.priceRange).toEqual({ max: 5000000 });
    });
  });

  describe('extractKeywords', () => {
    it('يجب أن يستخرج الكلمات المفتاحية', () => {
      const intent = analyzer.analyze('بدي شقة للإيجار في دمشق مفروشة');
      
      expect(intent.keywords.length).toBeGreaterThan(0);
      expect(intent.keywords.some(k => k.includes('شقة'))).toBe(true);
    });

    it('يجب أن يزيل التكرار', () => {
      const intent = analyzer.analyze('شقة شقة شقة');
      
      const shaqaCount = intent.keywords.filter(k => k.includes('شقة')).length;
      expect(shaqaCount).toBe(1);
    });
  });
});
