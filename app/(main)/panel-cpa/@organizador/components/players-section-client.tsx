"use client"

import { useState, useCallback, useEffect, useRef, useTransition } from 'react'
import PlayerSortDialog from '@/components/players/player-sort-dialog'
import { savePlayerListSettings } from '@/app/actions/player-list-settings'
import { DEFAULT_PLAYER_LIST_CONFIG, PLAYER_SORT_FIELDS, type PlayerListSettings, type PlayerListConfig } from '@/lib/players/player-list-settings'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Loader2, UserRoundCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PlayerIdentityTransferDialog } from '@/components/players/player-identity-transfer-dialog'
import { searchPlayersOrganization } from '@/lib/api/supabase-edge'
import PlayersTableWithActions from '@/components/players/players-table-with-actions'
import { useDebounce } from '@/hooks/use-debounce'
import { useToast } from '@/components/ui/use-toast'
import { PaginationControl } from '@/components/ui/pagination'
import type { PlayerData } from '@/lib/services/players/players.service'

const PAGE_SIZE = 10
const SEARCH_INPUT_CONFIG = {
  identity: { placeholder: 'Buscar por nombre, apellido o DNI...', label: 'Nombre, apellido o DNI del jugador', inputMode: 'text' },
  email: { placeholder: 'Buscar por correo electrónico...', label: 'Correo electrónico del jugador', inputMode: 'email' },
  phone: { placeholder: 'Buscar por teléfono...', label: 'Teléfono del jugador', inputMode: 'tel' },
} as const

interface Category {
  name: string
  level: number | null
  initial_score: number
}

interface PlayersSectionClientProps {
  settings?: PlayerListSettings
  initialPlayers: PlayerData[]
  categories: Category[]
  organizationId: string
  totalPlayers: number
  canResolvePlayerIdentity: boolean
}

export default function PlayersSectionClient({
  initialPlayers,
  settings,
  categories,
  organizationId,
  totalPlayers,
  canResolvePlayerIdentity
}: PlayersSectionClientProps) {
  const [players, setPlayers] = useState(initialPlayers)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchField, setSearchField] = useState<keyof typeof SEARCH_INPUT_CONFIG>('identity')
  const [config, setConfig] = useState(settings?.config ?? DEFAULT_PLAYER_LIST_CONFIG)
  const [savedConfig, setSavedConfig] = useState(settings?.configured ? settings.config : null)
  const [isSaving, startSaveTransition] = useTransition()
  const categoryFilter = config.category
  const setCategoryFilter = (category: string): void => setConfig(previous => ({ ...previous, category }))
  const [isSearching, setIsSearching] = useState(false)
  const [total, setTotal] = useState(totalPlayers)
  const [currentPage, setCurrentPage] = useState(1)
  const [showIdentityTransfer, setShowIdentityTransfer] = useState(false)
  const { toast } = useToast()

  // Referencia para mantener el foco en el input
  const searchInputRef = useRef<HTMLInputElement>(null)
  const latestSearchIdRef = useRef(0)
  const hasSearchEffectRunRef = useRef(false)

  // Debounce del searchTerm (300ms)
  const debouncedSearch = useDebounce(searchTerm, 300)

  // Búsqueda en el directorio completo del tenant.
  const performSearch = useCallback(async (
    search: string,
    category: string,
    page = 1,
  ) => {
    const searchId = ++latestSearchIdRef.current
    try {
      setIsSearching(true)

      const result = await searchPlayersOrganization({
        searchTerm: search,
        searchField,
        page,
        pageSize: PAGE_SIZE,
        categoryFilter: category,
        organizationId,
        listConfig: { ...config, category },
      })

      if (searchId !== latestSearchIdRef.current) return

      if (result.success) {
        setPlayers(result.players || [])
        setTotal(result.total || 0)
        setCurrentPage(result.currentPage || page)
      } else {
        toast({
          title: 'Error',
          description: result.error || 'No se pudieron cargar los jugadores',
          variant: 'destructive'
        })
      }
    } catch (error) {
      if (searchId !== latestSearchIdRef.current) return
      console.error('Error searching players:', error)
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los jugadores',
        variant: 'destructive'
      })
    } finally {
      if (searchId === latestSearchIdRef.current) setIsSearching(false)
    }
  }, [organizationId, searchField, config, toast])

  // Effect para búsqueda en tiempo real
  useEffect(() => {
    if (!hasSearchEffectRunRef.current) {
      hasSearchEffectRunRef.current = true
      return
    }

    performSearch(debouncedSearch, categoryFilter, 1)
  }, [debouncedSearch, categoryFilter, performSearch])

  const handlePageChange = (page: number) => {
    performSearch(debouncedSearch, categoryFilter, page)
  }

  const handlePlayerUpdate = (_updatedPlayer: PlayerData) => {
    void performSearch(debouncedSearch, categoryFilter, currentPage)
  }

  const handlePlayerAccountReset = (_playerId: string) => {
    void performSearch(debouncedSearch, categoryFilter, currentPage)
  }

  const hasUnsavedChanges = JSON.stringify(config) !== JSON.stringify(savedConfig)
  const handleSaveConfiguration = (): void => {
    const submittedConfig = config
    startSaveTransition(async () => {
      try {
        const result = await savePlayerListSettings(submittedConfig)
        if (!result.success) {
          toast({ title: 'No se pudo guardar', description: result.error, variant: 'destructive' })
          return
        }
        setSavedConfig(submittedConfig)
        toast({ title: 'Configuración guardada', description: 'El orden y los filtros se usarán al volver al panel.' })
      } catch {
        toast({ title: 'No se pudo guardar', description: 'Intentá nuevamente.', variant: 'destructive' })
      }
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <PlayerSortDialog rules={config.rules} onApply={rules => setConfig(previous => ({ ...previous, rules }))} />
        {settings?.canEdit && <Button variant="outline" disabled={isSaving || !settings.available || !hasUnsavedChanges} onClick={handleSaveConfiguration}>
          {isSaving ? 'Guardando…' : 'Guardar configuración'}
        </Button>}
        <Button variant="ghost" onClick={() => setConfig(DEFAULT_PLAYER_LIST_CONFIG)}>Restablecer vista</Button>
        <span className="text-xs text-muted-foreground" role="status">{savedConfig && !hasUnsavedChanges ? 'Configuración guardada' : 'Vista sin guardar'}</span>
      </div>
      <p className="text-xs text-muted-foreground">{config.rules.map(rule => `${PLAYER_SORT_FIELDS[rule.field]} ${rule.direction === 'asc' ? '↑' : '↓'}`).join(' · ')}. Guardar conserva el orden y los filtros para todos los organizadores; el texto de búsqueda es temporal.</p>
      {!settings?.available && <p role="status" className="text-sm text-muted-foreground">La configuración guardada todavía no está disponible. Podés ordenar y filtrar esta vista.</p>}
      {settings?.available && !settings.canEdit && <p className="text-xs text-muted-foreground">Solo los administradores pueden guardar la configuración compartida.</p>}
      {canResolvePlayerIdentity && (
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={() => setShowIdentityTransfer(true)}>
            <UserRoundCheck className="mr-2 h-4 w-4" />
            Resolver jugador duplicado
          </Button>
        </div>
      )}
      {/* Búsqueda y Filtros */}
      <div className="flex flex-col md:flex-row gap-4">
        <Select
          value={searchField}
          onValueChange={(value: keyof typeof SEARCH_INPUT_CONFIG) => setSearchField(value)}
        >
          <SelectTrigger className="w-full md:w-[230px]" aria-label="Buscar jugadores por">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="identity">Nombre, apellido o DNI</SelectItem>
            <SelectItem value="email">Correo electrónico</SelectItem>
            <SelectItem value="phone">Teléfono</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            placeholder={SEARCH_INPUT_CONFIG[searchField].placeholder}
            aria-label={SEARCH_INPUT_CONFIG[searchField].label}
            inputMode={SEARCH_INPUT_CONFIG[searchField].inputMode}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
          {isSearching && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        <Select
          value={categoryFilter}
          onValueChange={setCategoryFilter}
        >
          <SelectTrigger className="w-full md:w-[200px]" aria-label="Filtrar jugadores por categoría">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.name} value={cat.name}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Select value={config.gender} onValueChange={(gender: PlayerListConfig['gender']) => setConfig(previous => ({ ...previous, gender }))}>
          <SelectTrigger className="w-full sm:w-[200px]" aria-label="Filtrar jugadores por sexo"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los sexos</SelectItem>
            <SelectItem value="MALE">Masculino</SelectItem>
            <SelectItem value="FEMALE">Femenino</SelectItem>
          </SelectContent>
        </Select>
        <Select value={config.account} onValueChange={(account: PlayerListConfig['account']) => setConfig(previous => ({ ...previous, account }))}>
          <SelectTrigger className="w-full sm:w-[200px]" aria-label="Filtrar jugadores por cuenta"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Con y sin cuenta</SelectItem>
            <SelectItem value="linked">Con cuenta vinculada</SelectItem>
            <SelectItem value="unlinked">Sin cuenta vinculada</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabla con loading overlay */}
      <div className="relative">
        {isSearching && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-surface">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        <PlayersTableWithActions
          players={players}
          offset={(currentPage - 1) * PAGE_SIZE}
          categories={categories}
          onPlayerUpdate={handlePlayerUpdate}
          onPlayerDelete={() => {}}
          onPlayerAccountReset={handlePlayerAccountReset}
        />
      </div>
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {total === 0
            ? 'No se encontraron jugadores'
            : `Mostrando ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, total)} de ${total} jugadores`}
        </p>
        <PaginationControl
          total={total}
          pageSize={PAGE_SIZE}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          disabled={isSearching}
        />
      </div>
      {canResolvePlayerIdentity && (
        <PlayerIdentityTransferDialog
          open={showIdentityTransfer}
          onOpenChange={setShowIdentityTransfer}
          onTransferred={() => performSearch(debouncedSearch, categoryFilter, currentPage)}
        />
      )}
    </div>
  )
}
