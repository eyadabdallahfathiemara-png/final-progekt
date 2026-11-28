"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
export async function loginAction(_previousState: { error: string | null }, formData: FormData) {
  try { await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/dashboard" }); }
  catch (error) { if (error instanceof AuthError) return { error: "Email or password doesn't match." }; throw error; }
  return { error: null };
}
