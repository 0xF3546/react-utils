import { useState, useEffect, useRef, useContext } from "react";
import axios, { AxiosRequestConfig, AxiosResponse, AxiosError } from "axios";
import { FetchOptions, RequestType, ResponseStatus, Response } from "../types/RequestState";
import { isSuccessStatus } from "../helper/HttpHelpers";
import { HttpMethod } from "../types/HttpMethod";
import { globalRequestCache } from "../context/RequestConfigContext";

// Local cache fallback if no global context
const localRequestCache = new Map<string, any>();


interface StateType<T> {
    data: T | null;
    isLoading: boolean;
    isFetching: boolean;
    error: string | null;
    status: ResponseStatus;
    responseId: string | null;
}

interface UseRequestOptions<T> {
    fetchOnMount?: boolean;
    enableCache?: boolean;
    cacheKey?: string;
    onSuccess?: (data: T, rawResponse: AxiosResponse<any>) => void;
    onError?: (error: string, errorResponse?: AxiosError) => void;
    timeout?: number;
    retries?: number;
    debounceMs?: number;
    initialData?: T;
    method?: HttpMethod;
    headers?: Record<string, string>;
    baseURL?: string;
}

export const useRequest = <T>(
    url: string,
    requestData?: any,
    options: UseRequestOptions<T> = {}
): RequestType<T> => {
    const {
        fetchOnMount = true,
        enableCache = false,
        cacheKey,
        onSuccess,
        onError,
        timeout = 10000,
        retries = 0,
        debounceMs,
        initialData,
        method = 'POST',
        headers = {},
        baseURL
    } = options;

    // Use global cache if available, fallback to local cache
    const getCache = () => globalRequestCache || localRequestCache;

    const effectivesCacheKey = cacheKey || `${method}_${url}_${JSON.stringify(requestData)}`;
    const hasAutoFetched = useRef(false);
    const debounceTimeoutRef = useRef<number | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    
    const [state, setState] = useState<StateType<T>>(() => {
        const cache = getCache();
        if (enableCache && cache.has(effectivesCacheKey)) {
            const cachedData = cache.get(effectivesCacheKey);
            return {
                data: cachedData,
                isLoading: false,
                isFetching: false,
                error: null,
                status: ResponseStatus.OK,
                responseId: null
            };
        }

        return {
            data: initialData || null,
            isLoading: false,
            isFetching: false,
            error: null,
            status: ResponseStatus.OK,
            responseId: null
        };
    });

    const fetch = async (data?: any, fetchOptions: FetchOptions<T> = {}): Promise<void> => {
        const {
            ignoreCache = false,
            onSuccess: fetchOnSuccess,
            onError: fetchOnError,
            timeout: fetchTimeout = timeout,
            retries: fetchRetries = retries
        } = fetchOptions;

        if (debounceMs && debounceMs > 0) {
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }

            return new Promise((resolve) => {
                debounceTimeoutRef.current = setTimeout(async () => {
                    const { debounceMs: _, ...optionsWithoutDebounce } = fetchOptions;
                    await fetch(data, optionsWithoutDebounce);
                    resolve();
                }, debounceMs);
            });
        }

        if (enableCache && !ignoreCache && getCache().has(effectivesCacheKey)) {
            const cachedData = getCache().get(effectivesCacheKey);
            setState((prev: StateType<T>) => ({
                ...prev,
                data: cachedData,
                isLoading: false,
                isFetching: false,
                status: ResponseStatus.OK,
                error: null,
                responseId: null
            }));

            if (fetchOnSuccess) fetchOnSuccess(cachedData, {} as AxiosResponse<any>);
            if (onSuccess) onSuccess(cachedData, {} as AxiosResponse<any>);
            return;
        }

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();

        setState((prev: StateType<T>) => ({ ...prev, isFetching: true, isLoading: true, error: null }));

        const executeRequest = async (attempt: number = 0): Promise<void> => {
            try {
                const config: AxiosRequestConfig = {
                    url,
                    method,
                    timeout: fetchTimeout,
                    headers: {
                        'Content-Type': 'application/json',
                        ...headers
                    },
                    signal: abortControllerRef.current?.signal
                };

                if (baseURL) {
                    config.baseURL = baseURL;
                }

                if (['POST', 'PUT', 'PATCH'].includes(method)) {
                    config.data = data || requestData;
                } else if (['GET', 'DELETE'].includes(method) && (data || requestData)) {
                    config.params = data || requestData;
                }

                const response: AxiosResponse<any> = await axios(config);

                const responseId = `${url}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

                let finalData: T;
                let finalStatus: ResponseStatus = response.status as ResponseStatus;
                let finalError: string | null = null;

                if (response.data && typeof response.data === 'object' && 'status' in response.data && 'data' in response.data) {
                    const responseDto = response.data as Response<T>;
                    finalData = responseDto.data as T;
                    finalStatus = responseDto.status || (response.status as ResponseStatus);
                    finalError = responseDto.error || null;

                    if (!isSuccessStatus(finalStatus)) {
                        console.error('[useRequest] Error status detected', { url, finalStatus, finalError });
                        if (fetchOnError) fetchOnError(finalError || `HTTP ${finalStatus} Error`);
                        if (onError) onError(finalError || `HTTP ${finalStatus} Error`);
                        throw new Error(finalError || `HTTP ${finalStatus} Error`);
                    }
                } else {
                    finalData = response.data;
                    finalStatus = response.status as ResponseStatus;
                    
                    if (!isSuccessStatus(response.status)) {
                        const httpError = `HTTP ${response.status} ${response.statusText}`;
                        console.error('[useRequest] HTTP Error', { url, status: response.status, statusText: response.statusText });
                        if (fetchOnError) fetchOnError(httpError);
                        if (onError) onError(httpError);
                        throw new Error(httpError);
                    }
                }

                if (enableCache) {
                    getCache().set(effectivesCacheKey, finalData);
                }

                if (fetchOnSuccess) fetchOnSuccess(finalData, response);
                if (onSuccess) onSuccess(finalData, response);

                setState((prev: StateType<T>) => ({
                    ...prev,
                    data: finalData,
                    isLoading: false,
                    isFetching: false,
                    status: finalStatus,
                    error: null,
                    responseId: responseId
                }));
            } catch (error) {
                
                if (axios.isCancel(error)) {
                    return;
                }

                if (attempt < fetchRetries) {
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

                console.error('[useRequest] Final error', { url, error, attempt, errorMessage });
                const errorResponseId = `${url}_error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                
                if (fetchOnError) fetchOnError(errorMessage);
                if (onError) onError(errorMessage, axios.isAxiosError(error) ? error : undefined);
                
                setState((prev: StateType<T>) => ({
                    ...prev,
                    isLoading: false,
                    isFetching: false,
                    status: axios.isAxiosError(error) && error.response ? 
                        (error.response.status as ResponseStatus) : 
                        ResponseStatus.INTERNAL_SERVER_ERROR,
                    error: errorMessage,
                    responseId: errorResponseId
                }));
            }
        };

        await executeRequest();
    };

    const refetch = async (fetchOptions: FetchOptions<T> = {}): Promise<void> => {
        if (enableCache) {
            getCache().delete(effectivesCacheKey);
        }

        await fetch(requestData, { ignoreCache: true, ...fetchOptions });
    };

    useEffect(() => {
        if (fetchOnMount && !hasAutoFetched.current) {
            hasAutoFetched.current = true;

            if (!enableCache || !getCache().has(effectivesCacheKey)) {
                fetch(requestData);
            }
        }
        
        // Cleanup function to cancel request on unmount
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }
        };
    }, []);

    return {
        ...state,
        fetch,
        refetch
    };
};