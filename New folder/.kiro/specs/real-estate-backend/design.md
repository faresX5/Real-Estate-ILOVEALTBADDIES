# وثيقة التصميم التقني: باكند موقع العقارات

## نظرة عامة

باكند موقع العقارات هو نظام متكامل يوفر إدارة شاملة للعقارات مع ميزات الذكاء الاصطناعي لاقتراح العقارات المناسبة. يتضمن النظام إدارة العقارات، نظام حجز متكامل مع الواتساب، لوحة إحصائيات شاملة، وواجهات برمجية متقدمة. النظام مصمم ليكون قابلاً للتوسع ومحسناً للأداء مع استخدام Firebase كقاعدة بيانات رئيسية وDeepSeek API للذكاء الاصطناعي.

## الهيكل المعماري

```mermaid
graph TD
    A[العميل/الواجهة الأمامية] --> B[API Gateway]
    B --> C[خدمة إدارة العقارات]
    B --> D[خدمة الذكاء الاصطناعي]
    B --> E[خدمة الحجز والواتساب]
    B --> F[خدمة الإحصائيات]
    B --> G[خدمة المصادقة]
    
    C --> H[Firebase Firestore]
    D --> I[DeepSeek API]
    E --> H
    F --> H
    G --> H
    
    H --> K[Firebase Storage - الصور]
    
    L[لوحة الإدارة] --> B
```

## مخططات التسلسل

### تسلسل عرض العقارات مع الذكاء الاصطناعي

```mermaid
sequenceDiagram
    participant Client as العميل
    participant API as API Gateway
    participant PropertyService as خدمة العقارات
    participant AIService as خدمة الذكاء الاصطناعي
    participant Firebase as Firebase
    participant DeepSeek as DeepSeek API
    
    Client->>API: طلب العقارات مع المعايير
    API->>PropertyService: استعلام العقارات
    PropertyService->>Firebase: جلب العقارات
    Firebase-->>PropertyService: بيانات العقارات
    PropertyService->>AIService: طلب اقتراحات ذكية
    AIService->>DeepSeek: تحليل المعايير
    DeepSeek-->>AIService: اقتراحات مخصصة
    AIService-->>PropertyService: عقارات مقترحة
    PropertyService-->>API: النتائج النهائية
    API-->>Client: العقارات مع الاقتراحات
```

### تسلسل عملية الحجز

```mermaid
sequenceDiagram
    participant Client as العميل
    participant API as API Gateway
    participant BookingService as خدمة الحجز
    participant Firebase as Firebase
    
    Client->>API: طلب حجز عقار
    API->>BookingService: معالجة الحجز
    BookingService->>Firebase: حفظ بيانات الحجز
    Firebase-->>BookingService: تأكيد الحفظ
    BookingService->>BookingService: إنشاء رابط واتساب مع رسالة
    BookingService-->>API: رابط الواتساب الجاهز
    API-->>Client: رابط الواتساب
```

## المكونات والواجهات

### المكون الأول: خدمة إدارة العقارات

**الغرض**: إدارة شاملة لجميع العقارات مع العمليات الأساسية والبحث المتقدم

**الواجهة**:
```typescript
interface PropertyService {
  getAllProperties(filters?: PropertyFilters): Promise<Property[]>
  getPropertyById(id: string): Promise<Property | null>
  createProperty(property: CreatePropertyRequest): Promise<Property>
  updateProperty(id: string, updates: UpdatePropertyRequest): Promise<Property>
  deleteProperty(id: string): Promise<boolean>
  searchProperties(criteria: SearchCriteria): Promise<Property[]>
  uploadPropertyImages(propertyId: string, images: File[]): Promise<string[]>
}
```

**المسؤوليات**:
- إدارة دورة حياة العقارات الكاملة
- معالجة وتحسين الصور
- تنفيذ البحث المتقدم والفلترة
- التحقق من صحة البيانات والتحديث

### المكون الثاني: خدمة الذكاء الاصطناعي

**الغرض**: تقديم اقتراحات ذكية للعقارات باستخدام DeepSeek API

**الواجهة**:
```typescript
interface AIService {
  getSuggestions(criteria: UserCriteria): Promise<PropertySuggestion[]>
  analyzeUserPreferences(userId: string): Promise<UserProfile>
  generatePropertyDescription(property: Property): Promise<string>
  predictPriceRange(location: string, type: PropertyType): Promise<PriceRange>
}
```

**المسؤوليات**:
- تحليل معايير المستخدم وتفضيلاته
- التواصل مع DeepSeek API لمعالجة الطلبات
- تقديم اقتراحات مخصصة ودقيقة
- تحسين خوارزميات التوصية بناءً على التفاعل
### المكون الثالث: خدمة الحجز والواتساب

**الغرض**: إدارة عمليات الحجز وإنشاء روابط واتساب مع رسائل جاهزة

**الواجهة**:
```typescript
interface BookingService {
  createBooking(booking: BookingRequest): Promise<BookingResult>
  generateWhatsAppMessage(property: Property, booking: BookingRequest): string
  generateWhatsAppLink(phoneNumber: string, message: string): string
  trackBookingStatus(bookingId: string): Promise<BookingStatus>
}
```

**المسؤوليات**:
- معالجة طلبات الحجز وحفظها في Firebase
- إنشاء رسائل واتساب مخصصة ومنسقة حسب العقار
- توليد روابط واتساب مع الرسائل المعدة مسبقاً
- تتبع حالة الحجوزات والإحصائيات

### المكون الرابع: خدمة الإحصائيات

**الغرض**: توفير إحصائيات شاملة ولوحة تحكم للإدارة

**الواجهة**:
```typescript
interface AnalyticsService {
  getPropertyStats(): Promise<PropertyStatistics>
  getPopularAreas(): Promise<AreaPopularity[]>
  getVisitorAnalytics(): Promise<VisitorAnalytics>
  getBookingTrends(): Promise<BookingTrends>
  generateReport(period: TimePeriod): Promise<AnalyticsReport>
}
```

**المسؤوليات**:
- جمع وتحليل بيانات الزيارات والتفاعل
- إنشاء تقارير مفصلة عن الأداء
- تتبع العقارات والمناطق الأكثر طلباً
- توفير رؤى قابلة للتنفيذ للإدارة

## نماذج البيانات

### نموذج العقار

```typescript
interface Property {
  id: string
  title: string
  description: string
  price: number
  currency: string
  location: {
    area: string
    city: string
    coordinates: {
      latitude: number
      longitude: number
    }
  }
  specifications: {
    bedrooms: number
    bathrooms: number
    area: number
    propertyType: PropertyType
    furnished: boolean
  }
  images: string[]
  features: string[]
  contactInfo: {
    agentName: string
    phoneNumber: string
    email: string
  }
  status: PropertyStatus
  createdAt: Date
  updatedAt: Date
}
```

**قواعد التحقق**:
- السعر يجب أن يكون أكبر من صفر
- الصور يجب أن تحتوي على صورة واحدة على الأقل
- معلومات الاتصال مطلوبة ومتحققة

### نموذج الحجز

```typescript
interface Booking {
  id: string
  propertyId: string
  customerInfo: {
    name: string
    phoneNumber: string
    email?: string
  }
  bookingType: BookingType
  preferredDate?: Date
  message?: string
  status: BookingStatus
  whatsappLinkGenerated: boolean
  createdAt: Date
}
```

**قواعد التحقق**:
- رقم الهاتف يجب أن يكون صالحاً
- معرف العقار يجب أن يكون موجوداً
- اسم العميل مطلوب وغير فارغ

## الخوارزميات المفصلة

### خوارزمية البحث الذكي عن العقارات

```pascal
ALGORITHM smartPropertySearch(criteria)
INPUT: criteria من نوع SearchCriteria
OUTPUT: properties من نوع Property[]

PRECONDITIONS:
  - criteria غير فارغ ومتحقق منه
  - قاعدة البيانات متاحة ومتصلة
  - خدمة الذكاء الاصطناعي متاحة

POSTCONDITIONS:
  - النتائج مرتبة حسب الصلة والتفضيلات
  - جميع العقارات المرجعة تطابق المعايير الأساسية
  - النتائج محدودة بالحد الأقصى المحدد

BEGIN
  ASSERT criteria.isValid() = true
  
  // الخطوة الأولى: البحث الأساسي في قاعدة البيانات
  baseResults ← database.searchProperties(criteria.basicFilters)
  
  // الخطوة الثانية: تطبيق الفلاتر المتقدمة
  filteredResults ← []
  FOR each property IN baseResults DO
    ASSERT property.isValid() AND property.status = ACTIVE
    
    IF matchesAdvancedCriteria(property, criteria.advancedFilters) THEN
      filteredResults.add(property)
    END IF
  END FOR
  
  // الخطوة الثالثة: الحصول على اقتراحات الذكاء الاصطناعي
  aiSuggestions ← aiService.getSuggestions(criteria)
  
  // الخطوة الرابعة: دمج النتائج وترتيبها
  finalResults ← mergeAndRankResults(filteredResults, aiSuggestions)
  
  // الخطوة الخامسة: تطبيق الحد الأقصى للنتائج
  limitedResults ← finalResults.take(criteria.maxResults)
  
  ASSERT limitedResults.length <= criteria.maxResults
  ASSERT allResultsMatchCriteria(limitedResults, criteria)
  
  RETURN limitedResults
END

LOOP INVARIANTS:
  - جميع العقارات المعالجة صالحة ونشطة
  - المعايير تبقى ثابتة طوال المعالجة
  - النتائج المؤقتة تحافظ على ترتيب الصلة
```

### خوارزمية إنشاء رسالة الواتساب

```pascal
ALGORITHM generateWhatsAppMessage(property, booking)
INPUT: property من نوع Property, booking من نوع BookingRequest
OUTPUT: message من نوع string

PRECONDITIONS:
  - property موجود وصالح
  - booking يحتوي على معلومات العميل الصحيحة
  - قالب الرسالة متاح

POSTCONDITIONS:
  - الرسالة تحتوي على جميع التفاصيل المطلوبة
  - الرسالة منسقة ومقروءة
  - الرسالة لا تتجاوز حد أحرف الواتساب

BEGIN
  ASSERT property.isValid() AND booking.isValid()
  
  // بناء مكونات الرسالة
  propertyDetails ← formatPropertyDetails(property)
  customerInfo ← formatCustomerInfo(booking.customerInfo)
  bookingInfo ← formatBookingInfo(booking)
  
  // إنشاء الرسالة النهائية
  message ← buildMessage(propertyDetails, customerInfo, bookingInfo)
  
  // التحقق من طول الرسالة
  IF message.length > WHATSAPP_MESSAGE_LIMIT THEN
    message ← truncateMessage(message, WHATSAPP_MESSAGE_LIMIT)
  END IF
  
  ASSERT message.length <= WHATSAPP_MESSAGE_LIMIT
  ASSERT message.contains(property.id) AND message.contains(property.title)
  
  RETURN message
END
```

### خوارزمية تحليل الإحصائيات

```pascal
ALGORITHM analyzePropertyStatistics(timePeriod)
INPUT: timePeriod من نوع TimePeriod
OUTPUT: statistics من نوع PropertyStatistics

PRECONDITIONS:
  - timePeriod صالح ومحدد
  - بيانات الزيارات والحجوزات متاحة
  - قاعدة البيانات متصلة

POSTCONDITIONS:
  - الإحصائيات دقيقة ومحدثة
  - جميع الحسابات صحيحة رياضياً
  - النتائج مرتبة حسب الأهمية

BEGIN
  ASSERT timePeriod.isValid() AND timePeriod.start < timePeriod.end
  
  // جمع البيانات الأساسية
  properties ← database.getPropertiesInPeriod(timePeriod)
  visits ← database.getVisitsInPeriod(timePeriod)
  bookings ← database.getBookingsInPeriod(timePeriod)
  
  // حساب الإحصائيات الأساسية
  totalProperties ← properties.count()
  totalVisits ← visits.count()
  totalBookings ← bookings.count()
  
  // تحليل العقارات الأكثر طلباً
  popularProperties ← []
  FOR each property IN properties DO
    propertyVisits ← visits.filter(v => v.propertyId = property.id).count()
    propertyBookings ← bookings.filter(b => b.propertyId = property.id).count()
    
    popularity ← calculatePopularityScore(propertyVisits, propertyBookings)
    popularProperties.add({property, popularity})
  END FOR
  
  // ترتيب النتائج
  popularProperties.sortByDescending(p => p.popularity)
  
  // تحليل المناطق الأكثر طلباً
  areaStats ← analyzeAreaPopularity(properties, visits, bookings)
  
  // إنشاء التقرير النهائي
  statistics ← {
    totalProperties,
    totalVisits,
    totalBookings,
    popularProperties: popularProperties.take(10),
    popularAreas: areaStats.take(5),
    conversionRate: calculateConversionRate(totalVisits, totalBookings),
    period: timePeriod
  }
  
  ASSERT statistics.conversionRate >= 0 AND statistics.conversionRate <= 1
  ASSERT statistics.popularProperties.length <= 10
  
  RETURN statistics
END
```

## الدوال الرئيسية مع المواصفات الرسمية

### الدالة الأولى: createProperty()

```typescript
function createProperty(propertyData: CreatePropertyRequest): Promise<Property>
```

**الشروط المسبقة:**
- `propertyData` غير فارغ ومتحقق منه
- `propertyData.price` أكبر من صفر
- `propertyData.images` يحتوي على صورة واحدة على الأقل
- `propertyData.contactInfo` صالح ومكتمل

**الشروط اللاحقة:**
- إرجاع كائن Property صالح مع معرف فريد
- العقار محفوظ في قاعدة البيانات
- الصور مرفوعة ومحسنة في Firebase Storage
- تسجيل العملية في سجل النشاطات

**ثوابت الحلقة:** غير قابل للتطبيق (لا توجد حلقات)

### الدالة الثانية: processBooking()

```typescript
function processBooking(bookingRequest: BookingRequest): Promise<BookingResult>
```

**الشروط المسبقة:**
- `bookingRequest` صالح ومكتمل
- `bookingRequest.propertyId` موجود في قاعدة البيانات
- `bookingRequest.customerInfo.phoneNumber` صالح
- العقار متاح للحجز

**الشروط اللاحقة:**
- الحجز محفوظ في قاعدة البيانات مع حالة صحيحة
- رسالة واتساب مُنشأة ومرسلة
- إرجاع رابط واتساب صالح
- تحديث إحصائيات الحجوزات

**ثوابت الحلقة:** 
- لحلقات معالجة الرسائل: جميع الرسائل المعالجة صالحة ومنسقة

### الدالة الثالثة: getAIRecommendations()

```typescript
function getAIRecommendations(userCriteria: UserCriteria): Promise<PropertySuggestion[]>
```

**الشروط المسبقة:**
- `userCriteria` يحتوي على معايير صالحة
- DeepSeek API متاح ومتصل
- المستخدم لديه صلاحية الوصول

**الشروط اللاحقة:**
- إرجاع قائمة اقتراحات مرتبة حسب الصلة
- جميع الاقتراحات تطابق المعايير الأساسية
- النتائج محدودة بالحد الأقصى المسموح
- تسجيل طلب الذكاء الاصطناعي للإحصائيات

**ثوابت الحلقة:**
- لحلقات تصفية النتائج: جميع العقارات المعالجة تطابق المعايير الأساسية
- حالة الاتصال مع API تبقى مستقرة طوال المعالجة

## أمثلة الاستخدام

```typescript
// مثال 1: البحث الأساسي عن العقارات
const searchCriteria = {
  location: { city: "الرياض", area: "الملقا" },
  priceRange: { min: 500000, max: 1000000 },
  propertyType: PropertyType.APARTMENT,
  bedrooms: { min: 2, max: 4 }
}

const properties = await propertyService.searchProperties(searchCriteria)
console.log(`تم العثور على ${properties.length} عقار`)

// مثال 2: معالجة الحجز مع رابط الواتساب
const bookingRequest = {
  propertyId: "prop_123456",
  customerInfo: {
    name: "أحمد محمد",
    phoneNumber: "+966501234567",
    email: "ahmed@example.com"
  },
  bookingType: BookingType.VIEWING,
  preferredDate: new Date("2024-02-15"),
  message: "أرغب في زيارة العقار يوم الخميس"
}

const bookingResult = await bookingService.createBooking(bookingRequest)
if (bookingResult.success) {
  // فتح رابط الواتساب مباشرة
  window.open(bookingResult.whatsappLink, '_blank')
}

// مثال 3: الحصول على اقتراحات الذكاء الاصطناعي
const userCriteria = {
  budget: 800000,
  preferredAreas: ["الملقا", "النرجس", "الياسمين"],
  familySize: 4,
  workLocation: { latitude: 24.7136, longitude: 46.6753 },
  preferences: ["قريب من المدارس", "موقف سيارات", "حديقة"]
}

const suggestions = await aiService.getSuggestions(userCriteria)
suggestions.forEach(suggestion => {
  console.log(`${suggestion.property.title} - درجة التطابق: ${suggestion.matchScore}%`)
})

// مثال 4: إنشاء تقرير إحصائي
const timePeriod = {
  start: new Date("2024-01-01"),
  end: new Date("2024-01-31")
}

const analytics = await analyticsService.generateReport(timePeriod)
console.log(`إجمالي الزيارات: ${analytics.totalVisits}`)
console.log(`معدل التحويل: ${analytics.conversionRate * 100}%`)
console.log(`أكثر المناطق طلباً: ${analytics.popularAreas[0].name}`)
```

## خصائص الصحة والاتساق

### خاصية الاتساق في البيانات

```typescript
// خاصية: جميع العقارات النشطة يجب أن تحتوي على صور صالحة
∀ property ∈ activeProperties: 
  property.status = ACTIVE ⟹ 
  (property.images.length > 0 ∧ ∀ image ∈ property.images: isValidImageUrl(image))
```

### خاصية صحة الحجوزات

```typescript
// خاصية: جميع الحجوزات الناجحة يجب أن ترتبط بعقارات موجودة
∀ booking ∈ successfulBookings:
  booking.status = CONFIRMED ⟹ 
  ∃ property ∈ properties: property.id = booking.propertyId ∧ property.status = ACTIVE
```

### خاصية دقة الإحصائيات

```typescript
// خاصية: مجموع إحصائيات المناطق يجب أن يساوي إجمالي الزيارات
∀ period ∈ reportingPeriods:
  let totalVisits = getTotalVisits(period)
  let areaVisits = getAreaStatistics(period).map(area => area.visits).sum()
  totalVisits = areaVisits
```

## معالجة الأخطاء

### سيناريو الخطأ الأول: فشل الاتصال بـ DeepSeek API

**الحالة**: عدم توفر خدمة الذكاء الاصطناعي أو انقطاع الاتصال
**الاستجابة**: العودة للبحث التقليدي مع تسجيل الخطأ وإشعار المدير
**الاسترداد**: إعادة المحاولة مع تأخير تدريجي، استخدام نتائج مخزنة مؤقتاً

### سيناريو الخطأ الثاني: فشل رفع الصور

**الحالة**: خطأ في رفع الصور إلى Firebase Storage
**الاستجابة**: حفظ العقار بدون صور مع تعليم الحالة كـ "صور مفقودة"
**الاسترداد**: إعادة محاولة رفع الصور في الخلفية، إشعار المستخدم بالحالة

### سيناريو الخطأ الثالث: خطأ في إنشاء رابط الواتساب

**الحالة**: فشل في توليد رابط الواتساب أو تنسيق الرسالة
**الاستجابة**: حفظ الحجز مع تعليم حالة "رابط معلق" وتوفير رابط بديل
**الاسترداد**: إعادة توليد الرابط يدوياً من لوحة الإدارة، عرض معلومات الاتصال البديلة

## استراتيجية الاختبار

### منهج اختبار الوحدة

اختبار كل مكون بشكل منفصل مع التركيز على:
- صحة منطق الأعمال والحسابات
- معالجة الحالات الاستثنائية والأخطاء
- التحقق من الشروط المسبقة واللاحقة
- اختبار حدود المدخلات والمخرجات

### منهج الاختبار القائم على الخصائص

**مكتبة الاختبار**: fast-check (للـ TypeScript/JavaScript)

**خصائص للاختبار**:
- خاصية البحث: نتائج البحث تطابق المعايير دائماً
- خاصية الحجز: الحجوزات الناجحة تحتوي على جميع البيانات المطلوبة
- خاصية الإحصائيات: مجموع الإحصائيات الفرعية يساوي الإجمالي
- خاصية الذكاء الاصطناعي: الاقتراحات مرتبة حسب درجة التطابق

### منهج اختبار التكامل

اختبار التفاعل بين المكونات المختلفة:
- تكامل خدمة العقارات مع Firebase
- تكامل خدمة الذكاء الاصطناعي مع DeepSeek API
- تكامل خدمة الحجز مع واجهة الواتساب
- تكامل خدمة الإحصائيات مع جميع مصادر البيانات

## اعتبارات الأداء

- **التخزين المؤقت**: استخدام Redis لتخزين نتائج البحث الشائعة والإحصائيات
- **فهرسة قاعدة البيانات**: إنشاء فهارس مركبة للبحث السريع حسب الموقع والسعر
- **ضغط الصور**: تحسين الصور تلقائياً عند الرفع لتقليل أوقات التحميل
- **التحميل التدريجي**: تحميل الصور والبيانات الثقيلة عند الطلب
- **حد الاستعلامات**: تحديد حد أقصى لنتائج البحث لتجنب الحمل الزائد

## اعتبارات الأمان

- **مصادقة JWT**: استخدام رموز JWT لمصادقة المستخدمين والمديرين
- **تشفير البيانات**: تشفير البيانات الحساسة مثل معلومات الاتصال
- **تحديد المعدل**: تطبيق حدود على طلبات API لمنع الإساءة
- **التحقق من المدخلات**: فحص وتنظيف جميع المدخلات لمنع الهجمات
- **مراجعة الأنشطة**: تسجيل جميع العمليات الحساسة للمراجعة

## لغة البرمجة والتقنيات

**لغة البرمجة الأساسية**: Node.js مع TypeScript
**إطار العمل**: Express.js
**قاعدة البيانات**: Firebase Firestore
**التخزين**: Firebase Storage للصور
**الذكاء الاصطناعي**: DeepSeek API

## التبعيات

- **Firebase Admin SDK**: لإدارة قاعدة البيانات والتخزين
- **DeepSeek API Client**: للتكامل مع خدمة الذكاء الاصطناعي
- **Express.js**: إطار عمل الخادم الرئيسي
- **TypeScript**: لغة البرمجة الأساسية مع Node.js
- **Jest**: إطار عمل الاختبار
- **Redis**: للتخزين المؤقت والجلسات (اختياري)
- **Sharp**: لمعالجة وتحسين الصور
- **Joi**: للتحقق من صحة البيانات
- **Winston**: لتسجيل الأحداث والأخطاء
- **Cors**: للتعامل مع طلبات المتصفح
- **Helmet**: لتعزيز الأمان