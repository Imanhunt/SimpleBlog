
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
            api.get<Comment[]>("/comments/admin/all"),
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

    void fetchDashboardData();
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

  const imagePosts = posts.filter((post) => post.imageUrl).length;
  const videoPosts = posts.filter((post) => post.videoUrl).length;

  const recentPosts = [...posts]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div>
          <h1>داشبورد مدیریت</h1>
          <p>به پنل مدیریت SimpleBlog خوش آمدید.</p>
        </div>

        <Link to="/admin/posts/new" className="create-post-button">
          + ایجاد مطلب جدید
        </Link>
      </div>

      {loading ? (
        <p className="message">در حال دریافت آمار...</p>
      ) : error ? (
        <p className="error-message">{error}</p>
      ) : (
        <>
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

            <div className="admin-stat-card">
              <span>🖼️</span>
              <h3>مطالب دارای تصویر</h3>
              <strong>{imagePosts}</strong>
            </div>

            <div className="admin-stat-card">
              <span>🎬</span>
              <h3>مطالب دارای ویدئو</h3>
              <strong>{videoPosts}</strong>
            </div>
          </div>

          <h2 className="admin-section-title">آخرین مطالب</h2>

          <section className="admin-posts-list">
            {recentPosts.length === 0 ? (
              <p className="message">هنوز مطلبی ثبت نشده است.</p>
            ) : (
              recentPosts.map((post) => (
                <article className="admin-post-card" key={post.id}>
                  <div className="admin-post-info">
                    <h2>{post.title}</h2>
                    <p>{post.summary || "بدون خلاصه"}</p>
                    <div className="admin-post-meta">
                      <span>شناسه: {post.id}</span>
                      <span>
                        {new Date(post.createdAt).toLocaleDateString("fa-IR")}
                      </span>
                      <span>
                        {post.status === "PUBLISHED"
                          ? "منتشرشده"
                          : "پیش‌نویس"}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/admin/posts/${post.id}/edit`}
                    className="edit-post-button"
                  >
                    ویرایش
                  </Link>
                </article>
              ))
            )}
          </section>
        </>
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
