jest.mock("@/lib/services/player-list-settings.service", () => ({
  getPlayerListSettings: jest.fn(),
}))
import { getPlayerListSettings } from "@/lib/services/player-list-settings.service"
import { DEFAULT_PLAYER_LIST_CONFIG } from "@/lib/players/player-list-settings"
jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status || 200,
      json: async () => body,
    }),
  },
}))
jest.mock("@/utils/supabase/server", () => ({ createClient: jest.fn() }))
jest.mock("@/utils/tournament-permissions", () => ({ checkTournamentAccess: jest.fn() }))
jest.mock("@/lib/services/player-search-service", () => ({
  searchPlayersGlobally: jest.fn(),
  searchPlayersForTournament: jest.fn(),
}))

import { POST } from "../route"
import { createClient } from "@/utils/supabase/server"
import { searchPlayersGlobally } from "@/lib/services/player-search-service"

const organizationId = "11111111-1111-4111-8111-111111111111"

describe("organizer player directory", () => {
  const membershipQuery = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(getPlayerListSettings).mockResolvedValue({ config: DEFAULT_PLAYER_LIST_CONFIG, canEdit: true, configured: true, available: true })
    membershipQuery.maybeSingle.mockResolvedValue({ data: { id: "member" } })
    ;(createClient as jest.Mock).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "organizer" } } }) },
      from: (table: string) => table === "organization_members"
        ? membershipQuery
        : {
          select: () => ({ eq: () => ({ single: async () => ({ data: { role: "ORGANIZADOR" } }) }) }),
        },
    })
    ;(searchPlayersGlobally as jest.Mock).mockResolvedValue({ players: [], total: 0 })
  })

  it.each([
    { searchTerm: "", categoryFilter: "all" },
    { searchTerm: "", categoryFilter: "7ma", page: 2 },
    { searchTerm: "jugador@example.com", searchField: "email" },
    { searchTerm: "+54 (11) 1234-5678", searchField: "phone" },
  ])("queries the whole tenant for %j", async (filters) => {
    const response = await POST(new Request("http://localhost/api/players/search", {
      method: "POST",
      body: JSON.stringify({ scope: "organization", organizationId, ...filters }),
    }))

    expect(response.status).toBe(200)
    expect(searchPlayersGlobally).toHaveBeenCalledWith(expect.objectContaining(filters))
  })

  it("applies saved defaults and accepts a validated temporary view", async () => {
    const saved = { ...DEFAULT_PLAYER_LIST_CONFIG, account: "linked" as const, gender: "FEMALE" as const }
    jest.mocked(getPlayerListSettings).mockResolvedValue({ config: saved, canEdit: true, configured: true, available: true })
    const request = (extra = {}) => new Request("http://localhost/api/players/search", {
      method: "POST", body: JSON.stringify({ scope: "organization", organizationId, ...extra }),
    })
    expect((await POST(request())).status).toBe(200)
    expect(searchPlayersGlobally).toHaveBeenLastCalledWith(expect.objectContaining({ accountFilter: "linked", genderFilter: "FEMALE", sortRules: saved.rules }))
    const temporary = { ...DEFAULT_PLAYER_LIST_CONFIG, rules: [{ field: "account", direction: "desc" }] }
    expect((await POST(request({ listConfig: temporary }))).status).toBe(200)
    expect(searchPlayersGlobally).toHaveBeenLastCalledWith(expect.objectContaining({ accountFilter: "all", genderFilter: "all", sortRules: temporary.rules }))
    expect((await POST(request({ listConfig: { ...temporary, rules: [] } }))).status).toBe(400)
  })

  it("requires active organizer membership before reading the global directory", async () => {
    membershipQuery.maybeSingle.mockResolvedValue({ data: null })
    const response = await POST(new Request("http://localhost/api/players/search", {
      method: "POST",
      body: JSON.stringify({ scope: "organization", organizationId, searchField: "email" }),
    }))

    expect(response.status).toBe(403)
    expect(searchPlayersGlobally).not.toHaveBeenCalled()
  })
})
