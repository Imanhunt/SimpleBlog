
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { logout } from "../utils/auth";

interface AdminComment {
  id: number;
  postId: number;
  name: string;
  email: string;
  content: string;
  status: "PENDING" | "APPROVED";
  createdAt: string;
}

function AdminComments() {
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<AdminComment[]>("/comments/admin/all");
      setComments(response.data);
    } catch (err) {
      console.error(err);
      setError("دریافت نظرات با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchComments();
  }, []);

  const approveComment = async (id: number) => {
    try {
      setProcessingId(id);
      setMessage("");

      await api.patch(`/comments/admin/${id}/approve`);

      setMessage("نظر با موفقیت تأیید شد.");
      await fetchComments();
    } catch (err) {
      console.error(err);
      setError("تأیید نظر انجام نشد.");
    } finally {
      setProcessingId(null);
    }
  };

  const deleteComment = async (id: number) => {
    if (!window.confirm("از حذف این نظر مطمئنی؟")) return;

    try {
      setProcessingId(id);
      setMessage("");

      await api.delete(`/comments/admin/${id}`);

      setMessage("نظر با موفقیت حذف شد.");
      await fetchComments();
    } catch (err) {
      console.error(err);
      setError("حذف نظر انجام نشد.");
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = comments.filter(
    (comment) => comment.status === "PENDING"
  ).length;

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div>
          <h1>مدیریت نظرات</h1>
          <p>بررسی، تأیید و حذف نظرات کاربران</p>
        </div>

        <Link to="/" className="admin-home-link">
          بازگشت به وبلاگ
        </Link>

        
        <button className="logout-button" onClick={logout}>
            خروج از حساب
        </button>

      </div>

      <div className="admin-stats">
        <div className="admin-stat">
          <span>کل نظرات</span>
          <strong>{comments.length}</strong>
        </div>

        <div className="admin-stat">
          <span>در انتظار تأیید</span>
          <strong>{pendingCount}</strong>
        </div>
      </div>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      {loading ? (
        <p className="message">در حال دریافت نظرات...</p>
      ) : comments.length === 0 ? (
        <p className="message">هنوز نظری ثبت نشده است.</p>
      ) : (
        <section className="admin-comments-list">
          {comments.map((comment) => (
            <article className="admin-comment-card" key={comment.id}>
              <div className="admin-comment-header">
                <div>
                  <h3>{comment.name}</h3>
                  <span>{comment.email}</span>
                </div>

                <span
                  className={`comment-status ${
                    comment.status === "PENDING" ? "pending" : "approved"
                  }`}
                >
                  {comment.status === "PENDING"
                    ? "در انتظار تأیید"
                    : "تأیید شده"}
                </span>
              </div>

              <p className="admin-comment-content">{comment.content}</p>

              <div className="admin-comment-meta">
                <span>شناسه نظر: {comment.id}</span>
                <span>شناسه مطلب: {comment.postId}</span>
                <span>
                  {new Date(comment.createdAt).toLocaleDateString("fa-IR")}
                </span>
              </div>

              <div className="admin-comment-actions">
                {comment.status === "PENDING" && (
                  <button
                    className="approve-button"
                    disabled={processingId !== null}
                    onClick={() => approveComment(comment.id)}
                  >
                    تأیید نظر
                  </button>
                )}

                <button
                  className="delete-button"
                  disabled={processingId !== null}
                  onClick={() => deleteComment(comment.id)}
                >
                  حذف نظر
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default AdminComments;
