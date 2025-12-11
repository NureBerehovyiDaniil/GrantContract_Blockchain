import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/index.css";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <div className="app-root">
        <App />
      </div>
    </BrowserRouter>
  </React.StrictMode>
);
