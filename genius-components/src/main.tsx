import * as ReactNS from 'react';
import * as ReactDOMNS from 'react-dom';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';

window.React = ReactNS;
window.ReactDOM = ReactDOMNS;

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root element not found');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
