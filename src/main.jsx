import React from 'react';
import * as ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './style.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Woodland Commons could not find the #root element. Check index.html.');
}

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
