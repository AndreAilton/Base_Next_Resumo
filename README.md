Aqui está o arquivo Markdown completo, corrigido e formatado em um único bloco. Você pode copiar e salvar como `guia-configuracao.md`.

```markdown
# Resumo Passo a Passo: Configuração Next.js + Prisma + Auth.js

Este guia cobre a criação do projeto, configuração do banco de dados (PostgreSQL/Neon) com Prisma e autenticação com NextAuth v5 (Beta).

## 1. Criar Projeto Next.js

Cria a aplicação com as configurações padrão (App Router, TypeScript, Tailwind).

```bash
npx create-next-app@latest my-app --yes
cd my-app

```

## 2. Configuração do Banco de Dados (Prisma ORM)

Instalação das dependências do Prisma, Adapter para Postgres (necessário para Neon/Serverless) e tipos.

```bash
# Dependências de desenvolvimento
npm install prisma @types/node @types/pg --save-dev

# Dependências de produção (Cliente e Adapter)
npm install @prisma/client @prisma/adapter-pg pg dotenv

# Inicializar o Prisma
npx prisma init

```

### 2.1 Configurar o Schema (`prisma/schema.prisma`)

> **Nota:** O campo `password` foi adicionado ao model `User` para permitir login com Credenciais. O `output` foi mantido conforme sua configuração original.

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
  output   = "../app/generated/prisma" 
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String?   @unique
  emailVerified DateTime?
  image         String?
  password      String?   // Necessário para Credentials Provider
  accounts      Account[]
  sessions      Session[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}

```

### 2.2 Migrar e Gerar Cliente

Configure a variável `DATABASE_URL` no arquivo `.env` e execute:

```bash
npx prisma migrate dev --name init
npx prisma generate 

```

## 3. Instanciar o Prisma Client

Configuração "Singleton" para evitar múltiplas conexões durante o Hot Reload do Next.js.

**Arquivo:** `app/lib/prisma.ts`

```typescript
// app/lib/prisma.ts
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
// Importação ajustada para o caminho definido no 'output' do schema
import { PrismaClient } from '../generated/prisma' 

const connectionString = `${process.env.DATABASE_URL}`

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

```

## 4. Configuração do Auth.js (NextAuth v5)

Instalar dependências de autenticação e criptografia (bcrypt).

```bash
npm install next-auth@beta @auth/prisma-adapter bcryptjs
npm install @types/bcryptjs --save-dev

```

Gerar o segredo de autenticação (adicione ao `.env` como `AUTH_SECRET`):

```bash
npx auth secret

```

### 4.1 Configuração Principal (`auth.ts`)

Crie este arquivo na raiz do projeto.

**Arquivo:** `./auth.ts`

```typescript
import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/app/lib/prisma";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import type { Adapter } from "next-auth/adapters";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma) as Adapter,
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        // Verifica se usuário existe e se possui senha (login social não tem senha)
        if (!user || !user.password) {
          return null;
        }

        const passwordsMatch = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (passwordsMatch) {
          return user;
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id; // Garante que o ID do usuário esteja no token
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});

```

### 4.2 Rota da API (`route.ts`)

**Arquivo:** `app/api/auth/[...nextauth]/route.ts`

```typescript
import { handlers } from "@/auth" 
export const { GET, POST } = handlers

```

## 5. Server Actions (Registro de Usuário)

Como o Auth.js apenas faz login, precisamos criar uma Server Action para registrar novos usuários no banco.

**Arquivo:** `app/_actions/auth-actions.ts`

```typescript
"use server";

import { prisma } from "@/app/lib/prisma";
import bcrypt from "bcryptjs";

// Função ajustada para receber FormData ou parâmetros diretos, conforme sua preferência.
// Aqui mantive a lógica baseada nos tipos primitivos para clareza.
export async function registerUser(
  name: string,
  email: string,
  password: string
) {
  if (!name || !email || !password) {
    return { error: "Preencha todos os campos." };
  }

  try {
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
  } catch (error) {
    console.error("Erro ao registrar:", error);
    return { error: "Erro interno ao criar conta." };
  }
}

```

```

```