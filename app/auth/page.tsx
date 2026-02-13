"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { registerUser } from "../actions/auth-actions";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (isLogin) {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Email ou senha inválidos.");
        return;
      }

      window.location.href = "/dashboard";
    } else {
      const result = await registerUser(name, email, password);

      if (result?.error) {
        setError(result.error);
        return;
      }

      // Após registrar, faz login automático
      await signIn("credentials", {
        email,
        password,
        callbackUrl: "/dashboard",
      });
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col gap-6 w-96 p-8 border rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold text-center">
          {isLogin ? "Login" : "Criar Conta"}
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!isLogin && (
            <input
              type="text"
              placeholder="Nome"
              className="border p-2 rounded"
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email"
            className="border p-2 rounded"
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Senha"
            className="border p-2 rounded"
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <p className="text-red-500 text-sm text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="bg-black text-white p-2 rounded hover:opacity-80"
          >
            {isLogin ? "Entrar" : "Registrar"}
          </button>
        </form>

        <div className="relative flex items-center">
          <div className="flex-grow border-t"></div>
          <span className="mx-4 text-sm text-gray-500">ou</span>
          <div className="flex-grow border-t"></div>
        </div>

        <button
          onClick={() =>
            signIn("google", { callbackUrl: "/dashboard" })
          }
          className="border p-2 rounded hover:bg-gray-100 transition"
        >
          Entrar com Google
        </button>

        <button
          onClick={() => setIsLogin(!isLogin)}
          className="text-sm underline text-center"
        >
          {isLogin
            ? "Não tem conta? Criar conta"
            : "Já tem conta? Fazer login"}
        </button>
      </div>
    </div>
  );
}
