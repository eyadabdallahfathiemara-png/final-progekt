import "next-auth";
import type { DefaultSession } from "next-auth";
declare module "next-auth" {
  interface User { role: "ADMIN" | "MANAGER" | "SALES_REP" }
  interface Session { user: { id: string; role: "ADMIN" | "MANAGER" | "SALES_REP" } & DefaultSession["user"] }
}
import "next-auth/jwt";
declare module "next-auth/jwt" { interface JWT { id?: string; role?: "ADMIN" | "MANAGER" | "SALES_REP" } }
