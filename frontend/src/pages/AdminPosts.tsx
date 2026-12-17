
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import type { Post } from "../types";

function AdminPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const serverBaseUrl = (
    api.defaults.baseURL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<Post[]>("/posts/admin/all");
      setPosts(response.data);
    } catch (err) {
      console.error(err);
      setError("دریافت مطالب با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPosts();
  }, []);

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "آیا از حذف این مطلب مطمئن هستید؟"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await api.delete(`/posts/${id}`);

      setMessage("مطلب با موفقیت حذف شد.");
      await fetchPosts();
    } catch (err) {
      console.error(err);
      setError(
        "حذف مطلب انجام نشد. ممکن است این مطلب نظر مرتبط داشته باشد."
      );
    }
  };

  const publishedCount = posts.filter(
    (post) => post.status === "PUBLISHED"
  ).length;

  const draftCount = posts.filter(
    (post) => post.status === "DRAFT"
  ).length;

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div>
          <h1>مدیریت مطالب</h1>
          <p>ایجاد، ویرایش و مدیریت مطالب وبلاگ</p>
        </div>

        <div className="admin-header-actions">
          <Link to="/admin" className="admin-home-link">
            بازگشت به داشبورد
          </Link>

          <Link to="/admin/posts/new" className="create-post-button">
            + مطلب جدید
          </Link>
        </div>
      </div>

      <div className="admin-stats">
        <div className="admin-stat">
          <span>کل مطالب</span>
          <strong>{posts.length}</strong>
        </div>

        <div className="admin-stat">
          <span>مطالب منتشرشده</span>
          <strong>{publishedCount}</strong>
        </div>

        <div className="admin-stat">
          <span>پیش‌نویس‌ها</span>
          <strong>{draftCount}</strong>
        </div>
      </div>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      {loading ? (
        <p className="message">در حال دریافت مطالب...</p>
      ) : posts.length === 0 ? (
        <p className="message">هنوز مطلبی ثبت نشده است.</p>
      ) : (
        <section className="admin-posts-list">
          {posts.map((post) => (
            <article className="admin-post-card" key={post.id}>
              {post.imageUrl ? (
                <img
                  src={`${serverBaseUrl}${post.imageUrl}`}
                  alt={post.title}
                  loading="lazy"
                  style={{
                    width: "130px",
                    height: "100px",
                    objectFit: "cover",
                    borderRadius: "10px",
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "130px",
                    height: "100px",
                    borderRadius: "10px",
                    background: "#f0f0f0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  بدون تصویر
                </div>
              )}

              <div className="admin-post-info">
                <h2>{post.title}</h2>

                <p>{post.summary || "بدون خلاصه"}</p>

                <div className="admin-post-meta">
                  <span>شناسه: {post.id}</span>
                  <span>{post.categoryName || "بدون دسته‌بندی"}</span>
                  <span>
                    {new Date(post.createdAt).toLocaleDateString("fa-IR")}
                  </span>
                </div>

                <div style={{ marginTop: "8px", fontSize: "13px" }}>
                  {post.imageUrl && <span>🖼 دارای تصویر </span>}
                  {post.videoUrl && <span>🎬 دارای ویدئو </span>}
                  {!post.imageUrl && !post.videoUrl && (
                    <span>بدون رسانه</span>
                  )}
                </div>
              </div>

              <div className="admin-post-actions">
                <span
                  className={`comment-status ${
                    post.status === "PUBLISHED" ? "approved" : "pending"
                  }`}
                >
                  {post.status === "PUBLISHED"
                    ? "منتشرشده"
                    : "پیش‌نویس"}
                </span>

                <Link
                  to={`/admin/posts/${post.id}/edit`}
                  className="edit-post-button"
                >
                  ویرایش
                </Link>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() => handleDelete(post.id)}
                >
                  حذف
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default AdminPosts;
