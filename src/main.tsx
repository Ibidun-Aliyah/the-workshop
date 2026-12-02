// Entry point: loads the styles and puts the App on the page.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './themes/themes.css';
import './styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
