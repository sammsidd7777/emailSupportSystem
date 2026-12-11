import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import { store } from "./app/store";
import App from "./App";
import ThemeProvider from "./theme/ThemeProvider";
import { bootstrapTheme } from "./theme/applyTheme";
import "./index.css";

// Apply the cached or default theme before the first render to avoid a flash.
bootstrapTheme();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);