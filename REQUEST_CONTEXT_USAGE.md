# Request Utils Context Provider

This extension allows you to set a global configuration for all HTTP requests.

## Basic Usage

### 1. Wrap App with RequestConfigProvider

```tsx
import React from 'react';
import { RequestConfigProvider, RequestConfig } from 'react-utils';
import App from './App';

// Create a configuration
const config = new RequestConfig({
  baseURL: 'https://api.example.com',
  timeout: 15000,
  headers: {
    'X-App-Version': '1.0.0',
  },
  apiKey: 'your-api-key', // Automatically set as Authorization Bearer Token
  retries: 2,
  enableCache: true,
  defaultMethod: 'GET'
});

function Root() {
  return (
    <RequestConfigProvider config={config}>
      <App />
    </RequestConfigProvider>
  );
}

export default Root;
```

### 2. Use useRequest Hook with Global Config

```tsx
import React from 'react';
import { useRequest } from 'react-utils';

interface User {
  id: number;
  name: string;
  email: string;
}

function UserProfile({ userId }: { userId: number }) {
  const { data, isLoading, error, fetch } = useRequest<User>(
    `/users/${userId}`, // URL is combined with baseURL
    null, // No request data
    {
      method: 'GET', // Optional, uses defaultMethod from config
      fetchOnMount: true,
      onSuccess: (user) => {
        console.log('User loaded:', user);
      },
      onError: (error) => {
        console.error('Loading error:', error);
      }
    }
  );

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h1>{data?.name}</h1>
      <p>{data?.email}</p>
      <button onClick={() => fetch()}>Refresh</button>
    </div>
  );
}
```

### 3. Direct Configuration Management

```tsx
import React from 'react';
import { useRequestConfig } from 'react-utils';

function ApiManager() {
  const { config, updateConfig, clearCache } = useRequestConfig();

  const handleUpdateConfig = () => {
    // Change configuration at runtime
    updateConfig({
      headers: {
        ...config.headers,
        'X-User-Token': 'new-token'
      }
    });
  };

  return (
    <div>
      <h2>API Manager</h2>
      <p>Base URL: {config.baseURL}</p>
      <p>Timeout: {config.timeout}ms</p>
      <button onClick={handleUpdateConfig}>Update Config</button>
      <button onClick={clearCache}>Clear Cache</button>
    </div>
  );
}
```

### 4. Multiple Configurations for Different APIs

```tsx
import React from 'react';
import { RequestConfigProvider, RequestConfig } from 'react-utils';

// Main API Configuration
const mainApiConfig = new RequestConfig({
  baseURL: 'https://api.example.com',
  apiKey: 'main-api-key',
  defaultMethod: 'GET'
});

// Auth API Configuration
const authApiConfig = new RequestConfig({
  baseURL: 'https://auth.example.com',
  apiKey: 'auth-api-key',
  defaultMethod: 'POST'
});

function App() {
  return (
    <RequestConfigProvider config={mainApiConfig}>
      <div>
        <h1>Main App</h1>
        <UserDashboard />
        
        {/* Nested Provider for Auth API */}
        <RequestConfigProvider config={authApiConfig}>
          <AuthComponents />
        </RequestConfigProvider>
      </div>
    </RequestConfigProvider>
  );
}
```

### 5. Advanced Features

```tsx
import React from 'react';
import { useRequest, ResponseStatus } from 'react-utils';

function AdvancedExample() {
  const { data, status, error, fetch } = useRequest<any[]>(
    '/data',
    null,
    {
      method: 'GET',
      enableCache: true,
      cacheKey: 'global-data',
      retries: 3,
      timeout: 5000,
      debounceMs: 300,
      headers: {
        'X-Custom-Header': 'value'
      },
      onSuccess: (data, response) => {
        console.log('Success:', data);
        console.log('HTTP Status:', response.status);
      },
      onError: (error) => {
        console.error('Error:', error);
      }
    }
  );

  const isSuccess = status === ResponseStatus.OK;
  const isNotFound = status === ResponseStatus.NOT_FOUND;

  return (
    <div>
      {isSuccess && <div>Success! HTTP {status}</div>}
      {isNotFound && <div>Data not found (404)</div>}
      {error && <div>Error: {error}</div>}
      
      <button onClick={() => fetch()}>Reload</button>
    </div>
  );
}
```

## API Referenz

### RequestConfig

```typescript
class RequestConfig {
  constructor(options: RequestConfigOptions)
  
  merge(options: Partial<RequestConfigOptions>): RequestConfig
  getHeaders(): Record<string, string>
}

interface RequestConfigOptions {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
  retries?: number;
  enableCache?: boolean;
  defaultMethod?: HttpMethod;
  apiKey?: string;
  withCredentials?: boolean;
}
```

### useRequestContext

```typescript
interface RequestContextType {
  config: RequestConfig;
  request: <T>(url: string, data?: any, options?: RequestOptions) => Promise<RequestResult<T>>;
  updateConfig: (newConfig: Partial<RequestConfigOptions>) => void;
  clearCache: () => void;
}
```

### useRequestWithContext

Identisch mit `useRequest`, aber nutzt automatisch die Konfiguration aus dem RequestProvider.

## Vorteile

- ✅ **Zentrale Konfiguration**: Eine Stelle für alle API-Einstellungen
- ✅ **Automatische Header**: API-Keys und andere Header werden automatisch gesetzt
- ✅ **Wiederverwendbarkeit**: Konfiguration einmal definieren, überall nutzen
- ✅ **Flexibilität**: Konfiguration zur Laufzeit ändern
- ✅ **Caching**: Globaler Cache für bessere Performance
- ✅ **Type Safety**: Vollständig typisiert
