import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { GuestRoute, ProtectedRoute } from "./auth/RouteGuards";
import Home from "./pages/Home";
import Login from "./pages/Login";
import RegisterAccount from "./pages/RegisterAccount";
import ForgotPassword from "./pages/ForgotPassword";
import AccountStatus from "./pages/AccountStatus";
import RegistrationWizard from "./pages/RegistrationWizard";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import Tree from "./pages/Tree";
import MemberProfile from "./pages/MemberProfile";
import Admin from "./pages/Admin";
import AdminPanghaits from "./pages/AdminPanghaits";
import PanghaitDirectory from "./pages/PanghaitDirectory";
import PanghaitProfile from "./pages/PanghaitProfile";
import SuperAdmin from "./pages/SuperAdmin";

const protectedPage=(page:ReactNode,roles?:Array<"User"|"Admin"|"Super Admin">)=><ProtectedRoute roles={roles}>{page}</ProtectedRoute>;
export default function App(){return <BrowserRouter><Routes>
  <Route path="/" element={<Home/>}/>
  <Route path="/login" element={<GuestRoute><Login/></GuestRoute>}/>
  <Route path="/register" element={<GuestRoute><RegisterAccount/></GuestRoute>}/>
  <Route path="/forgot-password" element={<GuestRoute><ForgotPassword/></GuestRoute>}/>
  <Route path="/account-status" element={<AccountStatus/>}/>
  <Route path="/dashboard" element={protectedPage(<Dashboard/>,["User"])}/>
  <Route path="/records/new" element={protectedPage(<RegistrationWizard/>)}/>
  <Route path="/members" element={protectedPage(<Members/>)}/>
  <Route path="/tree" element={protectedPage(<Tree/>)}/>
  <Route path="/panghaits" element={protectedPage(<PanghaitDirectory/>,["Admin","Super Admin"])}/>
  <Route path="/panghait/:slug" element={protectedPage(<PanghaitProfile/>,["Admin","Super Admin"])}/>
  <Route path="/panghait/:slug/members" element={protectedPage(<Members/>,["Admin","Super Admin"])}/>
  <Route path="/panghait/:slug/tree" element={protectedPage(<Tree/>,["Admin","Super Admin"])}/>
  <Route path="/member/:id" element={protectedPage(<MemberProfile/>)}/>
  <Route path="/admin" element={protectedPage(<Admin/>,["Admin","Super Admin"])}/>
  <Route path="/admin/panghaits" element={protectedPage(<AdminPanghaits/>,["Admin","Super Admin"])}/>
  <Route path="/super-admin" element={protectedPage(<SuperAdmin/>,["Super Admin"])}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></BrowserRouter>}
