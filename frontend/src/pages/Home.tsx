
import { useEffect, useState } from "react";
import api from "../api/axios";
import type { Category, Post } from "../types";
import { Link } from "react-router-dom";

interface PaginatedPostsResponse {
  count: number;
  page: number;
  limit: number;
  totalPages: number;
  sort: string;
  search: string;
  posts: Post[];
}

function Home() {
  const POSTS_PER_PAGE = 6;

  const serverBaseUrl = (
    api.defaults.baseURL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);

  const fetchPosts = async (
    page: number,
    category: string | null,
    query: string
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<PaginatedPostsResponse>(
        "/posts/paginated",
        {
          params: {
            page,
            limit: POSTS_PER_PAGE,
            sort: "newest",
            ...(category ? { category } : {}),
            ...(query ? { q: query } : {}),
          },
        }
      );

      setPosts(response.data.posts);
      setCurrentPage(response.data.page);
      setTotalPages(response.data.totalPages);
      setTotalPosts(response.data.count);
    } catch (err) {
      console.error("Failed to fetch posts:", err);
      setError("دریافت مطالب با مشکل مواجه شد.");
      setPosts([]);
      setTotalPosts(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [postsResponse, categoriesResponse] = await Promise.all([
          api.get<PaginatedPostsResponse>("/posts/paginated", {
            params: {
              page: 1,
              limit: POSTS_PER_PAGE,
              sort: "newest",
            },
          }),
          api.get<Category[]>("/categories"),
        ]);

        setPosts(postsResponse.data.posts);
        setCurrentPage(postsResponse.data.page);
        setTotalPages(postsResponse.data.totalPages);
        setTotalPosts(postsResponse.data.count);
        setCategories(categoriesResponse.data);
      } catch (err) {
        console.error("Failed to load homepage:", err);
        setError("دریافت اطلاعات با مشکل مواجه شد.");
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, []);

  const handleCategoryClick = async (slug: string | null) => {
    setSelectedCategory(slug);
    setIsSearching(false);
    setSearchTerm("");

    await fetchPosts(1, slug, "");

    document.getElementById("posts")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleSearch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const query = searchTerm.trim();

    if (!query) {
      setError("عبارت موردنظر برای جست‌وجو را وارد کنید.");
      return;
    }

    setSelectedCategory(null);
    setIsSearching(true);

    await fetchPosts(1, null, query);

    document.getElementById("posts")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handlePageChange = async (page: number) => {
    if (page < 1 || page > totalPages || loading) return;

    await fetchPosts(
      page,
      selectedCategory,
      isSearching ? searchTerm.trim() : ""
    );

    document.getElementById("posts")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleClearSearch = async () => {
    setSearchTerm("");
    setIsSearching(false);
    setSelectedCategory(null);

    await fetchPosts(1, null, "");
  };

  return (
    <main className="home-container">
      <section className="hero">
        <span className="hero-label">به وبلاگ ما خوش آمدید</span>
        <h1>اینجا دنیای یادگیری شروع می‌شود.</h1>
        <p>
          مطالب آموزشی، تجربیات و تازه‌ترین نوشته‌ها را در SimpleBlog دنبال کنید.
        </p>
      </section>

      <section id="categories" className="categories-section">
        <h2>دسته‌بندی مطالب</h2>

        <div className="categories-list">
          <button
            type="button"
            className={`category-chip ${
              selectedCategory === null && !isSearching ? "active" : ""
            }`}
            onClick={() => handleCategoryClick(null)}
            disabled={loading}
          >
            همه مطالب
          </button>

          {categories.map((category) => (
            <button
              type="button"
              className={`category-chip ${
                selectedCategory === category.slug ? "active" : ""
              }`}
              key={category.id}
              onClick={() => handleCategoryClick(category.slug)}
              disabled={loading}
            >
              {category.name}
            </button>
          ))}
        </div>
      </section>

      <section className="search-section">
        <form className="search-form" onSubmit={handleSearch}>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="عنوان یا متن مطلب موردنظر را جست‌وجو کنید..."
            maxLength={200}
          />

          <button type="submit" disabled={loading}>
            {loading ? "در حال جست‌وجو..." : "جست‌وجو"}
          </button>
        </form>

        {isSearching && (
          <button
            type="button"
            className="clear-search"
            onClick={handleClearSearch}
            disabled={loading}
          >
            پاک کردن جست‌وجو
          </button>
        )}
      </section>

      <section id="posts" className="posts-section">
        <div className="section-heading">
          <div>
            <span className="section-label">مطالعه و یادگیری</span>
            <h2>{isSearching ? "نتایج جست‌وجو" : "آخرین مطالب"}</h2>
          </div>

          <span className="post-count">{totalPosts} مطلب</span>
        </div>

        {loading ? (
          <p className="message">در حال دریافت مطالب...</p>
        ) : error ? (
          <p className="message error">{error}</p>
        ) : posts.length === 0 ? (
          <p className="message">مطلبی برای نمایش پیدا نشد.</p>
        ) : (
          <>
            <div className="posts-grid">
              {posts.map((post) => (
                <article className="post-card" key={post.id}>
                  {post.imageUrl && (
                    <Link
                      to={`/posts/${post.id}`}
                      aria-label={`مشاهده ${post.title}`}
                    >
                      <img
                        src={`${serverBaseUrl}${post.imageUrl}`}
                        alt={post.title}
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "220px",
                          objectFit: "cover",
                          borderRadius: "10px",
                          marginBottom: "16px",
                        }}
                      />
                    </Link>
                  )}

                  <div className="post-card-top">
                    <span className="post-category">
                      {post.categoryName ?? "بدون دسته‌بندی"}
                    </span>

                    <span className="post-date">
                      {post.publishedAt
                        ? new Date(post.publishedAt).toLocaleDateString("fa-IR")
                        : ""}
                    </span>
                  </div>

                  <h3>{post.title}</h3>

                  <p className="post-summary">
                    {post.summary || post.content}
                  </p>

                  <div className="post-card-footer">
                    <span>SimpleBlog</span>
                    <Link to={`/posts/${post.id}`}>
                      مطالعه مطلب ←
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  disabled={currentPage === 1 || loading}
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  صفحه قبل
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((page) => (
                  <button
                    type="button"
                    key={page}
                    className={currentPage === page ? "active" : ""}
                    disabled={loading}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={currentPage === totalPages || loading}
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  صفحه بعد
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default Home;
