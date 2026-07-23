import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Camera,
  Check,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { useNimiq } from '@/contexts/NimiqContext'
import { useSplits } from '@/contexts/SplitsContext'
import { nextParticipantColor } from '@/lib/splits'
import { createId, isEvmAddress, isNimiqAddress } from '@/lib/utils'
import type { Currency, Expense, Participant, SplitMode } from '@/types'

interface DraftExpense {
  key: string
  description: string
  amount: string
  paidByKey: string
  splitMode: SplitMode
  receiptDataUrl?: string
  aiDescription?: string
  aiLoading?: boolean
}

interface DraftParticipant {
  key: string
  name: string
  address: string
}

const EMOJIS = ['✈️', '🍕', '🏠', '🎉', '🛒', '🚗', '🎿', '☕']

export function NewSplitPage() {
  const navigate = useNavigate()
  const { primaryAccount } = useNimiq()
  const { createSplit } = useSplits()

  const [title, setTitle] = useState('')
  const [emoji, setEmoji] = useState('🍕')
  const [currency, setCurrency] = useState<Currency>('NIM')
  const [recurring, setRecurring] = useState(false)
  const [recurringLabel, setRecurringLabel] = useState('Monthly · 1st')
  const [participants, setParticipants] = useState<DraftParticipant[]>([
    {
      key: 'you',
      name: 'You',
      address: primaryAccount ?? '',
    },
    { key: createId('draft'), name: '', address: '' },
  ])
  const [expenses, setExpenses] = useState<DraftExpense[]>([
    {
      key: createId('draft'),
      description: '',
      amount: '',
      paidByKey: 'you',
      splitMode: 'equal',
    },
  ])

  // Keep "You" address in sync when wallet connects
  useEffect(() => {
    if (!primaryAccount) return
    setParticipants((prev) =>
      prev.map((p) => (p.key === 'you' && !p.address ? { ...p, address: primaryAccount } : p)),
    )
  }, [primaryAccount])

  const addParticipant = () => {
    setParticipants((prev) => [...prev, { key: createId('draft'), name: '', address: '' }])
  }

  const removeParticipant = (key: string) => {
    if (key === 'you') return
    setParticipants((prev) => prev.filter((p) => p.key !== key))
    setExpenses((prev) =>
      prev.map((e) => (e.paidByKey === key ? { ...e, paidByKey: 'you' } : e)),
    )
  }

  const addExpense = () => {
    setExpenses((prev) => [
      ...prev,
      {
        key: createId('draft'),
        description: '',
        amount: '',
        paidByKey: participants[0]?.key ?? 'you',
        splitMode: 'equal',
      },
    ])
  }

  const handleReceipt = (key: string, file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result)
      setExpenses((prev) =>
        prev.map((e) =>
          e.key === key ? { ...e, receiptDataUrl: dataUrl, aiLoading: true, aiDescription: undefined } : e,
        ),
      )
      // Placeholder AI description
      window.setTimeout(() => {
        const amountGuess = (12 + Math.random() * 80).toFixed(2)
        setExpenses((prev) =>
          prev.map((e) =>
            e.key === key
              ? {
                  ...e,
                  aiLoading: false,
                  aiDescription: `AI draft: receipt looks like a cafe/restaurant tab (~${amountGuess} ${currency}).`,
                  description: e.description || 'Receipt upload',
                  amount: e.amount || amountGuess,
                }
              : e,
          ),
        )
        toast.success('AI description ready (placeholder)')
      }, 1100)
    }
    reader.readAsDataURL(file)
  }

  const handleCreate = () => {
    if (!title.trim()) {
      toast.error('Give this split a title')
      return
    }

    const cleanedParticipants = participants
      .map((p) => ({ ...p, name: p.name.trim(), address: p.address.trim() }))
      .filter((p) => p.name && p.address)

    if (cleanedParticipants.length < 2) {
      toast.error('Add at least two participants with addresses')
      return
    }

    for (const p of cleanedParticipants) {
      if (!isNimiqAddress(p.address) && !isEvmAddress(p.address)) {
        toast.error(`Invalid address for ${p.name}`)
        return
      }
    }

    const keyToId = new Map<string, string>()
    const finalParticipants: Participant[] = cleanedParticipants.map((p, index) => {
      const id = createId('p')
      keyToId.set(p.key, id)
      return {
        id,
        name: p.name,
        address: p.address,
        addressType: isEvmAddress(p.address) ? 'evm' : 'nimiq',
        color: nextParticipantColor(index),
      }
    })

    const finalExpenses: Expense[] = []
    for (const e of expenses) {
      const amount = Number(e.amount)
      const description = e.description.trim()
      if (!description || !Number.isFinite(amount) || amount <= 0) continue
      const paidById = keyToId.get(e.paidByKey)
      if (!paidById) continue
      finalExpenses.push({
        id: createId('exp'),
        description,
        amount,
        currency,
        paidById,
        splitMode: e.splitMode,
        receiptDataUrl: e.receiptDataUrl,
        aiDescription: e.aiDescription,
        createdAt: new Date().toISOString(),
      })
    }

    if (finalExpenses.length === 0) {
      toast.error('Add at least one expense')
      return
    }

    const group = createSplit({
      title: title.trim(),
      emoji,
      currency,
      participants: finalParticipants,
      expenses: finalExpenses,
      recurring,
      recurringLabel: recurring ? recurringLabel : undefined,
    })

    toast.success('Split created')
    navigate(`/split/${group.id}`)
  }

  return (
    <div className="space-y-5 pb-4">
      <header className="animate-fade-up">
        <h1 className="font-display text-3xl font-bold tracking-tight">New Split</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add people, expenses, and settle in one tap.
        </p>
      </header>

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle>Basics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Team dinner, ski trip…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Emoji</Label>
            <div className="flex flex-wrap gap-2">
              {EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition ${
                    emoji === item ? 'bg-primary/20 ring-2 ring-primary' : 'bg-muted'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Currency</Label>
            <div className="grid grid-cols-2 gap-2">
              {(['NIM', 'USDC'] as Currency[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                    currency === c
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-muted/40 text-muted-foreground'
                  }`}
                >
                  {c}
                  <span className="mt-0.5 block text-[11px] font-normal opacity-80">
                    {c === 'NIM' ? 'Fast Nimiq payment' : 'Bridged USDC'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-3">
            <div>
              <p className="text-sm font-semibold">Recurring mode</p>
              <p className="text-xs text-muted-foreground">Rent, groceries — UI reminders only</p>
            </div>
            <Switch checked={recurring} onCheckedChange={setRecurring} />
          </div>

          {recurring && (
            <div className="space-y-2">
              <Label htmlFor="recurring">Reminder label</Label>
              <Input
                id="recurring"
                value={recurringLabel}
                onChange={(e) => setRecurringLabel(e.target.value)}
                placeholder="Monthly · 1st"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="animate-fade-up" style={{ animationDelay: '60ms' }}>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Participants
          </CardTitle>
          <Button type="button" size="sm" variant="secondary" onClick={addParticipant}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {participants.map((p) => (
            <div key={p.key} className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Input
                  placeholder="Name"
                  value={p.name}
                  onChange={(e) =>
                    setParticipants((prev) =>
                      prev.map((x) => (x.key === p.key ? { ...x, name: e.target.value } : x)),
                    )
                  }
                />
                {p.key !== 'you' && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => removeParticipant(p.key)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
              <Input
                placeholder="NQ… or 0x… address"
                value={p.address}
                onChange={(e) =>
                  setParticipants((prev) =>
                    prev.map((x) => (x.key === p.key ? { ...x, address: e.target.value } : x)),
                  )
                }
              />
              {p.key === 'you' && primaryAccount && (
                <button
                  type="button"
                  className="text-xs font-medium text-primary"
                  onClick={() =>
                    setParticipants((prev) =>
                      prev.map((x) => (x.key === 'you' ? { ...x, address: primaryAccount } : x)),
                    )
                  }
                >
                  Use connected wallet
                </button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="animate-fade-up" style={{ animationDelay: '120ms' }}>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Expenses</CardTitle>
          <Button type="button" size="sm" variant="secondary" onClick={addExpense}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {expenses.map((expense) => (
            <div key={expense.key} className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
              <Input
                placeholder="Description"
                value={expense.description}
                onChange={(e) =>
                  setExpenses((prev) =>
                    prev.map((x) =>
                      x.key === expense.key ? { ...x, description: e.target.value } : x,
                    ),
                  )
                }
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={`Amount (${currency})`}
                  value={expense.amount}
                  onChange={(e) =>
                    setExpenses((prev) =>
                      prev.map((x) =>
                        x.key === expense.key ? { ...x, amount: e.target.value } : x,
                      ),
                    )
                  }
                />
                <select
                  className="h-11 rounded-xl border border-border bg-input/60 px-3 text-sm"
                  value={expense.paidByKey}
                  onChange={(e) =>
                    setExpenses((prev) =>
                      prev.map((x) =>
                        x.key === expense.key ? { ...x, paidByKey: e.target.value } : x,
                      ),
                    )
                  }
                >
                  {participants.map((p) => (
                    <option key={p.key} value={p.key}>
                      Paid by {p.name || '…'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={expense.splitMode === 'equal' ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() =>
                    setExpenses((prev) =>
                      prev.map((x) =>
                        x.key === expense.key ? { ...x, splitMode: 'equal' } : x,
                      ),
                    )
                  }
                >
                  Equal split
                </Badge>
                <Badge
                  variant={expense.splitMode === 'custom' ? 'accent' : 'outline'}
                  className="cursor-pointer"
                  onClick={() =>
                    setExpenses((prev) =>
                      prev.map((x) =>
                        x.key === expense.key ? { ...x, splitMode: 'custom' } : x,
                      ),
                    )
                  }
                >
                  Custom (edit later)
                </Badge>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground transition hover:border-primary/50 hover:text-foreground">
                <Camera className="h-4 w-4" />
                Upload receipt (optional)
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleReceipt(expense.key, e.target.files?.[0] ?? null)}
                />
              </label>

              {expense.receiptDataUrl && (
                <img
                  src={expense.receiptDataUrl}
                  alt="Receipt preview"
                  className="h-28 w-full rounded-xl object-cover"
                />
              )}

              {expense.aiLoading && (
                <p className="flex items-center gap-2 text-xs text-primary">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  AI is reading the receipt…
                </p>
              )}
              {expense.aiDescription && (
                <Textarea value={expense.aiDescription} readOnly className="text-xs" />
              )}

              {expenses.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => setExpenses((prev) => prev.filter((x) => x.key !== expense.key))}
                >
                  <Trash2 className="h-4 w-4" />
                  Remove expense
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Button size="lg" className="w-full gap-2" onClick={handleCreate}>
        <Check className="h-5 w-5" />
        Create split
      </Button>
    </div>
  )
}
