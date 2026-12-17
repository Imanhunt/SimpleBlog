
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import api from "../api/axios";
import type { Category } from "../types";

function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getErrorMessage = (err: unknown) => {
    if (isAxiosError(err)) {
      const message = err.response?.data?.message;

      if (message === "A category with this slug already exists") {
        return "دسته‌بندی با این نام قبلاً وجود دارد.";
      }

      if (
        message === "Category cannot be deleted because it contains posts"
      ) {
        return "این دسته‌بندی دارای مطلب است و قابل حذف نیست.";
      }

      if (typeof message === "string") {
        return message;
      }
    }

    return "عملیات با خطا مواجه شد.";
  };

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<Category[]>("/categories");
      setCategories(response.data);
    } catch (err) {
      console.error(err);
      setError("دریافت دسته‌بندی‌ها با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("نام دسته‌بندی الزامی است.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("نام دسته‌بندی نباید بیشتر از ۱۰۰ کاراکتر باشد.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId !== null) {
        await api.put(`/categories/${editingId}`, {
          name: trimmedName,
        });
        setSuccess("دسته‌بندی با موفقیت ویرایش شد.");
      } else {
        await api.post("/categories", {
          name: trimmedName,
        });
        setSuccess("دسته‌بندی جدید با موفقیت ایجاد شد.");
      }

      setName("");
      setEditingId(null);
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setName(category.name);
    setError("");
    setSuccess("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName("");
    setError("");
    setSuccess("");
  };

  const handleDelete = async (category: Category) => {
    const confirmed = window.confirm(
      `آیا از حذف دسته‌بندی «${category.name}» مطمئن هستید؟`
    );

    if (!confirmed) return;

    try {
      setDeletingId(category.id);
      setError("");
      setSuccess("");

      await api.delete(`/categories/${category.id}`);

      setSuccess("دسته‌بندی با موفقیت حذف شد.");

      if (editingId === category.id) {
        handleCancelEdit();
      }

      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div>
          <h1>مدیریت دسته‌بندی‌ها</h1>
          <p>ایجاد، ویرایش و حذف دسته‌بندی‌های وبلاگ</p>
        </div>

        <Link to="/admin" className="admin-home-link">
          بازگشت به داشبورد
        </Link>
      </div>

      <form className="category-form" onSubmit={handleSubmit}>
        <h2>
          {editingId !== null
            ? "ویرایش دسته‌بندی"
            : "ایجاد دسته‌بندی جدید"}
        </h2>

        {error && <p className="error-message">{error}</p>}
        {success && <p className="success-message">{success}</p>}

        <div className="category-form-row">
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="نام دسته‌بندی را وارد کنید..."
            maxLength={100}
            required
            disabled={saving}
          />

          <button type="submit" disabled={saving}>
            {saving
              ? "در حال ذخیره..."
              : editingId !== null
                ? "ذخیره تغییرات"
                : "ایجاد دسته‌بندی"}
          </button>

          {editingId !== null && (
            <button
              type="button"
              className="cancel-button"
              onClick={handleCancelEdit}
              disabled={saving}
            >
              انصراف
            </button>
          )}
        </div>
      </form>

      <section className="categories-admin-list">
        <div className="section-heading">
          <h2>فهرست دسته‌بندی‌ها</h2>
          <span>{categories.length} دسته‌بندی</span>
        </div>

        {loading ? (
          <p className="message">در حال دریافت اطلاعات...</p>
        ) : categories.length === 0 ? (
          <p className="message">هنوز دسته‌بندی‌ای ثبت نشده است.</p>
        ) : (
          categories.map((category) => (
            <article className="category-admin-card" key={category.id}>
              <div>
                <h3>{category.name}</h3>
                <p>شناسه: {category.id}</p>
                <p>Slug: {category.slug}</p>
              </div>

              <div className="category-admin-actions">
                <button
                  type="button"
                  className="edit-button"
                  onClick={() => handleEdit(category)}
                  disabled={saving || deletingId !== null}
                >
                  ویرایش
                </button>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() => void handleDelete(category)}
                  disabled={deletingId !== null || saving}
                >
                  {deletingId === category.id ? "در حال حذف..." : "حذف"}
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}

export default AdminCategories;
