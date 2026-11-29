import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/fraunces';
import './ui/tokens.css';
import './ui/global.css';
import App from './App';
import { Store } from './state/store';
import { installNetworkGuard } from './privacy/networkGuard';
installNetworkGuard();
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Store>
      <App />
    </Store>
  </React.StrictMode>,
);
