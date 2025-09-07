# React Utils - Simple Request Usage

## Two Hooks, Clear Separation:

### 1. `useRequest` - Standard Requests (unchanged)

```tsx
import { useRequest } from 'react-utils';

function UserComponent() {
  const { data, isLoading, error } = useRequest<User>(
    'https://api.example.com/users/123',
    null,
    {
      method: 'GET',
      headers: { 'Authorization': 'Bearer token' },
      timeout: 5000
    }
  );

  return <div>{isLoading ? 'Loading...' : data?.name}</div>;
}
```

### 2. `useRequestConfig` - Configuration Management

```tsx
import { RequestConfigProvider, useRequestConfig, RequestConfig } from 'react-utils';

// App Setup
const config = new RequestConfig({
  baseURL: 'https://api.example.com',
  apiKey: 'your-api-key',
  timeout: 15000,
  retries: 2
});

function App() {
  return (
    <RequestConfigProvider config={config}>
      <UserComponent />
      <ConfigManager />
    </RequestConfigProvider>
  );
}

// Configuration Management
function ConfigManager() {
  const { config, updateConfig, clearCache } = useRequestConfig();

  const handleUpdateToken = () => {
    updateConfig({
      apiKey: 'new-token'
    });
  };

  return (
    <div>
      <p>Base URL: {config.baseURL}</p>
      <button onClick={handleUpdateToken}>Update Token</button>
      <button onClick={clearCache}>Clear Cache</button>
    </div>
  );
}
```

### Combination: useRequest + Config

```tsx
function SmartUserComponent() {
  // useRequest automatically uses global cache when available
  const { data, isLoading } = useRequest<User>(
    '/users/123', // Automatically combined with baseURL when in Provider
    null,
    {
      method: 'GET',
      enableCache: true // Uses global cache when available
    }
  );

  return <div>{data?.name}</div>;
}
```

## Features:

- ✅ **`useRequest`**: Works completely independently
- ✅ **`useRequestConfig`**: Only for config & cache management  
- ✅ **Automatic Integration**: useRequest uses global cache when Provider is available
- ✅ **No Complexity**: Each hook has a clear purpose
- ✅ **Backward Compatible**: Existing code continues to work
