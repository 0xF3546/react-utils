import React, { createContext, useContext, useCallback, useRef, useEffect, createElement, ReactNode } from "react";
import axios, { AxiosResponse, AxiosError } from "axios";
import { RequestConfig, RequestConfigOptions } from "../config/RequestConfig";
import { FetchOptions, RequestType, ResponseStatus } from "../types/RequestState";
import { HttpMethod } from "../types/HttpMethod";
import { isSuccessStatus } from "../helper/HttpHelpers";

interface RequestContextType {
    config: RequestConfig;
    request: <T>(
        url: string,
        data?: any,
        options?: Partial<FetchOptions<T> & {
            method?: HttpMethod;
            headers?: Record<string, string>;
            baseURL?: string;
        }>
    ) => Promise<{
        data: T;
        status: ResponseStatus;
        response: AxiosResponse<any>;
    }>;
    updateConfig: (newConfig: Partial<RequestConfigOptions>) => void;
    clearCache: () => void;
}

const RequestContext = createContext<RequestContextType | undefined>(undefined);

export const useRequestContext = (): RequestContextType => {
    const context = useContext(RequestContext);
    if (!context) {
        throw new Error("useRequestContext must be used within a RequestProvider");
    }
    return context;
};

interface RequestProviderProps {
    children: ReactNode;
    config?: RequestConfig;
}

const requestCache = new Map<string, any>();

export function RequestProvider({ 
    children, 
    config = new RequestConfig({
        baseURL: "",
        timeout: 10000,
        retries: 0,
        enableCache: false
    })
}: RequestProviderProps) {
    const configRef = useRef<RequestConfig>(config);
    const abortControllersRef = useRef<Map<string, AbortController>>(new Map());

    const updateConfig = useCallback((newConfig: Partial<RequestConfigOptions>) => {
        configRef.current = configRef.current.merge(newConfig);
    }, []);

    const clearCache = useCallback(() => {
        requestCache.clear();
    }, []);

    const request = useCallback(async function <T>(
        url: string,
        data?: any,
        options: Partial<FetchOptions<T> & {
            method?: HttpMethod;
            headers?: Record<string, string>;
            baseURL?: string;
        }> = {}
    ): Promise<{
        data: T;
        status: ResponseStatus;
        response: AxiosResponse<any>;
    }> {
        const currentConfig = configRef.current;
        const {
            method = currentConfig.defaultMethod,
            headers = {},
            baseURL = currentConfig.baseURL,
            timeout = currentConfig.timeout,
            retries = currentConfig.retries,
            ignoreCache = false,
            onSuccess,
            onError
        } = options;

        const effectiveCacheKey = `${method}_${baseURL || ''}${url}_${JSON.stringify(data)}`;

        if (currentConfig.enableCache && !ignoreCache && requestCache.has(effectiveCacheKey)) {
            const cachedData = requestCache.get(effectiveCacheKey);
            if (onSuccess) onSuccess(cachedData, {} as AxiosResponse<any>);
            return {
                data: cachedData,
                status: ResponseStatus.OK,
                response: {} as AxiosResponse<any>
            };
        }

        const requestId = Math.random().toString(36).substr(2, 9);
        const abortController = new AbortController();
        abortControllersRef.current.set(requestId, abortController);

        const executeRequest = async (attempt: number = 0): Promise<{
            data: T;
            status: ResponseStatus;
            response: AxiosResponse<any>;
        }> => {
            try {
                const axiosConfig: any = {
                    url,
                    method,
                    timeout,
                    headers: {
                        ...currentConfig.getHeaders(),
                        ...headers
                    },
                    signal: abortController.signal,
                    withCredentials: currentConfig.withCredentials,
                    ...(baseURL ? { baseURL } : {})
                };

                if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase())) {
                    axiosConfig.data = data;
                } else if (['GET', 'DELETE'].includes(method.toUpperCase()) && data) {
                    axiosConfig.params = data;
                }

                const response: AxiosResponse<any> = await axios(axiosConfig);

                let finalData: T;
                let finalStatus: ResponseStatus = response.status as ResponseStatus;

                if (response.data && typeof response.data === 'object' && 'status' in response.data && 'data' in response.data) {
                    const responseDto = response.data;
                    finalData = responseDto.data as T;
                    finalStatus = responseDto.status || (response.status as ResponseStatus);

                    if (!isSuccessStatus(finalStatus)) {
                        const errorMsg = responseDto.error || `HTTP ${finalStatus} Error`;
                        if (onError) onError(errorMsg);
                        throw new Error(errorMsg);
                    }
                } else {
                    finalData = response.data;
                    finalStatus = response.status as ResponseStatus;

                    if (!isSuccessStatus(response.status)) {
                        const httpError = `HTTP ${response.status} ${response.statusText}`;
                        if (onError) onError(httpError);
                        throw new Error(httpError);
                    }
                }

                if (currentConfig.enableCache) {
                    requestCache.set(effectiveCacheKey, finalData);
                }

                if (onSuccess) onSuccess(finalData, response);

                abortControllersRef.current.delete(requestId);

                return {
                    data: finalData,
                    status: finalStatus,
                    response
                };

            } catch (error) {
                if (axios.isCancel(error)) {
                    throw error;
                }

                if (attempt < retries) {
                    const delay = Math.pow(2, attempt) * 1000;
                    await new Promise(resolve => setTimeout(resolve, delay));
                    return executeRequest(attempt + 1);
                }

                let errorMessage = "Unknown error occurred";
                
                if (axios.isAxiosError(error)) {
                    if (error.response) {
                        errorMessage = error.response.data?.message || error.response.data?.error || error.message;
                    } else if (error.request) {
                        errorMessage = "Network error - no response received";
                    } else {
                        errorMessage = error.message;
                    }
                } else if (error instanceof Error) {
                    errorMessage = error.message;
                }

                if (onError) onError(errorMessage);

                abortControllersRef.current.delete(requestId);

                throw new Error(errorMessage);
            }
        };

        return executeRequest();
    }, []);

    const cleanup = useCallback(() => {
        abortControllersRef.current.forEach(controller => {
            controller.abort();
        });
        abortControllersRef.current.clear();
    }, []);

    useEffect(() => {
        return cleanup;
    }, [cleanup]);

    const value: RequestContextType = {
        config: configRef.current,
        request,
        updateConfig,
        clearCache
    };

    return createElement(RequestContext.Provider, { value }, children);
}
