"use server";

import { prisma } from "@/app/lib/prisma";
import bcrypt from "bcryptjs";

export async function registerUser(
  name: string,
  email: string,
  password: string
) {
  if (!name || !email || !password) {
    return { error: "Preencha todos os campos." };
  }

  const userExists = await prisma.user.findUnique({
    where: { email },
  });

  if (userExists) {
    return { error: "Usuário já existe." };
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
  });

  return { success: true };
}
