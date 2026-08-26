# Function Node Configuration Guide

## How to Configure a Function Node

Function nodes need proper configuration to execute HTTP requests. Here are the supported formats:

### Format 1: Using functionConfig (Recommended)

Add this to your function node's `data` property:

```javascript
{
  id: 'function-node-1',
  type: 'function',
  data: {
    title: 'Fetch Order Details',
    functionConfig: {
      type: 'http_request',
      method: 'GET',
      url: 'https://api.example.com/orders/{order_number}',
      headers: {
        'Authorization': 'Bearer YOUR_TOKEN',
        'Content-Type': 'application/json'
      },
      query_params: {},
      response_variables: {
        'order_data': '',  // Stores entire response
        'order_status': 'status',  // Extracts status field
        'order_total': 'total'  // Extracts total field
      },
      timeout_ms: 30000
    }
  }
}
```

### Format 2: Using Direct Fields (Auto-detected)

If you configured the function node using the UI panels, the data might be stored as:

```javascript
{
  id: 'function-node-1',
  type: 'function',
  data: {
    title: 'Fetch Order Details',
    funcMethod: 'GET',
    funcUrl: 'https://api.example.com/orders/{order_number}',
    funcHeaders: [
      { key: 'Authorization', value: 'Bearer YOUR_TOKEN' }
    ],
    funcQueryParams: [],
    funcBodySchema: '{"type":"object","properties":{},"required":[]}',
    funcResponseVars: [
      { name: 'order_data', path: '' }
    ]
  }
}
```

The executor will automatically convert this format to the proper configuration.

### Complete Flow Example

**Step 1: Conversation Node A (Capture Order Number)**
```javascript
{
  type: 'conversation',
  data: {
    title: 'Ask for Order',
    message: 'Please enter your order number',
    captureVariable: {
      name: 'order_number',
      source: 'user_input'
    }
  }
}
```

**Step 2: Function Node (Fetch Order)**
```javascript
{
  type: 'function',
  data: {
    title: 'Fetch Order Details',
    functionConfig: {
      type: 'http_request',
      method: 'GET',
      url: 'https://jsonplaceholder.typicode.com/posts/{order_number}',
      response_variables: {
        'order_title': 'title',
        'order_body': 'body'
      }
    }
  }
}
```

**Step 3: Conversation Node B (Show Results)**
```javascript
{
  type: 'conversation',
  data: {
    title: 'Show Order',
    message: 'Here are your order details',
    nodePrompt: 'Tell the user about their order. The order title is stored in the variable order_title and the body is in order_body. Use these variables to provide details.'
  }
}
```

### Testing with JSONPlaceholder

Use this test configuration:

```javascript
functionConfig: {
  type: 'http_request',
  method: 'GET',
  url: 'https://jsonplaceholder.typicode.com/posts/1',
  response_variables: {
    'post_data': ''
  }
}
```

This will fetch a test post and store it in `context.variables.post_data`.

### Debugging

Check the backend console for these logs:
- `[FunctionExecutor] ===== Executing function node: ...`
- `[FunctionExecutor] Function type: http_request`
- `[FunctionExecutor] Executing GET request to: ...`
- `[FunctionExecutor] GET request successful:`

If you see "No function configuration found", check that your node has the proper data structure.
