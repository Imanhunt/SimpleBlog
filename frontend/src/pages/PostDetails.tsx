
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import type { Post, Comment } from "../types";

function PostDetails() {
  const { id } = useParams<{ id: string }>();

  const serverBaseUrl = (
    api.defaults.baseURL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const postResponse = await api.get<Post>(`/posts/${id}`);
        setPost(postResponse.data);

        const commentsResponse = await api.get<Comment[]>(
          `/comments/post/${id}`
        );

        setComments(commentsResponse.data);
      } catch (err) {
        console.error("Failed to load post:", err);
        setError("دریافت اطلاعات مطلب با مشکل مواجه شد.");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      void loadData();
    }
  }, [id]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSubmitMessage("");
    setSubmitError("");

    if (!name.trim() || !email.trim() || !content.trim()) {
      setSubmitError("لطفاً تمام فیلدها را تکمیل کنید.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post("/comments", {
        postId: Number(id),
        name: name.trim(),
        email: email.trim(),
        content: content.trim(),
      });

      setSubmitMessage(
        response.data.message || "نظر شما با موفقیت ثبت شد."
      );

      setName("");
      setEmail("");
      setContent("");
    } catch (err) {
      console.error("Failed to submit comment:", err);
      setSubmitError(
        "ثبت نظر انجام نشد. لطفاً اطلاعات واردشده را بررسی کنید."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="detail-container">
        <p className="message">در حال دریافت مطلب...</p>
      </main>
    );
  }

  if (error || !post) {
    return (
      <main className="detail-container">
        <p className="message error">
          {error || "مطلب موردنظر پیدا نشد."}
        </p>
        <Link to="/" className="back-link">
          بازگشت به صفحه اصلی
        </Link>
      </main>
    );
  }

  return (
    <main className="detail-container">
      <Link to="/" className="back-link">
        ← بازگشت به مطالب
      </Link>

      <article className="detail-card">
        <div className="detail-meta">
          <span>{post.categoryName ?? "بدون دسته‌بندی"}</span>
          <span>
            {post.publishedAt
              ? new Date(post.publishedAt).toLocaleDateString("fa-IR")
              : ""}
          </span>
        </div>

        <h1>{post.title}</h1>

        {post.summary && (
          <p className="detail-summary">{post.summary}</p>
        )}

        {post.imageUrl && (
          <div className="detail-media">
            <img
              src={`${serverBaseUrl}${post.imageUrl}`}
              alt={post.title}
              style={{
                display: "block",
                width: "100%",
                maxHeight: "550px",
                objectFit: "contain",
                borderRadius: "12px",
                margin: "24px auto",
              }}
            />
          </div>
        )}

        <div className="detail-divider" />

        <div className="detail-content">{post.content}</div>

        {post.videoUrl && (
          <div className="detail-media">
            <h3>ویدئوی مطلب</h3>
            <video
              src={`${serverBaseUrl}${post.videoUrl}`}
              controls
              preload="metadata"
              style={{
                display: "block",
                width: "100%",
                maxHeight: "500px",
                borderRadius: "12px",
                margin: "20px auto",
                background: "#000",
              }}
            >
              مرورگر شما از پخش ویدئو پشتیبانی نمی‌کند.
            </video>
          </div>
        )}

        <div className="detail-footer">
          <span>نویسنده: SimpleBlog</span>
          <span>SimpleBlog</span>
        </div>
      </article>

      <section className="comments-section">
        <h2>نظرات کاربران</h2>

        {comments.length === 0 ? (
          <p className="message">
            هنوز نظری برای این مطلب ثبت نشده است.
          </p>
        ) : (
          <div className="comments-list">
            {comments.map((comment) => (
              <article className="comment-card" key={comment.id}>
                <div className="comment-header">
                  <strong>{comment.name}</strong>
                  <span>
                    {new Date(comment.createdAt).toLocaleDateString("fa-IR")}
                  </span>
                </div>

                <p>{comment.content}</p>
              </article>
            ))}
          </div>
        )}

        <div className="comment-form-card">
          <h3>نظر خود را بنویسید</h3>
          <p className="comment-hint">
            نظر شما پس از بررسی و تأیید مدیر نمایش داده می‌شود.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="comment-name">نام</label>
            <input
              id="comment-name"
              type="text"
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="نام شما"
              required
            />

            <label htmlFor="comment-email">ایمیل</label>
            <input
              id="comment-email"
              type="email"
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              required
            />

            <label htmlFor="comment-content">متن نظر</label>
            <textarea
              id="comment-content"
              rows={5}
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="نظر خود را بنویسید..."
              required
            />

            {submitMessage && (
              <p className="success-message">{submitMessage}</p>
            )}

            {submitError && (
              <p className="error-message">{submitError}</p>
            )}

            <button type="submit" disabled={submitting}>
              {submitting ? "در حال ارسال..." : "ارسال نظر"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default PostDetails;
