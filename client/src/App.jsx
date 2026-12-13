import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute, { GuestOnly } from './components/ProtectedRoute';
import { isConfigured } from './lib/supabase';
import { PageLoader } from './components/ui';
import Home from './pages/Home';
const Register = lazy(() => import('./pages/Register'));
const Login = lazy(() => import('./pages/Login'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const Books = lazy(() => import('./pages/Books'));
const Categories = lazy(() => import('./pages/Categories'));
const IssueBook = lazy(() => import('./pages/IssueBook'));
const ReturnBook = lazy(() => import('./pages/ReturnBook'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const Fines = lazy(() => import('./pages/Fines'));
const About = lazy(() => import('./pages/About'));
const Profile = lazy(() => import('./pages/Profile'));
const ManageBooks = lazy(() => import('./pages/admin/ManageBooks'));
const Students = lazy(() => import('./pages/admin/Students'));
const Messages = lazy(() => import('./pages/admin/Messages'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <>
      {!isConfigured && (
        <div className="bg-amber-400 px-4 py-2 text-center text-sm font-medium text-amber-950">
          Supabase is not configured — copy <code>client/.env.example</code> to <code>client/.env</code> and add your keys.
        </div>
      )}
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="books" element={<Books />} />
          <Route path="categories" element={<Categories />} />
          <Route path="about" element={<About />} />
        </Route>

        <Route path="login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="register" element={<GuestOnly><Register /></GuestOnly>} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="issue" element={<IssueBook />} />
            <Route path="return" element={<ReturnBook />} />
            <Route path="fines" element={<Fines />} />
            <Route path="profile" element={<Profile />} />

            <Route element={<ProtectedRoute role="student" />}>
              <Route path="dashboard" element={<StudentDashboard />} />
            </Route>
            <Route element={<ProtectedRoute role="admin" />}>
              <Route path="admin" element={<AdminDashboard />} />
              <Route path="admin/books" element={<ManageBooks />} />
              <Route path="admin/students" element={<Students />} />
              <Route path="admin/messages" element={<Messages />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}
