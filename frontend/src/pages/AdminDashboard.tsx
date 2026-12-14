
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import type { Post, Category } from "../types";

interface Comment {
  id: number;
  status: string;
}

function AdminDashboard() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [postsResponse, categoriesResponse, commentsResponse] =
          await Promise.all([
            api.get<Post[]>("/posts/admin/all"),
            api.get<Category[]>("/categories"),
            api.get<Comment[]>("/comments/admin/all")
          ]);

        setPosts(postsResponse.data);
        setCategories(categoriesResponse.data);
        setComments(commentsResponse.data);
      } catch (err) {
        console.error("Dashboard data error:", err);
        setError("دریافت اطلاعات داشبورد با مشکل مواجه شد.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const publishedPosts = posts.filter(
    (post) => post.status === "PUBLISHED"
  ).length;

  const draftPosts = posts.filter(
    (post) => post.status === "DRAFT"
  ).length;

  const pendingComments = comments.filter(
    (comment) => comment.status === "PENDING"
  ).length;

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div>
          <h1>داشبورد مدیریت</h1>
          <p>به پنل مدیریت SimpleBlog خوش آمدید.</p>
        </div>
      </div>

      {loading ? (
        <p>در حال دریافت آمار...</p>
      ) : error ? (
        <p className="error-message">{error}</p>
      ) : (
        <div className="admin-dashboard-stats">
          <div className="admin-stat-card">
            <span>📝</span>
            <h3>کل مطالب</h3>
            <strong>{posts.length}</strong>
          </div>

          <div className="admin-stat-card">
            <span>🌐</span>
            <h3>مطالب منتشرشده</h3>
            <strong>{publishedPosts}</strong>
          </div>

          <div className="admin-stat-card">
            <span>📄</span>
            <h3>پیش‌نویس‌ها</h3>
            <strong>{draftPosts}</strong>
          </div>

          <div className="admin-stat-card">
            <span>📁</span>
            <h3>دسته‌بندی‌ها</h3>
            <strong>{categories.length}</strong>
          </div>

          <div className="admin-stat-card">
            <span>💬</span>
            <h3>کل نظرات</h3>
            <strong>{comments.length}</strong>
          </div>

          <div className="admin-stat-card">
            <span>⏳</span>
            <h3>نظرات در انتظار تأیید</h3>
            <strong>{pendingComments}</strong>
          </div>
        </div>
      )}

      <h2 className="admin-section-title">بخش‌های مدیریت</h2>

      <div className="admin-dashboard-grid">
        <Link to="/admin/posts" className="admin-dashboard-card">
          <span>📝</span>
          <h2>مدیریت مطالب</h2>
          <p>ایجاد، ویرایش و حذف مطالب وبلاگ</p>
        </Link>

        <Link to="/admin/categories" className="admin-dashboard-card">
          <span>📁</span>
          <h2>مدیریت دسته‌بندی‌ها</h2>
          <p>ایجاد و مدیریت دسته‌بندی‌ها</p>
        </Link>

        <Link to="/admin/comments" className="admin-dashboard-card">
          <span>💬</span>
          <h2>مدیریت نظرات</h2>
          <p>بررسی و تأیید نظرات کاربران</p>
        </Link>
      </div>
    </main>
  );
}

export default AdminDashboard;
