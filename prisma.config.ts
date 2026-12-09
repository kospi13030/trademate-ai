import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // generate는 DB 연결이 필요 없으므로 기본값을 둔다.
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
});
