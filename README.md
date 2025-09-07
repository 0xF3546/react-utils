# React Utils

A collection of useful React utilities and hooks.

## Installation

```bash
npm install react-utils
```

## HTTP Request Hook

A powerful React hook for HTTP requests with Axios, featuring TypeScript support, caching, and configuration management.

### Features

- ✅ **Axios-based**: Built on Axios for HTTP requests
- ✅ **TypeScript**: Fully typed
- ✅ **HTTP Status Codes**: Uses real HTTP status codes (200, 404, 500, etc.)
- ✅ **Global Configuration**: Optional context provider for centralized API configuration
- ✅ **Caching**: Optional request caching
- ✅ **Retry Logic**: Automatic retry on failures
- ✅ **Debouncing**: Request debouncing
- ✅ **Request Cancellation**: Automatic request cancellation
- ✅ **Loading States**: Loading and fetching states
- ✅ **Error Handling**: Comprehensive error handling

### Quick Start

#### Basic Usage

```tsx
import { useRequest } from 'react-utils';

function UserProfile({ userId }: { userId: number }) {
  const { data, isLoading, error } = useRequest<User>(
    `https://api.example.com/users/${userId}`,
    null,
    { method: 'GET' }
  );

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return <div>Hello {data?.name}!</div>;
}
```

#### With Global Configuration

```tsx
import { RequestConfigProvider, useRequestConfig, RequestConfig } from 'react-utils';

// Setup global config
const config = new RequestConfig({
  baseURL: 'https://api.example.com',
  apiKey: 'your-api-key',
  timeout: 15000
});

function App() {
  return (
    <RequestConfigProvider config={config}>
      <UserProfile userId={123} />
      <ConfigManager />
    </RequestConfigProvider>
  );
}

// Use the same useRequest hook - it automatically uses global config when available
function UserProfile({ userId }: { userId: number }) {
  const { data, isLoading } = useRequest<User>(
    `/users/${userId}`, // Combined with baseURL automatically
    null,
    { method: 'GET', enableCache: true }
  );
  
  return <div>{data?.name}</div>;
}

// Manage configuration
function ConfigManager() {
  const { config, updateConfig, clearCache } = useRequestConfig();
  
  return (
    <div>
      <p>API: {config.baseURL}</p>
      <button onClick={() => updateConfig({ apiKey: 'new-token' })}>
        Update Token
      </button>
      <button onClick={clearCache}>Clear Cache</button>
    </div>
  );
}
```

### API Reference

For detailed API documentation, see:
- [SIMPLE_REQUEST_USAGE.md](./SIMPLE_REQUEST_USAGE.md) - Complete usage examples
- [REQUEST_CONTEXT_USAGE.md](./REQUEST_CONTEXT_USAGE.md) - Advanced configuration patterns

## More Utils Coming Soon

This package will be expanded with additional React utilities and hooks.

## License

MIT © 0xF3546