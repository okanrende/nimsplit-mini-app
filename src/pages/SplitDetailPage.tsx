import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Copy,
  Plus,
  Repeat2,
  Share2,
  Sparkles,
  WalletCards,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useSplits } from '@/contexts/SplitsContext'
import {
  calculateNetBalances,
  findParticipant,
  getExpenseShares,
  groupTotal,
  nextParticipantColor,
  shareUrl,
} from '@/lib/splits'
import { copyToClipboard, formatAmount, shortAddress } from '@/lib/utils'

export function SplitDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getSplit, addExpense, addParticipant, updateSplit } = useSplits()
  const split = id ? getSplit(id) : undefined

  const [showAddExpense, setShowAddExpense] = useState(false)
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [paidById, setPaidById] = useState('')
  const [newName, setNewName] = useState('')
  const [newAddress, setNewAddress] = useState('')

  const nets = useMemo(() => (split ? calculateNetBalances(split) : {}), [split])
  const total = split ? groupTotal(split) : 0
  const pending = split?.settlements.filter((s) => s.status === 'pending') ?? []

  if (!split) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-xl font-semibold">Split not found</p>
        <Button asChild className="mt-4">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    )
  }

  const handleShare = async () => {
    const url = shareUrl(split.id)
    await copyToClipboard(url)
    toast.success('Share link copied')
  }

  const handleAddExpense = () => {
    const value = Number(amount)
    if (!desc.trim() || !Number.isFinite(value) || value <= 0) {
      toast.error('Enter a valid expense')
      return
    }
    addExpense(split.id, {
      description: desc.trim(),
      amount: value,
      currency: split.currency,
      paidById: paidById || split.participants[0]!.id,
      splitMode: 'equal',
    })
    setDesc('')
    setAmount('')
    setShowAddExpense(false)
    toast.success('Expense added')
  }

  const handleAddPerson = () => {
    if (!newName.trim() || !newAddress.trim()) {
      toast.error('Name and address required')
      return
    }
    addParticipant(split.id, {
      name: newName.trim(),
      address: newAddress.trim(),
      addressType: newAddress.trim().startsWith('0x') ? 'evm' : 'nimiq',
      color: nextParticipantColor(split.participants.length),
    })
    setNewName('')
    setNewAddress('')
    toast.success('Participant added')
  }

  return (
    <div className="space-y-5">
      <div className="animate-fade-up flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" size="icon" onClick={() => void handleShare()} aria-label="Share">
            <Share2 className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="icon" onClick={() => void handleShare()} aria-label="Copy link">
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <header className="animate-fade-up text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/30 to-accent/20 text-4xl">
          {split.emoji}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight">{split.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatAmount(total, split.currency)} · {split.participants.length} people
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {split.recurring && (
            <Badge variant="accent" className="gap-1">
              <Repeat2 className="h-3 w-3" />
              {split.recurringLabel ?? 'Recurring'}
            </Badge>
          )}
          <Badge variant={split.status === 'settled' ? 'success' : 'default'}>{split.status}</Badge>
          {pending.length > 0 && (
            <Badge variant="secondary" className="gap-1">
              <Bell className="h-3 w-3" />
              {pending.length} open
            </Badge>
          )}
        </div>
      </header>

      {split.recurring && (
        <Card className="animate-fade-up border-accent/30 bg-accent/5">
          <CardContent className="flex items-start gap-3 p-4">
            <Bell className="mt-0.5 h-5 w-5 text-accent" />
            <div>
              <p className="text-sm font-semibold">Reminder scheduled</p>
              <p className="text-xs text-muted-foreground">
                {split.recurringLabel ?? 'Recurring'} — push reminders are UI-only in this demo.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="animate-fade-up">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Who owes whom</CardTitle>
          <Button asChild size="sm" className="gap-1">
            <Link to={`/split/${split.id}/settle`}>
              <WalletCards className="h-4 w-4" />
              Settle
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {pending.length === 0 ? (
            <div className="rounded-xl bg-success/10 px-4 py-6 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-success" />
              <p className="font-semibold text-success">All settled up</p>
            </div>
          ) : (
            pending.map((s) => {
              const from = findParticipant(split, s.fromId)
              const to = findParticipant(split, s.toId)
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {from?.name} → {to?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {shortAddress(to?.address ?? '', 4)}
                    </p>
                  </div>
                  <p className="font-display font-bold">{formatAmount(s.amount, s.currency)}</p>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle>Balances</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {split.participants.map((p) => {
            const net = Math.round((nets[p.id] ?? 0) * 100) / 100
            return (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.name.slice(0, 1)}
                  </span>
                  <span>{p.name}</span>
                </div>
                <span
                  className={
                    net > 0.009
                      ? 'font-semibold text-success'
                      : net < -0.009
                        ? 'font-semibold text-destructive'
                        : 'text-muted-foreground'
                  }
                >
                  {net > 0 ? '+' : ''}
                  {formatAmount(net, split.currency)}
                </span>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Card className="animate-fade-up">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Expenses</CardTitle>
          <Button size="sm" variant="secondary" onClick={() => setShowAddExpense((v) => !v)}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {showAddExpense && (
            <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
              <Input placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  placeholder="Amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <select
                  className="h-11 rounded-xl border border-border bg-input/60 px-3 text-sm"
                  value={paidById || split.participants[0]?.id}
                  onChange={(e) => setPaidById(e.target.value)}
                >
                  {split.participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button className="w-full" onClick={handleAddExpense}>
                Save expense
              </Button>
            </div>
          )}

          {split.expenses.map((expense) => {
            const payer = findParticipant(split, expense.paidById)
            const shares = getExpenseShares(
              expense,
              split.participants.map((p) => p.id),
            )
            return (
              <div key={expense.id} className="rounded-xl border border-border bg-muted/20 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{expense.description}</p>
                    <p className="text-xs text-muted-foreground">
                      Paid by {payer?.name} · {expense.splitMode}
                    </p>
                  </div>
                  <p className="font-display font-bold">
                    {formatAmount(expense.amount, expense.currency)}
                  </p>
                </div>
                {expense.aiDescription && (
                  <p className="mt-2 text-xs text-primary/90">{expense.aiDescription}</p>
                )}
                {expense.receiptDataUrl && (
                  <img
                    src={expense.receiptDataUrl}
                    alt=""
                    className="mt-2 h-24 w-full rounded-lg object-cover"
                  />
                )}
                <Separator className="my-2" />
                <div className="flex flex-wrap gap-2">
                  {Object.entries(shares).map(([pid, share]) => (
                    <Badge key={pid} variant="outline">
                      {findParticipant(split, pid)?.name}: {formatAmount(share, expense.currency)}
                    </Badge>
                  ))}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle>Add participant</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="space-y-1">
            <Label>Name</Label>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Alex" />
          </div>
          <div className="space-y-1">
            <Label>Address</Label>
            <Input
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder="NQ… or 0x…"
            />
          </div>
          <Button variant="secondary" className="w-full" onClick={handleAddPerson}>
            Add person
          </Button>
        </CardContent>
      </Card>

      {split.status === 'active' && pending.length === 0 && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            updateSplit(split.id, { status: 'archived' })
            toast.message('Moved to history')
            navigate('/history')
          }}
        >
          Archive split
        </Button>
      )}

      <Button asChild size="lg" className="w-full">
        <Link to={`/split/${split.id}/settle`}>Pay your share</Link>
      </Button>
    </div>
  )
}
