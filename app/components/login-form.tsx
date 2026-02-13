// components/login-form.tsx
"use client"

import { loginAction, googleLoginAction } from "@/app/actions/auth-actions"
import { useFormStatus } from "react-dom"

export default function LoginForm() {
  return (
    <div className="flex flex-col gap-4 max-w-sm mx-auto p-4 border rounded">
      {/* Formulário de Credenciais */}
      <form action={loginAction} className="flex flex-col gap-2">
        <input 
          name="email" 
          type="email" 
          placeholder="seu@email.com" 
          className="border p-2 rounded"
          required 
        />
        <input 
          name="password" 
          type="password" 
          placeholder="******" 
          className="border p-2 rounded"
          required 
        />
        <SubmitButton />
      </form>

      <div className="text-center text-sm">ou</div>

      {/* Botão do Google */}
      <form action={googleLoginAction}>
        <button 
          type="submit" 
          className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
        >
          Entrar com Google
        </button>
      </form>
    </div>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button 
      type="submit" 
      disabled={pending}
      className="bg-black text-white p-2 rounded disabled:opacity-50"
    >
      {pending ? "Entrando..." : "Entrar com Email"}
    </button>
  )
}