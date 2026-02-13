import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Logout from "../components/logout";
export default async function DashboardPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-bold">Bem-vindo, {session.user?.name}</h1>

      <p>Email: {session.user?.email}</p>

      <Logout />
    </div>
  );
}
