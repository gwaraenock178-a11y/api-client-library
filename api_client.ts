interface ApiConfig {
  baseUrl: string;
  timeout: number;
  retries: number;
  headers: Record<string, string>;
}

interface ApiRe sponse<T> {
  data: T | null;
  error: string | null;
  status: number;
  timestamp: string;
}

class ApiClient {
  private config: ApiConfig;
  private abortController: AbortController | null = null;

  constructor(config: Partial<ApiConfig> = {}) {
    this.config = {
      baseUrl: config.baseUrl || '/api',
      timeout: config.timeout || 30000,
      retries: config.retries || 3,
      headers: config.headers || {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      }
    };
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async fetchWithRetry<T>(
    url: string,
    options: RequestInit,
    retryCount: number = 0
  ): Promise<ApiResponse<T>> {
    try {
      const controller = new AbortController();
      this.abortController = controller;
      
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
      
      const response = await fetch(`${this.config.baseUrl}${url}`, {
        ...options,
        headers: this.config.headers,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      return {
        data: data as T,
        error: null,
        status: response.status,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (retryCount < this.config.retries) {
        const waitTime = Math.pow(2, retryCount) * 1000;
        await this.delay(waitTime);
        return this.fetchWithRetry<T>(url, options, retryCount + 1);
      }
      
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
        status: 0,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<ApiResponse<T>> {
    let url = endpoint;
    if (params) {
      const queryString = new URLSearchParams(params).toString();
      url = `${endpoint}?${queryString}`;
    }
    return this.fetchWithRetry<T>(url, { method: 'GET' });
  }

  async post<T>(endpoint: string, body: any): Promise<ApiResponse<T>> {
    return this.fetchWithRetry<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async put<T>(endpoint: string, body: any): Promise<ApiResponse<T>> {
    return this.fetchWithRetry<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.fetchWithRetry<T>(endpoint, { method: 'DELETE' });
  }

  cancel(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}

// Usage example
const api = new ApiClient({
  baseUrl: 'https://api.example.com/v1',
  timeout: 15000,
  retries: 5,
});

export default api;
export type { ApiConfig, ApiResponse };
