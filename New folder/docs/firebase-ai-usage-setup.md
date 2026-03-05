# إعداد Firebase للـ AI Usage Tracking

## نظرة عامة

هذا الدليل يشرح كيفية إعداد Collection `ai_usage` في Firebase Firestore لتتبع استخدام نظام الذكاء الاصطناعي.

## 1. إنشاء Collection

Collection `ai_usage` سيتم إنشاؤه تلقائياً عند أول استخدام، لكن يمكنك إنشاؤه يدوياً:

1. افتح Firebase Console
2. اذهب إلى Firestore Database
3. انقر على "Start collection"
4. اسم الـ Collection: `ai_usage`
5. أضف Document تجريبي (سيتم حذفه لاحقاً)

## 2. هيكل البيانات (Schema)

### Document ID Format
```
{userId}_{date}
```

مثال: `user_123_2024-03-04`

### Document Structure
```typescript
{
  userId: string;           // معرف المستخدم
  date: string;             // التاريخ بصيغة YYYY-MM-DD
  messageCount: number;     // عدد الرسائل المرسلة
  lastMessageAt: Timestamp; // آخر رسالة
  messages: Array<{         // تفاصيل الرسائل
    timestamp: Timestamp;
    intent?: object;
    propertiesFound?: number;
    fromCache?: boolean;
  }>;
  updatedAt: Timestamp;     // آخر تحديث
}
```

### مثال Document
```json
{
  "userId": "user_123",
  "date": "2024-03-04",
  "messageCount": 7,
  "lastMessageAt": "2024-03-04T14:30:00Z",
  "messages": [
    {
      "timestamp": "2024-03-04T10:15:00Z",
      "intent": {
        "type": "rent",
        "location": ["المزة"]
      },
      "propertiesFound": 47,
      "fromCache": false
    }
  ],
  "updatedAt": "2024-03-04T14:30:00Z"
}
```

## 3. إنشاء Indexes

لتحسين الأداء، أنشئ الـ Indexes التالية:

### Index 1: البحث حسب المستخدم والتاريخ
```
Collection: ai_usage
Fields:
  - userId (Ascending)
  - date (Descending)
```

### Index 2: البحث حسب التاريخ
```
Collection: ai_usage
Fields:
  - date (Descending)
  - messageCount (Descending)
```

### كيفية إنشاء Index:
1. اذهب إلى Firestore Console
2. انقر على "Indexes" في القائمة الجانبية
3. انقر على "Create Index"
4. اختر Collection: `ai_usage`
5. أضف الحقول المطلوبة
6. انقر على "Create"

## 4. قواعد الأمان (Security Rules)

أضف القواعد التالية في Firestore Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // AI Usage Collection
    match /ai_usage/{docId} {
      // السماح بالقراءة للمستخدم نفسه فقط
      allow read: if request.auth != null && 
                     docId.matches('^' + request.auth.uid + '_.*');
      
      // السماح بالكتابة للمستخدم نفسه فقط
      allow write: if request.auth != null && 
                      docId.matches('^' + request.auth.uid + '_.*');
      
      // السماح للمسؤولين بالقراءة الكاملة
      allow read: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

## 5. التحقق من الإعداد

بعد الإعداد، تحقق من أن كل شيء يعمل:

### اختبار يدوي:
1. افتح Firestore Console
2. تحقق من وجود Collection `ai_usage`
3. تحقق من وجود الـ Indexes
4. تحقق من قواعد الأمان

### اختبار برمجي:
```typescript
import { rateLimiter } from './services/ai/RateLimiter';

// اختبار الكتابة
await rateLimiter.incrementUsage('test_user');

// اختبار القراءة
const result = await rateLimiter.checkLimit('test_user');
console.log('Usage:', result.current, '/', result.limit);
```

## 6. المراقبة

### مراقبة الاستخدام:
```typescript
// الحصول على إحصائيات آخر 7 أيام
const stats = await rateLimiter.getUsageStats('user_123', 7);
console.log('Usage stats:', stats);
```

### مراقبة الأداء:
- راقب عدد القراءات/الكتابات في Firebase Console
- راقب حجم الـ Collection
- راقب استخدام الـ Indexes

## 7. الصيانة

### تنظيف البيانات القديمة:
يُنصح بحذف البيانات الأقدم من 30 يوم:

```typescript
// Cloud Function للتنظيف التلقائي
export const cleanupOldUsage = functions.pubsub
  .schedule('0 2 * * *') // كل يوم الساعة 2 صباحاً
  .onRun(async (context) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoffDate = thirtyDaysAgo.toISOString().split('T')[0];
    
    const snapshot = await admin.firestore()
      .collection('ai_usage')
      .where('date', '<', cutoffDate)
      .get();
    
    const batch = admin.firestore().batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    
    await batch.commit();
    console.log(`Deleted ${snapshot.size} old usage records`);
  });
```

## 8. استكشاف الأخطاء

### المشكلة: لا يتم حفظ البيانات
- تحقق من قواعد الأمان
- تحقق من صلاحيات المستخدم
- تحقق من اتصال Firebase

### المشكلة: بطء في الأداء
- تحقق من وجود الـ Indexes
- قلل عدد الحقول في `messages` array
- استخدم الـ Cache بشكل أكبر

### المشكلة: تجاوز حدود Firebase
- راقب عدد القراءات/الكتابات
- استخدم الـ Cache لتقليل الطلبات
- نظف البيانات القديمة بانتظام

## 9. التكلفة المتوقعة

### حسابات تقريبية:
- 1000 مستخدم نشط يومياً
- 15 رسالة لكل مستخدم = 15,000 رسالة/يوم
- عمليات الكتابة: 15,000/يوم = 450,000/شهر
- عمليات القراءة: ~30,000/يوم = 900,000/شهر

### التكلفة (حسب أسعار Firebase):
- الكتابة: 450,000 × $0.18/100K = $0.81/شهر
- القراءة: 900,000 × $0.06/100K = $0.54/شهر
- **المجموع**: ~$1.35/شهر

مع الـ Cache، يمكن تقليل التكلفة بنسبة 40-50%.

## 10. الخلاصة

بعد اتباع هذه الخطوات، سيكون لديك:
- ✅ Collection `ai_usage` جاهز
- ✅ Indexes محسّنة للأداء
- ✅ قواعد أمان محكمة
- ✅ نظام مراقبة فعال
- ✅ تكلفة منخفضة

النظام الآن جاهز لتتبع استخدام الذكاء الاصطناعي بكفاءة!
