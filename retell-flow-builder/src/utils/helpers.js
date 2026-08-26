// Generate unique IDs
export const generateId = (prefix = 'node') => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Calculate connection path for SVG
export const calculateConnectionPath = (from, to) => {
  const midX = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
};

// Validate node connections
export const canConnect = (fromNode, toNode, connections) => {
  // Prevent self-connections
  if (fromNode.id === toNode.id) return false;
  
  // Prevent duplicate connections
  const exists = connections.some(
    conn => conn.from === fromNode.id && conn.to === toNode.id
  );
  
  return !exists;
};

// Export flow to JSON
export const exportFlow = (nodes, connections) => {
  return JSON.stringify({ nodes, connections }, null, 2);
};

// Import flow from JSON
export const importFlow = (jsonString) => {
  try {
    const data = JSON.parse(jsonString);
    return data;
  } catch (error) {
    console.error('Invalid JSON:', error);
    return null;
  }
};
```

**Create .env file** in the root directory:
```
REACT_APP_API_URL=http://localhost:5000/api
```

**Add to .gitignore**:
```
// # dependencies
/node_modules

// # production
/build

// # misc
.DS_Store
.env.local
.env.development.local
.env.test.local
.env.production.local
.env

npm-debug.log*
yarn-debug.log*
yarn-error.log*