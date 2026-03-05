import Joi from 'joi';
import { 
  CreatePropertyRequest, 
  UpdatePropertyRequest, 
  BookingRequest, 
  PropertyType, 
  BookingType,
  ListingType,
  PropertyStatus,
  BookingStatus,
  RentDetails,
  PropertyImageData,
  UserCriteria,
  PropertyFilters,
  SearchCriteria,
  CustomerInfo,
  SystemSettings,
  Notification
} from '../types';

// ================================
// مخططات التحقق من صحة البيانات الأساسية
// ================================

// مخطط تفاصيل الإيجار
export const rentDetailsSchema = Joi.object<RentDetails>({
  monthlyRent: Joi.number().positive().required().messages({
    'number.positive': 'الإيجار الشهري يجب أن يكون أكبر من صفر',
    'any.required': 'الإيجار الشهري مطلوب'
  }),
  minRentalPeriod: Joi.number().integer().min(1).max(60).required().messages({
    'number.min': 'أقل مدة للإيجار يجب أن تكون شهر واحد على الأقل',
    'number.max': 'أقل مدة للإيجار يجب أن تكون أقل من 60 شهر',
    'any.required': 'أقل مدة للإيجار مطلوبة'
  }),
  deposit: Joi.number().positive().messages({
    'number.positive': 'مبلغ التأمين يجب أن يكون أكبر من صفر'
  })
});

// مخطط بيانات الصورة
export const propertyImageSchema = Joi.object<PropertyImageData>({
  url: Joi.string().uri().required().messages({
    'string.uri': 'رابط الصورة غير صحيح',
    'any.required': 'رابط الصورة مطلوب'
  }),
  publicId: Joi.string().required().messages({
    'any.required': 'معرف الصورة مطلوب'
  }),
  thumbnailUrl: Joi.string().uri().required().messages({
    'string.uri': 'رابط الصورة المصغرة غير صحيح',
    'any.required': 'رابط الصورة المصغرة مطلوب'
  }),
  mediumUrl: Joi.string().uri().required().messages({
    'string.uri': 'رابط الصورة المتوسطة غير صحيح',
    'any.required': 'رابط الصورة المتوسطة مطلوب'
  }),
  largeUrl: Joi.string().uri().required().messages({
    'string.uri': 'رابط الصورة الكبيرة غير صحيح',
    'any.required': 'رابط الصورة الكبيرة مطلوب'
  }),
  uploadedAt: Joi.date().required().messages({
    'any.required': 'تاريخ رفع الصورة مطلوب'
  })
});

// ================================
// مخططات التحقق من العقارات
// ================================

// Property validation schemas
export const createPropertySchema = Joi.object<CreatePropertyRequest>({
  title: Joi.string().min(3).max(200).required().messages({
    'string.min': 'عنوان العقار يجب أن يكون 3 أحرف على الأقل',
    'string.max': 'عنوان العقار يجب أن يكون أقل من 200 حرف',
    'any.required': 'عنوان العقار مطلوب'
  }),
  
  description: Joi.string().min(10).max(2000).required().messages({
    'string.min': 'وصف العقار يجب أن يكون 10 أحرف على الأقل',
    'string.max': 'وصف العقار يجب أن يكون أقل من 2000 حرف',
    'any.required': 'وصف العقار مطلوب'
  }),
  
  listingType: Joi.string().valid(...Object.values(ListingType)).required().messages({
    'any.only': 'نوع الإعلان يجب أن يكون للبيع أو للإيجار',
    'any.required': 'نوع الإعلان مطلوب'
  }),
  
  price: Joi.when('listingType', {
    is: ListingType.SALE,
    then: Joi.number().positive().messages({
      'number.positive': 'سعر العقار يجب أن يكون أكبر من صفر'
    }),
    otherwise: Joi.number().positive().messages({
      'number.positive': 'سعر العقار يجب أن يكون أكبر من صفر'
    })
  }),
  
  currency: Joi.string().valid('SAR', 'USD', 'EUR', 'AED').default('SAR'),
  
  rentDetails: Joi.when('listingType', {
    is: ListingType.RENT,
    then: rentDetailsSchema,
    otherwise: Joi.forbidden().messages({
      'any.unknown': 'تفاصيل الإيجار متاحة فقط للعقارات المؤجرة'
    })
  }),
  
  location: Joi.object({
    area: Joi.string().min(2).max(100).messages({
      'string.min': 'اسم المنطقة يجب أن يكون حرفين على الأقل',
      'string.max': 'اسم المنطقة يجب أن يكون أقل من 100 حرف'
    }),
    city: Joi.string().min(2).max(100).messages({
      'string.min': 'اسم المدينة يجب أن يكون حرفين على الأقل',
      'string.max': 'اسم المدينة يجب أن يكون أقل من 100 حرف'
    }),
    coordinates: Joi.object({
      latitude: Joi.number().min(-90).max(90).messages({
        'number.min': 'خط العرض يجب أن يكون بين -90 و 90',
        'number.max': 'خط العرض يجب أن يكون بين -90 و 90'
      }),
      longitude: Joi.number().min(-180).max(180).messages({
        'number.min': 'خط الطول يجب أن يكون بين -180 و 180',
        'number.max': 'خط الطول يجب أن يكون بين -180 و 180'
      })
    })
  }),
  
  specifications: Joi.object({
    bedrooms: Joi.number().integer().min(0).max(20).messages({
      'number.min': 'عدد غرف النوم لا يمكن أن يكون سالباً',
      'number.max': 'عدد غرف النوم يجب أن يكون أقل من 20'
    }),
    bathrooms: Joi.number().integer().min(0).max(20).messages({
      'number.min': 'عدد دورات المياه لا يمكن أن يكون سالباً',
      'number.max': 'عدد دورات المياه يجب أن يكون أقل من 20'
    }),
    area: Joi.number().positive().messages({
      'number.positive': 'مساحة العقار يجب أن تكون أكبر من صفر'
    }),
    propertyType: Joi.string().valid(...Object.values(PropertyType)).messages({
      'any.only': 'نوع العقار غير صحيح'
    }),
    furnished: Joi.boolean()
  }),
  
  features: Joi.array().items(
    Joi.string().min(2).max(100).messages({
      'string.min': 'الميزة يجب أن تكون حرفين على الأقل',
      'string.max': 'الميزة يجب أن تكون أقل من 100 حرف'
    })
  ).default([]),
  
  contactInfo: Joi.object({
    agentName: Joi.string().min(2).max(100).messages({
      'string.min': 'اسم الوكيل يجب أن يكون حرفين على الأقل',
      'string.max': 'اسم الوكيل يجب أن يكون أقل من 100 حرف'
    }),
    phoneNumber: Joi.string().pattern(/^(\+966|0)?[5][0-9]{8}$/).messages({
      'string.pattern.base': 'رقم الهاتف غير صحيح (يجب أن يكون رقم سعودي صحيح)'
    }),
    email: Joi.string().email().messages({
      'string.email': 'البريد الإلكتروني غير صحيح'
    })
  })
});

export const updatePropertySchema = Joi.object<UpdatePropertyRequest>({
  title: Joi.string().min(3).max(200).messages({
    'string.min': 'عنوان العقار يجب أن يكون 3 أحرف على الأقل',
    'string.max': 'عنوان العقار يجب أن يكون أقل من 200 حرف'
  }),
  
  description: Joi.string().min(10).max(2000).messages({
    'string.min': 'وصف العقار يجب أن يكون 10 أحرف على الأقل',
    'string.max': 'وصف العقار يجب أن يكون أقل من 2000 حرف'
  }),
  
  listingType: Joi.string().valid(...Object.values(ListingType)).messages({
    'any.only': 'نوع الإعلان يجب أن يكون للبيع أو للإيجار'
  }),
  
  price: Joi.number().positive().messages({
    'number.positive': 'سعر العقار يجب أن يكون أكبر من صفر'
  }),
  
  currency: Joi.string().valid('SAR', 'USD', 'EUR', 'AED'),
  
  rentDetails: rentDetailsSchema,
  
  location: Joi.object({
    area: Joi.string().min(2).max(100),
    city: Joi.string().min(2).max(100),
    coordinates: Joi.object({
      latitude: Joi.number().min(-90).max(90),
      longitude: Joi.number().min(-180).max(180)
    })
  }),
  
  specifications: Joi.object({
    bedrooms: Joi.number().integer().min(0).max(20),
    bathrooms: Joi.number().integer().min(0).max(20),
    area: Joi.number().positive(),
    propertyType: Joi.string().valid(...Object.values(PropertyType)),
    furnished: Joi.boolean()
  }),
  
  features: Joi.array().items(
    Joi.string().min(2).max(100)
  ),
  
  contactInfo: Joi.object({
    agentName: Joi.string().min(2).max(100),
    phoneNumber: Joi.string().pattern(/^(\+966|0)?[5][0-9]{8}$/),
    email: Joi.string().email()
  }),
  
  status: Joi.string().valid(...Object.values(PropertyStatus)).messages({
    'any.only': 'حالة العقار غير صحيحة'
  })
});

// ================================
// مخططات التحقق من الحجوزات
// ================================

// Customer info validation schema
export const customerInfoSchema = Joi.object<CustomerInfo>({
  name: Joi.string().min(2).max(100).required().messages({
    'string.min': 'اسم العميل يجب أن يكون حرفين على الأقل',
    'string.max': 'اسم العميل يجب أن يكون أقل من 100 حرف',
    'any.required': 'اسم العميل مطلوب'
  }),
  phoneNumber: Joi.string().pattern(/^(\+966|0)?[5][0-9]{8}$/).required().messages({
    'string.pattern.base': 'رقم الهاتف غير صحيح (يجب أن يكون رقم سعودي صحيح)',
    'any.required': 'رقم الهاتف مطلوب'
  }),
  email: Joi.string().email().messages({
    'string.email': 'البريد الإلكتروني غير صحيح'
  })
});

// Booking validation schema
export const bookingRequestSchema = Joi.object<BookingRequest>({
  propertyId: Joi.string().min(1).required().messages({
    'string.min': 'معرف العقار غير صحيح',
    'any.required': 'معرف العقار مطلوب'
  }),
  
  customerInfo: customerInfoSchema.required().messages({
    'any.required': 'معلومات العميل مطلوبة'
  }),
  
  bookingType: Joi.string().valid(...Object.values(BookingType)).required().messages({
    'any.only': 'نوع الحجز غير صحيح',
    'any.required': 'نوع الحجز مطلوب'
  }),
  
  preferredDate: Joi.date().min('now').messages({
    'date.min': 'التاريخ المفضل يجب أن يكون في المستقبل'
  }),
  
  message: Joi.string().max(500).messages({
    'string.max': 'الرسالة يجب أن تكون أقل من 500 حرف'
  })
});

// ================================
// مخططات التحقق من البحث والفلترة
// ================================

// Property filters validation schema
export const propertyFiltersSchema = Joi.object<PropertyFilters>({
  listingType: Joi.string().valid(...Object.values(ListingType)),
  
  priceRange: Joi.object({
    min: Joi.number().positive(),
    max: Joi.number().positive().greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى للسعر يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  rentRange: Joi.object({
    min: Joi.number().positive(),
    max: Joi.number().positive().greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى للإيجار يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  location: Joi.object({
    city: Joi.string().min(2).max(100),
    area: Joi.string().min(2).max(100)
  }),
  
  propertyType: Joi.string().valid(...Object.values(PropertyType)),
  
  bedrooms: Joi.object({
    min: Joi.number().integer().min(0),
    max: Joi.number().integer().min(0).greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى لغرف النوم يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  bathrooms: Joi.object({
    min: Joi.number().integer().min(0),
    max: Joi.number().integer().min(0).greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى لدورات المياه يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  area: Joi.object({
    min: Joi.number().positive(),
    max: Joi.number().positive().greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى للمساحة يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  furnished: Joi.boolean(),
  status: Joi.string().valid(...Object.values(PropertyStatus)),
  minRentalPeriod: Joi.number().integer().min(1).max(60)
});

// Search criteria validation schema
export const searchCriteriaSchema = Joi.object<SearchCriteria>({
  // Include all PropertyFilters fields
  listingType: Joi.string().valid(...Object.values(ListingType)),
  
  priceRange: Joi.object({
    min: Joi.number().positive(),
    max: Joi.number().positive().greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى للسعر يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  rentRange: Joi.object({
    min: Joi.number().positive(),
    max: Joi.number().positive().greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى للإيجار يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  location: Joi.object({
    city: Joi.string().min(2).max(100),
    area: Joi.string().min(2).max(100)
  }),
  
  propertyType: Joi.string().valid(...Object.values(PropertyType)),
  
  bedrooms: Joi.object({
    min: Joi.number().integer().min(0),
    max: Joi.number().integer().min(0).greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى لغرف النوم يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  bathrooms: Joi.object({
    min: Joi.number().integer().min(0),
    max: Joi.number().integer().min(0).greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى لدورات المياه يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  area: Joi.object({
    min: Joi.number().positive(),
    max: Joi.number().positive().greater(Joi.ref('min')).messages({
      'number.greater': 'الحد الأقصى للمساحة يجب أن يكون أكبر من الحد الأدنى'
    })
  }),
  
  furnished: Joi.boolean(),
  status: Joi.string().valid(...Object.values(PropertyStatus)),
  minRentalPeriod: Joi.number().integer().min(1).max(60),
  
  // Additional SearchCriteria fields
  maxResults: Joi.number().integer().min(1).max(100).default(20).messages({
    'number.min': 'الحد الأقصى للنتائج يجب أن يكون 1 على الأقل',
    'number.max': 'الحد الأقصى للنتائج يجب أن يكون 100 أو أقل'
  }),
  
  sortBy: Joi.string().valid('price', 'area', 'createdAt').default('createdAt'),
  
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

// ================================
// مخططات التحقق من الذكاء الاصطناعي
// ================================

// User criteria validation schema
export const userCriteriaSchema = Joi.object<UserCriteria>({
  budget: Joi.number().positive().messages({
    'number.positive': 'الميزانية يجب أن تكون أكبر من صفر'
  }),
  
  preferredAreas: Joi.array().items(
    Joi.string().min(2).max(100)
  ).min(1).messages({
    'array.min': 'يجب تحديد منطقة واحدة على الأقل'
  }),
  
  familySize: Joi.number().integer().min(1).max(20).messages({
    'number.min': 'حجم العائلة يجب أن يكون 1 على الأقل',
    'number.max': 'حجم العائلة يجب أن يكون 20 أو أقل'
  }),
  
  workLocation: Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required()
  }),
  
  preferences: Joi.array().items(
    Joi.string().min(2).max(100)
  ).default([])
});

// ================================
// مخططات التحقق من الإعدادات والإشعارات
// ================================

// System settings validation schema
export const systemSettingsSchema = Joi.object<SystemSettings>({
  id: Joi.string().required(),
  
  whatsappSettings: Joi.object({
    defaultPhoneNumber: Joi.string().pattern(/^(\+966|0)?[5][0-9]{8}$/).required().messages({
      'string.pattern.base': 'رقم الواتساب الافتراضي غير صحيح'
    }),
    messageTemplate: Joi.string().min(10).max(1000).required().messages({
      'string.min': 'قالب الرسالة يجب أن يكون 10 أحرف على الأقل',
      'string.max': 'قالب الرسالة يجب أن يكون أقل من 1000 حرف'
    }),
    businessName: Joi.string().min(2).max(100).required().messages({
      'string.min': 'اسم الشركة يجب أن يكون حرفين على الأقل',
      'string.max': 'اسم الشركة يجب أن يكون أقل من 100 حرف'
    })
  }).required(),
  
  aiSettings: Joi.object({
    deepseekApiKey: Joi.string().min(10).required().messages({
      'string.min': 'مفتاح DeepSeek API غير صحيح'
    }),
    maxSuggestions: Joi.number().integer().min(1).max(50).default(10),
    confidenceThreshold: Joi.number().min(0).max(1).default(0.7)
  }).required(),
  
  imageSettings: Joi.object({
    maxFileSize: Joi.number().integer().min(1024).max(10485760).default(5242880), // 5MB default
    allowedFormats: Joi.array().items(
      Joi.string().valid('jpeg', 'jpg', 'png', 'webp')
    ).min(1).default(['jpeg', 'jpg', 'png', 'webp']),
    compressionQuality: Joi.number().min(10).max(100).default(80)
  }).required(),
  
  updatedAt: Joi.date().required()
});

// Notification validation schema
export const notificationSchema = Joi.object<Notification>({
  id: Joi.string().required(),
  
  type: Joi.string().valid('info', 'warning', 'error', 'success').required().messages({
    'any.only': 'نوع الإشعار يجب أن يكون أحد القيم المحددة'
  }),
  
  title: Joi.string().min(3).max(100).required().messages({
    'string.min': 'عنوان الإشعار يجب أن يكون 3 أحرف على الأقل',
    'string.max': 'عنوان الإشعار يجب أن يكون أقل من 100 حرف'
  }),
  
  message: Joi.string().min(5).max(500).required().messages({
    'string.min': 'رسالة الإشعار يجب أن تكون 5 أحرف على الأقل',
    'string.max': 'رسالة الإشعار يجب أن تكون أقل من 500 حرف'
  }),
  
  userId: Joi.string(),
  isRead: Joi.boolean().default(false),
  createdAt: Joi.date().required(),
  expiresAt: Joi.date().greater('now')
});

// ================================
// دوال المساعدة للتحقق من صحة البيانات
// ================================

export const validateCreateProperty = (data: unknown): { error?: Joi.ValidationError | undefined; value?: CreatePropertyRequest } => {
  const result = createPropertySchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateUpdateProperty = (data: unknown): { error?: Joi.ValidationError | undefined; value?: UpdatePropertyRequest } => {
  const result = updatePropertySchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateBookingRequest = (data: unknown): { error?: Joi.ValidationError | undefined; value?: BookingRequest } => {
  const result = bookingRequestSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateCustomerInfo = (data: unknown): { error?: Joi.ValidationError | undefined; value?: CustomerInfo } => {
  const result = customerInfoSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validatePropertyFilters = (data: unknown): { error?: Joi.ValidationError | undefined; value?: PropertyFilters } => {
  const result = propertyFiltersSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateSearchCriteria = (data: unknown): { error?: Joi.ValidationError | undefined; value?: SearchCriteria } => {
  const result = searchCriteriaSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateUserCriteria = (data: unknown): { error?: Joi.ValidationError | undefined; value?: UserCriteria } => {
  const result = userCriteriaSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateRentDetails = (data: unknown): { error?: Joi.ValidationError | undefined; value?: RentDetails } => {
  const result = rentDetailsSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validatePropertyImage = (data: unknown): { error?: Joi.ValidationError | undefined; value?: PropertyImageData } => {
  const result = propertyImageSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateSystemSettings = (data: unknown): { error?: Joi.ValidationError | undefined; value?: SystemSettings } => {
  const result = systemSettingsSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

export const validateNotification = (data: unknown): { error?: Joi.ValidationError | undefined; value?: Notification } => {
  const result = notificationSchema.validate(data, { abortEarly: false });
  return {
    error: result.error || undefined,
    value: result.value
  };
};

// ================================
// دوال التحقق المساعدة المتخصصة
// ================================

// Phone number validation utility
export const isValidSaudiPhoneNumber = (phoneNumber: string): boolean => {
  const saudiPhoneRegex = /^(\+966|0)?[5][0-9]{8}$/;
  return saudiPhoneRegex.test(phoneNumber);
};

// Email validation utility
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// URL validation utility
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// Price validation utility
export const isValidPrice = (price: number, currency: string = 'SAR'): boolean => {
  if (price <= 0) return false;
  
  // Currency-specific validation
  switch (currency) {
    case 'SAR':
      return price >= 1000; // Minimum 1000 SAR
    case 'USD':
      return price >= 100;  // Minimum 100 USD
    case 'EUR':
      return price >= 100;  // Minimum 100 EUR
    case 'AED':
      return price >= 1000; // Minimum 1000 AED
    default:
      return true;
  }
};

// Coordinates validation utility
export const isValidCoordinates = (latitude: number, longitude: number): boolean => {
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
};

// Saudi Arabia specific coordinates validation
export const isValidSaudiCoordinates = (latitude: number, longitude: number): boolean => {
  // Saudi Arabia approximate bounds
  const saudiBounds = {
    north: 32.2,
    south: 16.0,
    east: 55.7,
    west: 34.5
  };
  
  return latitude >= saudiBounds.south && 
         latitude <= saudiBounds.north && 
         longitude >= saudiBounds.west && 
         longitude <= saudiBounds.east;
};

// Property type validation for listing type
export const isValidPropertyTypeForListing = (propertyType: PropertyType, listingType: ListingType): boolean => {
  // Some property types might not be suitable for certain listing types
  if (listingType === ListingType.RENT) {
    // All property types can be rented
    return true;
  }
  
  if (listingType === ListingType.SALE) {
    // All property types can be sold
    return true;
  }
  
  return false;
};

// Rental period validation
export const isValidRentalPeriod = (minRentalPeriod: number, listingType: ListingType): boolean => {
  if (listingType !== ListingType.RENT) {
    return true; // Not applicable for sale listings
  }
  
  return minRentalPeriod >= 1 && minRentalPeriod <= 60; // 1 to 60 months
};

// Image file validation utility
export const isValidImageFile = (filename: string, fileSize: number, maxSize: number = 5242880): boolean => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const extension = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  
  return allowedExtensions.includes(extension) && fileSize <= maxSize;
};

// Batch validation utility
export const validateBatch = <T>(
  data: unknown[], 
  validator: (item: unknown) => { error?: Joi.ValidationError; value?: T }
): { errors: Array<{ index: number; error: Joi.ValidationError }>; validItems: T[] } => {
  const errors: Array<{ index: number; error: Joi.ValidationError }> = [];
  const validItems: T[] = [];
  
  data.forEach((item, index) => {
    const result = validator(item);
    if (result.error) {
      errors.push({ index, error: result.error });
    } else if (result.value) {
      validItems.push(result.value);
    }
  });
  
  return { errors, validItems };
};

// Custom validation messages in Arabic
export const getValidationErrorMessage = (error: Joi.ValidationError): string => {
  const messages = error.details.map(detail => detail.message);
  return messages.join('، ');
};

// Validation result formatter
export const formatValidationResult = <T>(
  result: { error?: Joi.ValidationError; value?: T }
): { success: boolean; data?: T; errors?: string[] } => {
  if (result.error) {
    return {
      success: false,
      errors: result.error.details.map(detail => detail.message)
    };
  }
  
  return {
    success: true,
    ...(result.value !== undefined && { data: result.value })
  };
};