import { HttpMethod } from "../types/HttpMethod";

export interface RequestConfigOptions {
    baseURL?: string;
    timeout?: number;
    headers?: Record<string, string>;
    retries?: number;
    enableCache?: boolean;
    defaultMethod?: HttpMethod;
    apiKey?: string;
    withCredentials?: boolean;
}

export class RequestConfig {
    public readonly baseURL?: string;
    public readonly timeout: number;
    public readonly headers: Record<string, string>;
    public readonly retries: number;
    public readonly enableCache: boolean;
    public readonly defaultMethod: HttpMethod;
    public readonly apiKey?: string;
    public readonly withCredentials: boolean;

    constructor(options: RequestConfigOptions = {}) {
        this.baseURL = options.baseURL;
        this.timeout = options.timeout ?? 10000;
        this.headers = {
            'Content-Type': 'application/json',
            ...options.headers,
            ...(options.apiKey ? { 'Authorization': `Bearer ${options.apiKey}` } : {})
        };
        this.retries = options.retries ?? 0;
        this.enableCache = options.enableCache ?? false;
        this.defaultMethod = options.defaultMethod ?? 'POST';
        this.apiKey = options.apiKey;
        this.withCredentials = options.withCredentials ?? false;
    }

    /**
     * Merge this config with additional options
     */
    merge(options: Partial<RequestConfigOptions>): RequestConfig {
        return new RequestConfig({
            baseURL: options.baseURL ?? this.baseURL,
            timeout: options.timeout ?? this.timeout,
            headers: { ...this.headers, ...options.headers },
            retries: options.retries ?? this.retries,
            enableCache: options.enableCache ?? this.enableCache,
            defaultMethod: options.defaultMethod ?? this.defaultMethod,
            apiKey: options.apiKey ?? this.apiKey,
            withCredentials: options.withCredentials ?? this.withCredentials
        });
    }

    /**
     * Get headers including API key if set
     */
    getHeaders(): Record<string, string> {
        return { ...this.headers };
    }
}
