/**
 * IntentAnalyzer - محلل النية
 * يستخرج المعايير والتفاصيل من رسالة المستخدم
 */

export enum PropertyType {
  APARTMENT = 'APARTMENT',
  VILLA = 'VILLA',
  LAND = 'LAND',
  SHOP = 'SHOP',
  OFFICE = 'OFFICE',
  WAREHOUSE = 'WAREHOUSE'
}

export interface UserIntent {
  type: 'rent' | 'buy' | 'general_inquiry';
  location?: string[];
  priceRange?: { min?: number; max?: number };
  propertyType?: PropertyType;
  bedrooms?: number;
  bathrooms?: number;
  area?: { min?: number; max?: number };
  features?: string[];
  keywords: string[];
}

export class IntentAnalyzer {
  // المدن السورية الرئيسية
  private readonly SYRIAN_CITIES = [
    'دمشق', 'حلب', 'حمص', 'حماة', 'اللاذقية', 'طرطوس', 'السويداء',
    'درعا', 'دير الزور', 'الرقة', 'إدلب', 'القامشلي', 'الحسكة'
  ];

  // أحياء دمشق
  private readonly DAMASCUS_AREAS = [
    'المزة', 'المالكي', 'أبو رمانة', 'المهاجرين', 'القصاع', 'كفرسوسة',
    'المزرعة', 'الشعلان', 'الروضة', 'المتحلق', 'برزة', 'دمر', 'جرمانا',
    'القدم', 'الميدان', 'باب توما', 'القصور', 'ركن الدين'
  ];

  // أحياء حلب
  private readonly ALEPPO_AREAS = [
    'الفرقان', 'الشهباء', 'الحمدانية', 'الفيض', 'السليمانية', 'العزيزية'
  ];

  // أحياء اللاذقية
  private readonly LATAKIA_AREAS = [
    'الزراعة', 'الرمل الجنوبي', 'الرمل الشمالي', 'الصليبة'
  ];

  // كل المواقع
  private readonly ALL_LOCATIONS = [
    ...this.SYRIAN_CITIES,
    ...this.DAMASCUS_AREAS,
    ...this.ALEPPO_AREAS,
    ...this.LATAKIA_AREAS
  ];

  /**
   * تحليل رسالة المستخدم واستخراج النية
   */
  analyze(message: string): UserIntent {
    const lowerMessage = message.toLowerCase();
    const priceRange = this.extractPriceRange(lowerMessage);
    const propertyType = this.extractPropertyType(lowerMessage);

    const intent: UserIntent = {
      type: this.extractType(lowerMessage),
      location: this.extractLocations(lowerMessage),
      ...this.extractSpecs(lowerMessage),
      features: this.extractFeatures(lowerMessage),
      keywords: this.extractKeywords(lowerMessage)
    };

    if (priceRange) {
      intent.priceRange = priceRange;
    }

    if (propertyType) {
      intent.propertyType = propertyType;
    }

    return intent;
  }

  /**
   * استخراج نوع الطلب (إيجار/شراء)
   */
  private extractType(message: string): 'rent' | 'buy' | 'general_inquiry' {
    const rentKeywords = ['إيجار', 'أجار', 'استئجار', 'مستأجر', 'للإيجار', 'اجار', 'ايجار'];
    const buyKeywords = ['شراء', 'بيع', 'ملك', 'تملك', 'للبيع', 'شري', 'بشتري', 'اشتري'];

    const hasRent = rentKeywords.some(k => message.includes(k));
    const hasBuy = buyKeywords.some(k => message.includes(k));

    if (hasRent && !hasBuy) return 'rent';
    if (hasBuy && !hasRent) return 'buy';
    return 'general_inquiry';
  }

  /**
   * استخراج المواقع (مدن وأحياء)
   */
  private extractLocations(message: string): string[] {
    const locations: string[] = [];

    for (const location of this.ALL_LOCATIONS) {
      if (message.includes(location.toLowerCase())) {
        locations.push(location);
      }
    }

    return locations;
  }

  /**
   * استخراج النطاق السعري بالليرة السورية
   */
  private extractPriceRange(message: string): { min?: number; max?: number } | undefined {
    const priceRange: { min?: number; max?: number } = {};

    // البحث عن أنماط مثل "50 مليون" أو "5 ملايين"
    const patterns = [
      { regex: /(\d+)\s*مليون/g, multiplier: 1000000 },
      { regex: /(\d+)\s*ملايين/g, multiplier: 1000000 },
      { regex: /(\d+)\s*ألف/g, multiplier: 1000 },
      { regex: /(\d+)\s*الف/g, multiplier: 1000 },
      { regex: /(\d+)\s*ليرة/g, multiplier: 1 },
      { regex: /(\d+)\s*ل\.س/g, multiplier: 1 }
    ];

    for (const pattern of patterns) {
      const matches = Array.from(message.matchAll(pattern.regex));
      for (const match of matches) {
        if (!match[1]) continue;
        
        const amount = parseInt(match[1]) * pattern.multiplier;

        // تحديد إذا كان حد أدنى أو أقصى
        const matchIndex = match.index ?? 0;
        const beforeMatch = message.substring(0, matchIndex);
        if (beforeMatch.includes('أقل من') || beforeMatch.includes('حتى') || beforeMatch.includes('لحد')) {
          priceRange.max = amount;
        } else if (beforeMatch.includes('أكثر من') || beforeMatch.includes('فوق') || beforeMatch.includes('من')) {
          priceRange.min = amount;
        } else {
          // افتراضياً: حد أقصى (ميزانية)
          priceRange.max = amount;
        }
      }
    }

    return Object.keys(priceRange).length > 0 ? priceRange : undefined;
  }

  /**
   * استخراج نوع العقار
   */
  private extractPropertyType(message: string): PropertyType | undefined {
    const typeMap: { [key: string]: PropertyType } = {
      'شقة': PropertyType.APARTMENT,
      'شقه': PropertyType.APARTMENT,
      'فيلا': PropertyType.VILLA,
      'فيله': PropertyType.VILLA,
      'أرض': PropertyType.LAND,
      'ارض': PropertyType.LAND,
      'محل': PropertyType.SHOP,
      'محلات': PropertyType.SHOP,
      'مكتب': PropertyType.OFFICE,
      'مكاتب': PropertyType.OFFICE,
      'مستودع': PropertyType.WAREHOUSE,
      'مخزن': PropertyType.WAREHOUSE
    };

    for (const [keyword, type] of Object.entries(typeMap)) {
      if (message.includes(keyword)) {
        return type;
      }
    }

    return undefined;
  }

  /**
   * استخراج المواصفات (غرف، حمامات، مساحة)
   */
  private extractSpecs(message: string): {
    bedrooms?: number;
    bathrooms?: number;
    area?: { min?: number; max?: number };
  } {
    const specs: any = {};

    // عدد الغرف
    const bedroomPatterns = [
      /(\d+)\s*غرف/,
      /(\d+)\s*غرفة/,
      /(\d+)\s*غرفه/
    ];

    for (const pattern of bedroomPatterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        specs.bedrooms = parseInt(match[1]);
        break;
      }
    }

    // عدد الحمامات
    const bathroomPatterns = [
      /(\d+)\s*حمام/,
      /(\d+)\s*حمامات/
    ];

    for (const pattern of bathroomPatterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        specs.bathrooms = parseInt(match[1]);
        break;
      }
    }

    // المساحة
    const areaPatterns = [
      /(\d+)\s*متر/,
      /(\d+)\s*م²/,
      /(\d+)\s*م2/
    ];

    for (const pattern of areaPatterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        specs.area = { min: parseInt(match[1]) };
        break;
      }
    }

    return specs;
  }

  /**
   * استخراج المميزات
   */
  private extractFeatures(message: string): string[] {
    const features: string[] = [];

    const featureMap: { [key: string]: string } = {
      'موقف': 'موقف سيارات',
      'مواقف': 'موقف سيارات',
      'حديقة': 'حديقة',
      'حديقه': 'حديقة',
      'مسبح': 'مسبح',
      'مصعد': 'مصعد',
      'أمن': 'أمن',
      'امن': 'أمن',
      'مفروش': 'مفروش',
      'مفروشة': 'مفروش',
      'تدفئة': 'تدفئة',
      'تكييف': 'تكييف',
      'بلكون': 'بلكون',
      'شرفة': 'شرفة'
    };

    for (const [keyword, feature] of Object.entries(featureMap)) {
      if (message.includes(keyword) && !features.includes(feature)) {
        features.push(feature);
      }
    }

    return features;
  }

  /**
   * استخراج الكلمات المفتاحية
   */
  private extractKeywords(message: string): string[] {
    const keywords: string[] = [];
    const words = message.split(/\s+/);

    const importantWords = [
      'عقار', 'شقة', 'فيلا', 'أرض', 'محل', 'مكتب',
      'إيجار', 'شراء', 'بيع', 'سعر', 'موقع', 'منطقة',
      'غرف', 'حمام', 'مساحة', 'مفروش', 'حديقة', 'مسبح'
    ];

    for (const word of words) {
      const cleanWord = word.replace(/[^\u0600-\u06FF]/g, '');
      if (importantWords.some(iw => cleanWord.includes(iw))) {
        keywords.push(cleanWord);
      }
    }

    return [...new Set(keywords)]; // إزالة التكرار
  }
}
