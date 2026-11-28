"use client"

import { useState } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { History, MoreVertical, Pencil, Trash2, UserX } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PlayerRankingBeforeResetCard } from '@/components/players/player-ranking-before-reset'
import EditPlayerDialog from '@/components/players/edit-player-dialog'
import DeleteConfirmationDialog from '@/components/players/delete-confirmation-dialog'
import PlayerAccountResetDialog from '@/components/players/player-account-reset-dialog'
import type { PlayerData } from '@/lib/services/players/players.service'

interface Category {
  name: string
  level: number | null
  initial_score: number
}

interface PlayerRowActionsProps {
  player: PlayerData
  categories: Category[]
  onPlayerUpdate: (player: PlayerData) => void
  onPlayerDelete: (playerId: string) => void
  onPlayerAccountReset: (playerId: string) => void
}

export default function PlayerRowActions({
  player,
  categories,
  onPlayerUpdate,
  onPlayerDelete,
  onPlayerAccountReset
}: PlayerRowActionsProps) {
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showAccountResetDialog, setShowAccountResetDialog] = useState(false)
  const [showPreviousRanking, setShowPreviousRanking] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreVertical className="h-4 w-4" />
            <span className="sr-only">Abrir menú</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setShowPreviousRanking(true)}>
            <History className="mr-2 h-4 w-4" />
            Ver puntaje anterior
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </DropdownMenuItem>
          {player.user_id && (
            <DropdownMenuItem
              onClick={() => setShowAccountResetDialog(true)}
              className="text-amber-700 focus:text-amber-700"
            >
              <UserX className="mr-2 h-4 w-4" />
              Blanquear cuenta
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => setShowDeleteDialog(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showPreviousRanking} onOpenChange={setShowPreviousRanking}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Puntaje anterior de {player.first_name} {player.last_name}</DialogTitle>
            <DialogDescription>Consultá el puntaje que tenía al comenzar el ranking actual.</DialogDescription>
          </DialogHeader>
          {showPreviousRanking && <PlayerRankingBeforeResetCard playerId={player.id} />}
        </DialogContent>
      </Dialog>

      <EditPlayerDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        player={player}
        categories={categories}
        onPlayerUpdate={onPlayerUpdate}
      />

      <DeleteConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        player={player}
        onPlayerDelete={onPlayerDelete}
      />

      <PlayerAccountResetDialog
        open={showAccountResetDialog}
        onOpenChange={setShowAccountResetDialog}
        player={player}
        onPlayerAccountReset={onPlayerAccountReset}
      />
    </>
  )
}
