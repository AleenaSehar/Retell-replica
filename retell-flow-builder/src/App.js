import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import FlowBuilder from './components/FlowBuilder/FlowBuilder';
import AgentsPage from './pages/AgentsPage';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Navigate to="/agents" replace />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/canvas" element={<FlowBuilder />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;