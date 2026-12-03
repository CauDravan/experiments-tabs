import Papa from 'papaparse'

export type ParsedMatch = {
  unit_a_id: number
  unit_b_id: number
  win_a: number
  draw: number
  win_b: number
  quantity_a: number | null
  quantity_b: number | null
  winner_unit_id: number | null
  status: 'normal' | 'adjudicated'
  source_row: number
  raw_data: Record<string, string>
}

export type ParsedRound = { round_number: number; matches: ParsedMatch[] }
export type CsvPreview = { rounds: ParsedRound[]; errors: string[]; warnings: string[]; units: number; totalMatches: number }

const fields = ['IDA', 'UnitA', 'IDB', 'UnitB', 'WinA', 'Draw', 'WinB', 'QuantityA', 'QuantityB', 'Winner', 'Status']

function cell(row: string[], index: number) { return (row[index] ?? '').trim() }
function integer(value: string, label: string, rowNumber: number, errors: string[], optional = false): number | null {
  if (!value && optional) return null
  if (!/^\d+$/.test(value)) { errors.push(`Dòng ${rowNumber}: ${label} phải là số nguyên không âm.`); return null }
  return Number(value)
}

export function parseTournamentCsv(csvText: string, knownUnits: Map<number, string>): CsvPreview {
  const parsed = Papa.parse<string[]>(csvText, { skipEmptyLines: false })
  const errors: string[] = []
  const warnings: string[] = []
  if (parsed.errors.length) errors.push(...parsed.errors.map((e) => `CSV parser: ${e.message}`))
  const rows = parsed.data
  if (rows.length < 3) return { rounds: [], errors: ['CSV không có dữ liệu Match.'], warnings, units: 0, totalMatches: 0 }

  const rounds: ParsedRound[] = []
  const allUnits = new Set<number>()
  for (let roundIndex = 0; roundIndex < 4; roundIndex++) {
    const offset = roundIndex * 11
    const header = rows[1] ?? []
    const actualHeader = fields.map((_, i) => cell(header, offset + i))
    if (actualHeader.some((value, i) => value.toLowerCase() !== fields[i].toLowerCase())) {
      errors.push(`Round ${roundIndex + 1}: tiêu đề cột không đúng định dạng TABS.`)
      continue
    }
    const matches: ParsedMatch[] = []
    for (let rowIndex = 2; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex] ?? []
      const values = fields.map((_, i) => cell(row, offset + i))
      if (values.every((v) => !v)) continue
      const sourceRow = rowIndex + 1
      const a = integer(values[0], 'IDA', sourceRow, errors)
      const b = integer(values[2], 'IDB', sourceRow, errors)
      const winA = integer(values[4], 'WinA', sourceRow, errors)
      const draw = integer(values[5], 'Draw', sourceRow, errors)
      const winB = integer(values[6], 'WinB', sourceRow, errors)
      const quantityA = integer(values[7], 'QuantityA', sourceRow, errors, true)
      const quantityB = integer(values[8], 'QuantityB', sourceRow, errors, true)
      const winner = integer(values[9], 'Winner', sourceRow, errors, true)
      const status = values[10].toLowerCase()
      if (a === null || b === null || winA === null || draw === null || winB === null) continue
      if (a === b) errors.push(`Dòng ${sourceRow}: Unit A và Unit B trùng ID.`)
      if (!knownUnits.has(a)) errors.push(`Dòng ${sourceRow}: không tìm thấy Unit ID ${a}.`)
      if (!knownUnits.has(b)) errors.push(`Dòng ${sourceRow}: không tìm thấy Unit ID ${b}.`)
      if (knownUnits.has(a) && knownUnits.get(a) !== values[1]) errors.push(`Dòng ${sourceRow}: tên Unit A không khớp ID ${a} (${values[1]}).`)
      if (knownUnits.has(b) && knownUnits.get(b) !== values[3]) errors.push(`Dòng ${sourceRow}: tên Unit B không khớp ID ${b} (${values[3]}).`)
      if (winner !== null && winner !== a && winner !== b) errors.push(`Dòng ${sourceRow}: Winner phải là ID Unit A hoặc Unit B.`)
      if (!['normal', 'adjudicated'].includes(status)) errors.push(`Dòng ${sourceRow}: Status phải là normal hoặc adjudicated.`)
      if (winA + draw + winB > 5) errors.push(`Round ${roundIndex + 1}, dòng ${sourceRow}: BO5 không thể có quá 5 Battles (đang là ${winA + draw + winB}).`)
      allUnits.add(a); allUnits.add(b)
      matches.push({
        unit_a_id: a, unit_b_id: b, win_a: winA, draw, win_b: winB,
        quantity_a: quantityA, quantity_b: quantityB, winner_unit_id: winner,
        status: status as 'normal' | 'adjudicated', source_row: sourceRow,
        raw_data: Object.fromEntries(fields.map((field, i) => [field, values[i]])),
      })
    }
    if (!matches.length) errors.push(`Round ${roundIndex + 1}: không có Match nào.`)
    rounds.push({ round_number: roundIndex + 1, matches })
  }

  const finalRound = rounds.find((round) => round.round_number === 4)
  if (finalRound) {
    const pairKeys = finalRound.matches.map((m) => [m.unit_a_id, m.unit_b_id].sort((a, b) => a - b).join(':'))
    const duplicates = pairKeys.filter((key, index) => pairKeys.indexOf(key) !== index)
    if (duplicates.length) errors.push('Round 4: có cặp Unit bị lặp Match.')
    const roundUnits = new Set(finalRound.matches.flatMap((m) => [m.unit_a_id, m.unit_b_id]))
    const expected = roundUnits.size * (roundUnits.size - 1) / 2
    if (finalRound.matches.length !== expected) errors.push(`Round 4: có ${finalRound.matches.length} Match, nhưng ${roundUnits.size} Unit cần ${expected} cặp ở Full Round Robin.`)
  }

  return { rounds, errors, warnings, units: allUnits.size, totalMatches: rounds.reduce((sum, round) => sum + round.matches.length, 0) }
}
