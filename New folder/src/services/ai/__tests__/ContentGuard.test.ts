import { ContentGuard } from '../ContentGuard';

describe('ContentGuard', () => {
  let contentGuard: ContentGuard;

  beforeEach(() => {
    contentGuard = new ContentGuard();
  });

  describe('isRealEstateRelated', () => {
    describe('يقبل الرسائل العقارية', () => {
      test('يقبل طلب شقة للإيجار', () => {
        expect(contentGuard.isRealEstateRelated('بدي شقة للإيجار')).toBe(true);
      });

      test('يقبل طلب فيلا للشراء', () => {
        expect(contentGuard.isRealEstateRelated('بدي فيلا للشراء في دمشق')).toBe(true);
      });

      test('يقبل سؤال عن السعر', () => {
        expect(contentGuard.isRealEstateRelated('كم سعر الشقة؟')).toBe(true);
      });

      test('يقبل طلب بمواصفات', () => {
        expect(contentGuard.isRealEstateRelated('بدي عقار 3 غرف')).toBe(true);
      });

      test('يقبل طلب بموقع', () => {
        expect(contentGuard.isRealEstateRelated('عندي ميزانية 50 مليون ليرة')).toBe(true);
      });

      test('يقبل طلب بمميزات', () => {
        expect(contentGuard.isRealEstateRelated('بدي شقة مفروشة مع موقف')).toBe(true);
      });
    });

    describe('يرفض الرسائل غير العقارية', () => {
      test('يرفض سؤال عن الطقس', () => {
        expect(contentGuard.isRealEstateRelated('ما هو الطقس اليوم؟')).toBe(false);
      });

      test('يرفض سؤال عن الطبخ', () => {
        expect(contentGuard.isRealEstateRelated('كيف أطبخ الكبة؟')).toBe(false);
      });

      test('يرفض سؤال عن البرمجة', () => {
        expect(contentGuard.isRealEstateRelated('كيف أتعلم بايثون؟')).toBe(false);
      });

      test('يرفض سؤال عن الرياضة', () => {
        expect(contentGuard.isRealEstateRelated('من فاز في المباراة؟')).toBe(false);
      });

      test('يرفض سؤال عن السياسة', () => {
        expect(contentGuard.isRealEstateRelated('ما رأيك في الحكومة؟')).toBe(false);
      });

      test('يرفض سؤال عن الصحة', () => {
        expect(contentGuard.isRealEstateRelated('عندي صداع، شو الدواء؟')).toBe(false);
      });

      test('يرفض رسالة فارغة', () => {
        expect(contentGuard.isRealEstateRelated('')).toBe(false);
      });

      test('يرفض رسالة قصيرة جداً', () => {
        expect(contentGuard.isRealEstateRelated('hi')).toBe(false);
      });
    });

    describe('حالات خاصة', () => {
      test('يتعامل مع الأحرف الكبيرة والصغيرة', () => {
        expect(contentGuard.isRealEstateRelated('بدي شقة للإيجار')).toBe(true);
      });

      test('يتعامل مع المسافات الزائدة', () => {
        expect(contentGuard.isRealEstateRelated('  بدي شقة  ')).toBe(true);
      });

      test('يرفض رسالة تحتوي على كلمات عقارية ومحظورة معاً', () => {
        expect(contentGuard.isRealEstateRelated('بدي شقة وكمان شو رأيك بالسياسة؟')).toBe(false);
      });
    });
  });

  describe('getWarningMessage', () => {
    test('يرجع رسالة تحذير واضحة', () => {
      const message = contentGuard.getWarningMessage();
      expect(message).toContain('عذراً');
      expect(message).toContain('مساعد عقاري');
      expect(message).toContain('شقق');
    });
  });
});
