
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import type { Post, Category } from "../types";

function PostForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(id);

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const serverBaseUrl = (
    api.defaults.baseURL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  useEffect(() => {
    const loadFormData = async () => {
      try {
        setLoading(true);
        setError("");

        const categoriesResponse = await api.get<Category[]>("/categories");
        setCategories(categoriesResponse.data);

        if (isEditing) {
          const postResponse = await api.get<Post>(
            `/posts/admin/${id}`
          );

          const post = postResponse.data;

          setTitle(post.title);
          setContent(post.content);
          setSummary(post.summary || "");

          setCategoryId(
            post.categoryId ? String(post.categoryId) : ""
          );

          setStatus(post.status);

          setCurrentImageUrl(post.imageUrl);
          setCurrentVideoUrl(post.videoUrl);
        }
      } catch (err) {
        console.error(err);
        setError("دریافت اطلاعات فرم با مشکل مواجه شد.");
      } finally {
        setLoading(false);
      }
    };

    void loadFormData();
  }, [id, isEditing]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("عنوان و متن مطلب الزامی هستند.");
      return;
    }

    if (summary.length > 500) {
      setError("خلاصه مطلب نباید بیشتر از ۵۰۰ کاراکتر باشد.");
      return;
    }

    if (imageFile && imageFile.size > 5 * 1024 * 1024) {
      setError("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
      return;
    }

    if (videoFile && videoFile.size > 100 * 1024 * 1024) {
      setError("حجم ویدئو نباید بیشتر از ۱۰۰ مگابایت باشد.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("content", content.trim());
      formData.append("summary", summary.trim());
      formData.append("status", status);

      if (categoryId) {
        formData.append("categoryId", categoryId);
      }

      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (videoFile) {
        formData.append("video", videoFile);
      }

      if (isEditing) {
        await api.put(`/posts/${id}`, formData);
      } else {
        await api.post("/posts", formData);
      }

      navigate("/admin/posts");
    } catch (err) {
      console.error(err);
      setError("ذخیره مطلب انجام نشد. اطلاعات و فایل‌های انتخاب‌شده را بررسی کنید.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="admin-container">
        <p className="message">در حال دریافت اطلاعات...</p>
      </main>
    );
  }

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div>
          <h1>{isEditing ? "ویرایش مطلب" : "ایجاد مطلب جدید"}</h1>
          <p>اطلاعات مطلب وبلاگ را وارد کنید.</p>
        </div>

        <Link to="/admin/posts" className="admin-home-link">
          بازگشت به مطالب
        </Link>
      </div>

      <form className="post-form" onSubmit={handleSubmit}>
        {error && <p className="error-message">{error}</p>}

        <div className="form-group">
          <label htmlFor="post-title">عنوان مطلب</label>
          <input
            id="post-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="عنوان مطلب را وارد کنید"
            maxLength={200}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="post-summary">خلاصه مطلب</label>
          <textarea
            id="post-summary"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            placeholder="خلاصه کوتاهی از مطلب..."
            maxLength={500}
            rows={3}
          />
          <small>{summary.length} / 500</small>
        </div>

        <div className="form-group">
          <label htmlFor="post-content">متن کامل مطلب</label>
          <textarea
            id="post-content"
            className="post-content-input"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="متن کامل مطلب را بنویسید..."
            required
            rows={12}
          />
        </div>

        <div className="form-group">
          <label htmlFor="post-image">
            تصویر مطلب (حداکثر ۵ مگابایت)
          </label>

          <input
            id="post-image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) =>
              setImageFile(event.target.files?.[0] ?? null)
            }
          />

          {imageFile && (
            <small>تصویر انتخاب‌شده: {imageFile.name}</small>
          )}

          {currentImageUrl && !imageFile && (
            <div className="media-preview">
              <p>تصویر فعلی مطلب:</p>
              <img
                src={`${serverBaseUrl}${currentImageUrl}`}
                alt="تصویر فعلی مطلب"
                style={{
                  maxWidth: "300px",
                  maxHeight: "200px",
                  objectFit: "contain"
                }}
              />
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="post-video">
            ویدئوی مطلب (حداکثر ۱۰۰ مگابایت)
          </label>

          <input
            id="post-video"
            type="file"
            accept="video/mp4,video/webm,video/ogg"
            onChange={(event) =>
              setVideoFile(event.target.files?.[0] ?? null)
            }
          />

          {videoFile && (
            <small>ویدئوی انتخاب‌شده: {videoFile.name}</small>
          )}

          {currentVideoUrl && !videoFile && (
            <div className="media-preview">
              <p>ویدئوی فعلی مطلب:</p>
              <video
                src={`${serverBaseUrl}${currentVideoUrl}`}
                controls
                style={{
                  maxWidth: "100%",
                  maxHeight: "300px"
                }}
              />
            </div>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="post-category">دسته‌بندی</label>

            <select
              id="post-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">بدون دسته‌بندی</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="post-status">وضعیت مطلب</label>

            <select
              id="post-status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as "DRAFT" | "PUBLISHED")
              }
            >
              <option value="DRAFT">پیش‌نویس</option>
              <option value="PUBLISHED">انتشار مطلب</option>
            </select>
          </div>
        </div>

        <div className="post-form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? "در حال ذخیره..."
              : isEditing
                ? "ذخیره تغییرات"
                : "ذخیره مطلب"}
          </button>

          <Link to="/admin/posts">انصراف</Link>
        </div>
      </form>
    </main>
  );
}

export default PostForm;
