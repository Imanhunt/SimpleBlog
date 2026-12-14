
import { Link, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import PostDetails from "./pages/PostDetails";
import Login from "./pages/Login";
import AdminComments from "./pages/AdminComments";
import ProtectedRoute from "./components/ProtectedRoute";
import "./App.css";
import AdminDashboard from "./pages/AdminDashboard";
import AdminPosts from "./pages/AdminPosts";
import PostForm from "./pages/PostForm";
import AdminCategories from "./pages/AdminCategories";

function App() {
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
          </nav>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/posts/:id" element={<PostDetails />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin/posts" element={<AdminPosts />} />

        <Route element={<ProtectedRoute />}>
        <Route
            path="/admin/categories"
            element={<AdminCategories />}
        />
        <Route path="/admin/posts/new" element={<PostForm />} />
        <Route path="/admin/posts/:id/edit" element={<PostForm />} />
        <Route path="/admin" element={<AdminDashboard />} />
          <Route
            path="/admin/comments"
            element={<AdminComments />}
          />
        </Route>
      </Routes>

      <footer className="site-footer">
        <p>© SimpleBlog - تمام حقوق محفوظ است.</p>
      </footer>
    </div>
  );
}

export default App;
