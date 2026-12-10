import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { BrandTokens } from "./brand";
import { AuthProvider } from "./features/auth/AuthContext";
import { AppToaster } from "./components/ui/AppToaster";
import "./styles/index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrandTokens />
    <BrowserRouter>
      <AuthProvider>
        <AppToaster />
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
