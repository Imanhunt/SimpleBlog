
import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

interface LoginProps {
  onLogin: () => void;
}

function Login({ onLogin }: LoginProps) {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await api.post<LoginResponse>("/auth/login", {
        email,
        password,
      });

      if (response.data.user.role !== "EDITOR") {
        setError("شما دسترسی مدیریت ندارید.");
        return;
      }

      sessionStorage.setItem("adminToken", response.data.token);
      sessionStorage.setItem(
        "adminUser",
        JSON.stringify(response.data.user)
      );

      onLogin();
      navigate("/admin/comments", { replace: true });
    } catch (err) {
      console.error("Login failed:", err);
      setError("ایمیل یا رمز عبور اشتباه است.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-container">
      <form className="login-card" onSubmit={handleLogin}>
        <div className="login-icon">S</div>

        <h1>ورود به پنل مدیریت</h1>
        <p>برای مدیریت وبلاگ وارد حساب خود شوید.</p>

        <label htmlFor="email">ایمیل</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ایمیل مدیر"
          required
        />

        <label htmlFor="password">رمز عبور</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="رمز عبور"
          required
        />

        {error && <p className="error-message">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "در حال ورود..." : "ورود به پنل"}
        </button>

        <a href="/" className="login-back">
          بازگشت به وبلاگ
        </a>
      </form>
    </main>
  );
}

export default Login;
