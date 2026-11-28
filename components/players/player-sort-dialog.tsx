'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DEFAULT_PLAYER_LIST_CONFIG, PLAYER_SORT_FIELDS, type PlayerSortField, type PlayerSortRule } from '@/lib/players/player-list-settings'

interface PlayerSortDialogProps { rules: PlayerSortRule[]; onApply: (rules: PlayerSortRule[]) => void }

const PlayerSortDialog = ({ rules, onApply }: PlayerSortDialogProps) => {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(rules)
  const handleMove = (index: number, offset: number): void => {
    setDraft(previous => {
      const next = [...previous]
      const target = index + offset
      if (target < 0 || target >= next.length) return previous
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }
  const available = (Object.keys(PLAYER_SORT_FIELDS) as PlayerSortField[]).filter(field => !draft.some(rule => rule.field === field))
  return <Dialog open={open} onOpenChange={value => { if (value) setDraft(rules); setOpen(value) }}>
    <DialogTrigger asChild><Button variant="outline"><SlidersHorizontal className="mr-2 h-4 w-4" aria-hidden="true" />Ordenar jugadores</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Orden de jugadores</DialogTitle>
        <DialogDescription>El primer criterio tiene prioridad. Los siguientes resuelven los empates. Movelos con las flechas.</DialogDescription>
      </DialogHeader>
      <ol className="space-y-3" aria-label="Criterios de jugadores por prioridad">
        {draft.map((rule, index) => {
          const label = PLAYER_SORT_FIELDS[rule.field]
          return <li key={rule.field} className="flex items-center gap-2 rounded-surface border p-3">
            <span className="text-sm text-muted-foreground">{index + 1}.</span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm font-medium">{label}</p>
              <Select value={rule.direction} onValueChange={(direction: 'asc' | 'desc') => setDraft(previous => previous.map(item => item.field === rule.field ? { ...item, direction } : item))}>
                <SelectTrigger aria-label={`Orden de ${label}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">{rule.field === 'ranking' ? 'Menor puntaje primero' : rule.field === 'account' ? 'Sin cuenta primero' : rule.field === 'category' ? '1ra a 9na' : 'A a Z'}</SelectItem>
                  <SelectItem value="desc">{rule.field === 'ranking' ? 'Mayor puntaje primero' : rule.field === 'account' ? 'Con cuenta primero' : rule.field === 'category' ? '9na a 1ra' : 'Z a A'}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col">
              <Button variant="ghost" size="icon" aria-label={`Subir ${label}`} disabled={index === 0} onClick={() => handleMove(index, -1)}><ArrowUp className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Bajar ${label}`} disabled={index === draft.length - 1} onClick={() => handleMove(index, 1)}><ArrowDown className="h-4 w-4" /></Button>
            </div>
            <Button variant="ghost" size="icon" aria-label={`Quitar ${label}`} disabled={draft.length === 1} onClick={() => setDraft(previous => previous.filter(item => item.field !== rule.field))}><X className="h-4 w-4" /></Button>
          </li>
        })}
      </ol>
      {available.length > 0 && <div className="flex flex-wrap gap-2">{available.map(field => <Button key={field} variant="outline" size="sm" onClick={() => setDraft(previous => [...previous, { field, direction: field === 'ranking' || field === 'account' ? 'desc' : 'asc' }])}><Plus className="mr-1 h-4 w-4" />{PLAYER_SORT_FIELDS[field]}</Button>)}</div>}
      <p className="text-xs text-muted-foreground">Las coincidencias más precisas de la búsqueda aparecen primero. Los datos vacíos quedan al final.</p>
      <DialogFooter className="gap-2">
        <Button variant="ghost" onClick={() => setDraft(DEFAULT_PLAYER_LIST_CONFIG.rules)}>Restablecer orden</Button>
        <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
        <Button onClick={() => { onApply(draft); setOpen(false) }}>Aplicar orden</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
}

export default PlayerSortDialog
