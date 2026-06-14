import { BrowserRouter, Routes, Route } from "react-router-dom";
import Lineage from "./pages/Lineage";
import Home from "./pages/Home";
import Members from "./pages/Members";
import Tree from "./pages/Tree";
import MemberProfile from "./pages/MemberProfile";
import Admin from "./pages/Admin";
import AdminLogin from "./pages/AdminLogin";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          <Route path="/" element={<Home />} />

          <Route path="/members" element={<Members />} />

          <Route path="/tree" element={<Tree />} />

          <Route path="/member/:id" element={<MemberProfile />} />
          <Route path="/lineage" element={<Lineage />} />

          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/forgot-password" element={<ForgotPassword />} />
          <Route path="/admin/reset-password" element={<ResetPassword />} />
          <Route path="/admin/*" element={<ProtectedRoute><Admin /></ProtectedRoute>} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
