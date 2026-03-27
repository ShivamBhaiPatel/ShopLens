import React from 'react';
import ReactDOM from 'react-dom/client';
import { Onboarding } from './Onboarding';

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Onboarding />
    </React.StrictMode>,
  );
}
