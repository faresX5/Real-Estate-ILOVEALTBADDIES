import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';

// DeepSeek API interfaces
export interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface DeepSeekChatRequest {
  model: string;
  messages: DeepSeekMessage[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stream?: boolean;
}

export interface DeepSeekChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: DeepSeekMessage;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface DeepSeekError {
  error: {
    message: string;
    type: string;
    code?: string;
  };
}

/**
 * DeepSeek API Client
 * Handles communication with DeepSeek API for AI-powered features
 */
export class DeepSeekClient {
  private client: AxiosInstance;
  private readonly defaultModel = 'deepseek-chat';
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000; // 1 second

  constructor() {
    this.client = axios.create({
      baseURL: config.deepseek.baseUrl,
      headers: {
        'Authorization': `Bearer ${config.deepseek.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000, // 30 seconds timeout
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.info(`🤖 DeepSeek API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('❌ DeepSeek API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging and error handling
    this.client.interceptors.response.use(
      (response) => {
        logger.info(`✅ DeepSeek API Response: ${response.status} ${response.statusText}`);
        return response;
      },
      (error) => {
        logger.error('❌ DeepSeek API Response Error:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
        });
        return Promise.reject(error);
      }
    );
  }

  /**
   * Test connection to DeepSeek API
   */
  async testConnection(): Promise<boolean> {
    try {
      const testRequest: DeepSeekChatRequest = {
        model: this.defaultModel,
        messages: [
          {
            role: 'user',
            content: 'Hello, this is a connection test. Please respond with "OK".'
          }
        ],
        max_tokens: 10,
        temperature: 0
      };

      const response = await this.chat(testRequest);
      const responseText = response.choices[0]?.message?.content?.toLowerCase() || '';
      
      return responseText.includes('ok') || responseText.includes('hello');
    } catch (error) {
      logger.error('❌ DeepSeek connection test failed:', error);
      return false;
    }
  }

  /**
   * Send chat completion request to DeepSeek API
   */
  async chat(request: DeepSeekChatRequest): Promise<DeepSeekChatResponse> {
    let lastError: any;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response: AxiosResponse<DeepSeekChatResponse> = await this.client.post(
          '/chat/completions',
          {
            model: request.model || this.defaultModel,
            messages: request.messages,
            temperature: request.temperature ?? 0.7,
            max_tokens: request.max_tokens ?? 1000,
            top_p: request.top_p ?? 1,
            frequency_penalty: request.frequency_penalty ?? 0,
            presence_penalty: request.presence_penalty ?? 0,
            stream: false, // We don't support streaming for now
          }
        );

        return response.data;
      } catch (error: any) {
        lastError = error;
        
        if (attempt < this.maxRetries) {
          const delay = this.retryDelay * attempt;
          logger.warn(`🔄 DeepSeek API attempt ${attempt} failed, retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    // All retries failed
    const errorMessage = this.extractErrorMessage(lastError);
    logger.error(`❌ DeepSeek API failed after ${this.maxRetries} attempts:`, errorMessage);
    throw new Error(`DeepSeek API Error: ${errorMessage}`);
  }

  /**
   * Generate property suggestions based on user criteria
   */
  async generatePropertySuggestions(
    userCriteria: any,
    availableProperties: any[]
  ): Promise<string> {
    const systemPrompt = `أنت خبير عقاري ذكي متخصص في اقتراح العقارات المناسبة للعملاء.
مهمتك هي تحليل معايير العميل والعقارات المتاحة وتقديم اقتراحات مخصصة ودقيقة.

قم بتحليل المعايير التالية:
- الميزانية والقدرة المالية
- الموقع المفضل والمسافة من العمل
- حجم العائلة ومتطلبات المساحة
- التفضيلات الخاصة والميزات المطلوبة

اعطِ اقتراحات مرتبة حسب درجة التطابق مع أسباب واضحة لكل اقتراح.`;

    const userPrompt = `معايير العميل:
${JSON.stringify(userCriteria, null, 2)}

العقارات المتاحة:
${JSON.stringify(availableProperties.slice(0, 10), null, 2)}

قم بتحليل هذه البيانات واقتراح أفضل 5 عقارات مع درجة التطابق والأسباب.`;

    const request: DeepSeekChatRequest = {
      model: this.defaultModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 2000
    };

    const response = await this.chat(request);
    return response.choices[0]?.message?.content || '';
  }

  /**
   * Analyze user preferences and create a profile
   */
  async analyzeUserPreferences(
    searchHistory: any[],
    viewedProperties: any[],
    userInteractions: any[]
  ): Promise<string> {
    const systemPrompt = `أنت محلل سلوك العملاء في مجال العقارات.
مهمتك هي تحليل سلوك العميل وتفضيلاته لإنشاء ملف شخصي دقيق.

قم بتحليل:
- تاريخ البحث والاستعلامات
- العقارات التي تم عرضها والتفاعل معها
- الأنماط في الاختيارات والتفضيلات
- السلوك الشرائي والميزانية المتوقعة

اعطِ تحليلاً شاملاً للملف الشخصي مع توصيات للتحسين.`;

    const userPrompt = `بيانات العميل:

تاريخ البحث:
${JSON.stringify(searchHistory, null, 2)}

العقارات المعروضة:
${JSON.stringify(viewedProperties.slice(0, 20), null, 2)}

التفاعلات:
${JSON.stringify(userInteractions, null, 2)}

قم بتحليل هذه البيانات وإنشاء ملف شخصي مفصل للعميل.`;

    const request: DeepSeekChatRequest = {
      model: this.defaultModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2,
      max_tokens: 1500
    };

    const response = await this.chat(request);
    return response.choices[0]?.message?.content || '';
  }

  /**
   * Generate property description
   */
  async generatePropertyDescription(propertyData: any): Promise<string> {
    const systemPrompt = `أنت كاتب محتوى عقاري محترف متخصص في كتابة أوصاف جذابة ودقيقة للعقارات.
مهمتك هي إنشاء وصف تسويقي مقنع يبرز مميزات العقار ويجذب العملاء المحتملين.

اكتب وصفاً:
- جذاباً ومقنعاً
- دقيقاً ومفصلاً
- يبرز المميزات الرئيسية
- يستهدف الجمهور المناسب
- باللغة العربية الفصحى`;

    const userPrompt = `بيانات العقار:
${JSON.stringify(propertyData, null, 2)}

اكتب وصفاً تسويقياً جذاباً لهذا العقار (200-300 كلمة).`;

    const request: DeepSeekChatRequest = {
      model: this.defaultModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 800
    };

    const response = await this.chat(request);
    return response.choices[0]?.message?.content || '';
  }

  /**
   * Predict price range for a property
   */
  async predictPriceRange(
    location: string,
    propertyType: string,
    specifications: any,
    marketData: any[]
  ): Promise<string> {
    const systemPrompt = `أنت خبير تقييم عقاري متخصص في تحديد الأسعار العادلة للعقارات.
مهمتك هي تحليل بيانات السوق وخصائص العقار لتقدير نطاق سعري دقيق.

قم بتحليل:
- الموقع والمنطقة
- نوع العقار ومواصفاته
- بيانات السوق والأسعار المماثلة
- العوامل المؤثرة على السعر

اعطِ تقديراً دقيقاً مع نطاق سعري ومستوى الثقة في التقدير.`;

    const userPrompt = `بيانات العقار:
الموقع: ${location}
نوع العقار: ${propertyType}
المواصفات: ${JSON.stringify(specifications, null, 2)}

بيانات السوق:
${JSON.stringify(marketData.slice(0, 15), null, 2)}

قدم تقديراً سعرياً مع نطاق الأسعار ومستوى الثقة.`;

    const request: DeepSeekChatRequest = {
      model: this.defaultModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.1,
      max_tokens: 1000
    };

    const response = await this.chat(request);
    return response.choices[0]?.message?.content || '';
  }

  /**
   * Extract error message from API response
   */
  private extractErrorMessage(error: any): string {
    if (error.response?.data?.error?.message) {
      return error.response.data.error.message;
    }
    
    if (error.message) {
      return error.message;
    }
    
    return 'Unknown error occurred';
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Validate API configuration
   */
  static validateConfig(): void {
    if (!config.deepseek.apiKey) {
      throw new Error('DEEPSEEK_API_KEY is required');
    }
    
    if (!config.deepseek.baseUrl) {
      throw new Error('DEEPSEEK_BASE_URL is required');
    }
  }
}

// Export singleton instance
export const deepseekClient = new DeepSeekClient();