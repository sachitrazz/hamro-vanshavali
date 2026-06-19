import { BrowserRouter, Routes, Route } from "react-router-dom";
import Lineage from "./pages/Lineage";
import About from "./pages/About";
import Home from "./pages/Home";
import Members from "./pages/Members";
import Branches from "./pages/Branches";
import BranchDetail from "./pages/BranchDetail";
import News from "./pages/News";
import Tree from "./pages/Tree";
import MemberProfile from "./pages/MemberProfile";
import Admin from "./pages/Admin";
import AdminLogin from "./pages/AdminLogin";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { FamilyProvider } from "./context/FamilyContext";
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";

function App() {
  return (
    <AuthProvider>
      <FamilyProvider>
        <LanguageProvider>
          <ThemeProvider>
          <BrowserRouter>
          <Routes>

            <Route path="/" element={<Home />} />

            <Route path="/members" element={<Members />} />

            <Route path="/branches" element={<Branches />} />
            <Route path="/branches/:id" element={<BranchDetail />} />

            <Route path="/tree" element={<Tree />} />

            <Route path="/news" element={<News />} />

            <Route path="/member/:id" element={<MemberProfile />} />
            <Route path="/lineage" element={<Lineage />} />
            <Route path="/about" element={<About />} />

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/forgot-password" element={<ForgotPassword />} />
            <Route path="/admin/reset-password" element={<ResetPassword />} />
            <Route path="/admin/*" element={<ProtectedRoute><Admin /></ProtectedRoute>} />

          </Routes>
          </BrowserRouter>
          </ThemeProvider>
        </LanguageProvider>
      </FamilyProvider>
    </AuthProvider>
  );
}

export default App;
