import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/login.css";
import { login } from "../services/authService";
import logo from "../assets/cfe.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const data = await login(email.trim().toLowerCase(), password);

      localStorage.setItem("token", data.token);
      localStorage.setItem("rol", data.rol);
      localStorage.setItem("user", JSON.stringify(data));

      if (data.rol === "admin") navigate("/admin");
      if (data.rol === "jefe") navigate("/jefe");
      if (data.rol === "trabajador") navigate("/trabajador");
    } catch (err) {
      setError("Credenciales incorrectas");
    }
  };

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleSubmit}>
        <img src={logo} alt="CFE" className="logo" />

        <h2>Inventarios CFE</h2>
        <p>Acceso al sistema interno</p>

        <div className="input-group">
          <span>📧</span>
          <input
            type="email"
            placeholder="Correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <span>🔒</span>
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p style={{ color: "red", marginBottom: "10px" }}>{error}</p>}

        <button type="submit">Iniciar sesión</button>
      </form>
    </div>
  );
}