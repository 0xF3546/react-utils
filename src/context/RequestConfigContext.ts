import React, { createContext, useContext, useRef, ReactNode } from "react";
import { RequestConfig, RequestConfigOptions } from "../config/RequestConfig";

interface RequestConfigContextType {
    config: RequestConfig;
    updateConfig: (newConfig: Partial<RequestConfigOptions>) => void;
    clearCache: () => void;
    getConfig: () => RequestConfig;
}

const RequestConfigContext = createContext<RequestConfigContextType | undefined>(undefined);

export const useRequestConfig = (): RequestConfigContextType => {
    const context = useContext(RequestConfigContext);
    if (!context) {
        throw new Error("useRequestConfig must be used within a RequestConfigProvider");
    }
    return context;
};

interface RequestConfigProviderProps {
    children: ReactNode;
    config?: RequestConfig;
}

// Global cache that can be accessed from anywhere
const globalRequestCache = new Map<string, any>();

export function RequestConfigProvider({ 
    children, 
    config = new RequestConfig({
        baseURL: "",
        timeout: 10000,
        retries: 0,
        enableCache: false
    })
}: RequestConfigProviderProps) {
    const configRef = useRef<RequestConfig>(config);

    const updateConfig = (newConfig: Partial<RequestConfigOptions>) => {
        configRef.current = configRef.current.merge(newConfig);
    };

    const clearCache = () => {
        globalRequestCache.clear();
    };

    const getConfig = () => {
        return configRef.current;
    };

    const value: RequestConfigContextType = {
        config: configRef.current,
        updateConfig,
        clearCache,
        getConfig
    };

    return React.createElement(RequestConfigContext.Provider, { value }, children);
}

export { globalRequestCache };
