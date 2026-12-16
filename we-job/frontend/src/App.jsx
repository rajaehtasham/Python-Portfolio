import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import PublicLayout from "./layouts/PublicLayout";
import LandingPage from "./pages/public/LandingPage";
import BrowseJobsPage from "./pages/public/BrowseJobsPage";
import BrowseCompaniesPage from "./pages/public/BrowseCompaniesPage";
import {
  AboutPage,
  AuthPhasePreviewPage,
  ContactPage,
} from "./pages/public/StaticInfoPages";

export default function App() {
  return (
    <BrowserRouter>
      <PublicLayout>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/jobs" element={<BrowseJobsPage />} />
          <Route path="/companies" element={<BrowseCompaniesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<AuthPhasePreviewPage mode="login" />} />
          <Route path="/register" element={<AuthPhasePreviewPage mode="register" />} />
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </PublicLayout>
    </BrowserRouter>
  );
}
