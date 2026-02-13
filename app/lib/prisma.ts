// lib/prisma.ts
import "dotenv/config";
import { Pool } from 'pg' // Você precisará do pacote 'pg' se estiver usando adapter-pg
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'

const connectionString = `${process.env.DATABASE_URL}`

// Configuração para evitar recriar conexões no Hot Reload do Next.js
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

// Apenas cria nova instância se não existir uma global (cache)
const prisma = globalForPrisma.prisma || (() => {
    const pool = new Pool({ connectionString })
    const adapter = new PrismaPg(pool)
    return new PrismaClient({ adapter })
})()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export { prisma }