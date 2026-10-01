import { useEffect, useState } from "react";
import "./App.css";

interface Post {
  id: number;
  title: string;
  content: string;
}

const API_URL = "http://localhost:5000/posts";

function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPosts = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      setPosts(data);
    } catch (error) {
      console.error("Failed to load posts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      alert("Please fill in both fields.");
      return;
    }

    try {
      if (editingId === null) {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title,
            content,
          }),
        });

        const newPost = await response.json();

        setPosts((currentPosts) => [...currentPosts, newPost]);
      } else {
        const response = await fetch(`${API_URL}/${editingId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title,
            content,
          }),
        });

        const data = await response.json();
        const updatedPost = data.post;

        setPosts((currentPosts) =>
          currentPosts.map((post) =>
            post.id === editingId ? updatedPost : post
          )
        );
      }

      setTitle("");
      setContent("");
      setEditingId(null);
    } catch (error) {
      console.error("Failed to save post:", error);
      alert("Something went wrong.");
    }
  };

  const handleEdit = (post: Post) => {
    setEditingId(post.id);
    setTitle(post.title);
    setContent(post.content);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    try {
      await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post.id !== id)
      );
    } catch (error) {
      console.error("Failed to delete post:", error);
      alert("Something went wrong.");
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
  };

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>SimpleBlog</h1>
          <p>A simple blog powered by React & SQL Server</p>
        </div>
      </header>

      <main className="container">
        <section className="form-card">
          <h2>{editingId === null ? "Create New Post" : "Edit Post"}</h2>

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Post title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <textarea
              placeholder="Write your content..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
            />

            <div className="form-buttons">
              <button type="submit">
                {editingId === null ? "Add Post" : "Update Post"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="posts-section">
          <div className="section-title">
            <h2>Posts</h2>
            <span>{posts.length} posts</span>
          </div>

          {loading ? (
            <p className="empty">Loading...</p>
          ) : posts.length === 0 ? (
            <p className="empty">No posts yet.</p>
          ) : (
            <div className="posts-list">
              {posts.map((post) => (
                <article className="post-card" key={post.id}>
                  <div>
                    <h3>{post.title}</h3>
                    <p>{post.content}</p>
                  </div>

                  <div className="post-actions">
                    <button onClick={() => handleEdit(post)}>Edit</button>
                    <button
                      className="delete-button"
                      onClick={() => handleDelete(post.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;