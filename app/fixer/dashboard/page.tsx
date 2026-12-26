import type { Metadata } from "next"
import AdminShell from "../components/AdminShell"

export const metadata: Metadata = { title: "Dashboard · Portfolio admin" }

export default function DashboardPage() {
  return <AdminShell />
}
