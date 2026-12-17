
import { useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";

import Home from "./pages/Home";
import PostDetails from "./pages/PostDetails";
import Login from "./pages/Login";
import AdminComments from "./pages/AdminComments";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import AdminPosts from "./pages/AdminPosts";
import PostForm from "./pages/PostForm";
import AdminCategories from "./pages/AdminCategories";

import "./App.css";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    () => Boolean(sessionStorage.getItem("adminToken"))
  );

  const navigate = useNavigate();

  const handleLogout = () => {
    sessionStorage.removeItem("adminToken");
    setIsLoggedIn(false);
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="app" dir="rtl">
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-icon">S</span>
            <span>SimpleBlog</span>
          </Link>

          <nav>
            <Link to="/">صفحه اصلی</Link>
            <a href="/#categories">دسته‌بندی‌ها</a>
            <a href="/#posts">مطالب</a>

            {isLoggedIn ? (
              <>
                <Link to="/admin">پنل مدیریت</Link>
                <button
                  type="button"
                  className="admin-logout-button"
                  onClick={handleLogout}
                >
                  خروج از حساب
                </button>
              </>
            ) : (
              <Link to="/admin/login" className="admin-login-link">
                ورود مدیر
              </Link>
            )}
          </nav>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/posts/:id" element={<PostDetails />} />
        <Route
          path="/admin/login"
          element={
            <Login onLogin={() => setIsLoggedIn(true)} />
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/posts" element={<AdminPosts />} />
          <Route path="/admin/posts/new" element={<PostForm />} />
          <Route path="/admin/posts/:id/edit" element={<PostForm />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/comments" element={<AdminComments />} />
        </Route>
      </Routes>

      <footer className="site-footer">
        <p>© SimpleBlog - تمام حقوق محفوظ است.</p>
      </footer>
    </div>
  );
}

export default App;
