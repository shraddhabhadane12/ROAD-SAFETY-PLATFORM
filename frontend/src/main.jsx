import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { validateEnvironmentVariables } from './utils/validateEnv.js';
import { LanguageProvider } from './contexts/LanguageContext.jsx';

// Validate environment variables before starting the app
try {
  validateEnvironmentVariables();
} catch (error) {
  // Display error message in the DOM if validation fails
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        padding: 2rem;
        background-color: #fee;
        font-family: system-ui, -apple-system, sans-serif;
      ">
        <div style="
          max-width: 600px;
          background: white;
          padding: 2rem;
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        ">
          <h1 style="color: #dc2626; margin-bottom: 1rem;">⚠️ Configuration Error</h1>
          <p style="color: #374151; margin-bottom: 1rem;">
            The application is missing required environment variables and cannot start.
          </p>
          <p style="color: #374151; margin-bottom: 1rem;">
            <strong>For developers:</strong> Please create a <code>.env</code> file based on 
            <code>.env.example</code> and provide all required values.
          </p>
          <pre style="
            background: #f3f4f6;
            padding: 1rem;
            border-radius: 4px;
            overflow-x: auto;
            font-size: 0.875rem;
            color: #dc2626;
          ">${error.message}</pre>
          <p style="color: #6b7280; font-size: 0.875rem; margin-top: 1rem;">
            Check the browser console for more details.
          </p>
        </div>
      </div>
    `;
  }
  throw error;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </React.StrictMode>,
);
