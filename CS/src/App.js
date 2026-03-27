import React from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Home from "./components/Home";
import Header from "./components/Header";
import Login from "./components/Login";
import FaceAuthentication from "./components/FaceAuthentication";
import EnhancedDashboard from "./components/EnhancedDashboard";
import StudentEnrollment from "./components/StudentEnrollment";
import Footer from "./components/Footer";
import "./styles/Global.css";

function App() {
  const location = useLocation();
  const hideHeaderRoutes = ["/authenticate", "/face-auth"];
  const hideFooterRoutes = ["/authenticate", "/face-auth", "/dashboard"];

  return (
    <div className="app-wrapper">
      {!hideHeaderRoutes.includes(location.pathname) && <Header />}
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/face-auth" element={<FaceAuthentication />} />
          <Route path="/authenticate" element={<FaceAuthentication />} />
          <Route path="/dashboard" element={<EnhancedDashboard />} />
          <Route path="/enroll" element={<StudentEnrollment />} />
        </Routes>
      </main>
      {!hideFooterRoutes.includes(location.pathname) && <Footer />}
    </div>
  );
}

export default function Root() {
  return (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}
