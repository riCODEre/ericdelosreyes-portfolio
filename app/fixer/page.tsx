import type { Metadata } from "next"
import LoginForm from "./components/LoginForm"

export const metadata: Metadata = { title: "Log in · Portfolio admin" }

export default function LoginPage() {
  return <LoginForm />
}
