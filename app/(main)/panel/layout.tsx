import type { ReactNode } from "react"
import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"
import { PanelAccessError } from "./components/panel-access-error"
import { getTenantBranding } from "@/config/tenant"
import { RankingRulesLink } from "@/components/ranking/ranking-rules-link"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
  club,
  player,
  coach,
  organizador,
}: {
  children: ReactNode
  club: ReactNode
  player: ReactNode
  coach: ReactNode
  organizador: ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data: userData, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single()

  if (error || !userData) {
    console.error("[PanelLayout] Could not load user role", { code: error?.code, message: error?.message, missingUser: !userData })
    return <PanelAccessError />
  }

  const showRankingRules = userData.role === "PLAYER" || userData.role === "ORGANIZADOR"
  const darkFooter = userData.role === "PLAYER" && getTenantBranding().key === "padel-fv"

  return (
    <div className="min-h-screen bg-background">
      {userData.role === "CLUB" && club}
      {userData.role === "PLAYER" && player}
      {userData.role === "COACH" && coach}
      {userData.role === "ORGANIZADOR" && organizador}
      {!["CLUB", "PLAYER", "COACH", "ORGANIZADOR"].includes(userData.role || "") && children}
      {showRankingRules && <footer aria-label="Ayuda del panel" className={darkFooter ? "bg-[#152340]" : "bg-background"}>
        <div className="container mx-auto px-4 pb-6 pt-2 text-center sm:px-6">
          <RankingRulesLink dark={darkFooter} />
        </div>
      </footer>}
    </div>
  )
}
