import Papa from 'papaparse'

export type MatchStatus = 'normal' | 'continue' | 'adjudicated' | 'void'

export type ParsedMatch = {
  unit_a_id: number
  unit_b_id: number
  win_a: number
  draw: number
  win_b: number
  quantity_a: number | null
  quantity_b: number | null
  result: 0 | 1 | 2
  pass_id: number | null
  // Kept during the SS1 compatibility window; mirrors pass_id for old RPC consumers.
  winner_unit_id: number | null
  status: MatchStatus
  source_row: number
  raw_data: Record<string, string>
}

export type ParsedUnresolvedRecord = {
  round_number: number
  source_row: number
  reason: string
  raw_data: Record<string, string>
}

export type ParsedRound = { round_number: number; matches: ParsedMatch[] }
export type CsvPreview = {
  rounds: ParsedRound[]
  unresolvedRecords: ParsedUnresolvedRecord[]
  errors: string[]
  warnings: string[]
  units: number
  totalMatches: number
}

const legacyFields = ['IDA', 'UnitA', 'IDB', 'UnitB', 'WinA', 'Draw', 'WinB', 'QuantityA', 'QuantityB', 'Winner', 'Status']
const currentFields = ['IDA', 'UnitA', 'IDB', 'UnitB', 'WinA', 'Draw', 'WinB', 'QuantityA', 'QuantityB', 'Result', 'PassID', 'Status']
const allowedStatuses: MatchStatus[] = ['normal', 'continue', 'adjudicated', 'void']

function cell(row: string[], index: number) { return (row[index] ?? '').trim() }

function integer(value: string, label: string, rowNumber: number, errors: string[], optional = false): number | null {
  if (!value && optional) return null
  if (!/^\d+$/.test(value)) {
    errors.push(`Dòng ${rowNumber}: ${label} phải là số nguyên không âm.`)
    return null
  }
  return Number(value)
}

function rawRow(fields: string[], values: string[]) {
  return Object.fromEntries(fields.map((field, index) => [field, values[index] ?? '']))
}

export function parseTournamentCsv(csvText: string, knownUnits: Map<number, string>): CsvPreview {
  const parsed = Papa.parse<string[]>(csvText, { skipEmptyLines: false })
  const errors: string[] = []
  const warnings: string[] = []
  const unresolvedRecords: ParsedUnresolvedRecord[] = []
  if (parsed.errors.length) errors.push(...parsed.errors.map((error) => `CSV parser: ${error.message}`))
  const rows = parsed.data
  if (rows.length < 3) {
    return { rounds: [], unresolvedRecords, errors: ['CSV không có dữ liệu Match.'], warnings, units: 0, totalMatches: 0 }
  }

  const header = rows[1] ?? []
  const isCurrentFormat = cell(header, 9).toLowerCase() === 'result'
  const fields = isCurrentFormat ? currentFields : legacyFields
  const blockSize = fields.length
  const rounds: ParsedRound[] = []
  const allUnits = new Set<number>()

  for (let roundIndex = 0; roundIndex < 4; roundIndex++) {
    const offset = roundIndex * blockSize
    const actualHeader = fields.map((_, index) => cell(header, offset + index))
    if (actualHeader.some((value, index) => value.toLowerCase() !== fields[index].toLowerCase())) {
      errors.push(`Round ${roundIndex + 1}: tiêu đề cột không đúng định dạng TABS.`)
      continue
    }

    const matches: ParsedMatch[] = []
    for (let rowIndex = 2; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex] ?? []
      const values = fields.map((_, index) => cell(row, offset + index))
      if (values.every((value) => !value)) continue

      const sourceRow = rowIndex + 1
      const raw = rawRow(fields, values)
      const aRaw = values[0]
      const bRaw = values[2]
      const a = /^\d+$/.test(aRaw) ? Number(aRaw) : null
      const b = /^\d+$/.test(bRaw) ? Number(bRaw) : null

      // Rows without two resolvable Unit IDs are retained separately, never coerced into Match rows.
      if (a === null || b === null) {
        const missing = [a === null ? 'IDA' : null, b === null ? 'IDB' : null].filter(Boolean).join('_and_')
        unresolvedRecords.push({
          round_number: roundIndex + 1,
          source_row: sourceRow,
          reason: missing ? `missing_or_invalid_${missing.toLowerCase()}` : 'unresolved_unit_id',
          raw_data: raw,
        })
        const status = values[fields.length - 1].toLowerCase()
        if (status && !allowedStatuses.includes(status as MatchStatus)) {
          errors.push(`Dòng ${sourceRow}: Status không hợp lệ (${status}).`)
        }
        continue
      }

      const winA = integer(values[4], 'WinA', sourceRow, errors)
      const draw = integer(values[5], 'Draw', sourceRow, errors)
      const winB = integer(values[6], 'WinB', sourceRow, errors)
      const quantityA = integer(values[7], 'QuantityA', sourceRow, errors, true)
      const quantityB = integer(values[8], 'QuantityB', sourceRow, errors, true)
      const resultValue = isCurrentFormat
        ? integer(values[9], 'Result', sourceRow, errors)
        : null
      const passId = isCurrentFormat
        ? integer(values[10], 'PassID', sourceRow, errors, true)
        : values[9].toLowerCase() === 'draw'
          ? null
          : integer(values[9], 'Winner', sourceRow, errors, true)
      const status = values[fields.length - 1].toLowerCase()

      if (winA === null || draw === null || winB === null) continue
      if (a === b) errors.push(`Dòng ${sourceRow}: Unit A và Unit B trùng ID.`)
      if (!knownUnits.has(a)) errors.push(`Dòng ${sourceRow}: không tìm thấy Unit ID ${a}.`)
      if (!knownUnits.has(b)) errors.push(`Dòng ${sourceRow}: không tìm thấy Unit ID ${b}.`)
      if (knownUnits.has(a) && knownUnits.get(a) !== values[1]) errors.push(`Dòng ${sourceRow}: tên Unit A không khớp ID ${a} (${values[1]}).`)
      if (knownUnits.has(b) && knownUnits.get(b) !== values[3]) errors.push(`Dòng ${sourceRow}: tên Unit B không khớp ID ${b} (${values[3]}).`)
      if (passId !== null && passId !== a && passId !== b) {
        errors.push(`Dòng ${sourceRow}: PassID phải là ID Unit A hoặc Unit B.`)
      }
      if (!allowedStatuses.includes(status as MatchStatus)) {
        errors.push(`Dòng ${sourceRow}: Status phải là normal, continue, adjudicated hoặc void.`)
      }
      if (winA + draw + winB > 5) {
        errors.push(`Round ${roundIndex + 1}, dòng ${sourceRow}: BO5 không thể có quá 5 Battles (đang là ${winA + draw + winB}).`)
      }

      const derivedResult = winA > winB ? 0 : winA < winB ? 2 : 1
      const result = isCurrentFormat ? resultValue : derivedResult
      if (result !== 0 && result !== 1 && result !== 2) {
        errors.push(`Dòng ${sourceRow}: Result phải là 0, 1 hoặc 2.`)
        continue
      }
      if (result !== derivedResult) {
        errors.push(`Dòng ${sourceRow}: Result không khớp với WinA/WinB.`)
      }

      allUnits.add(a)
      allUnits.add(b)
      matches.push({
        unit_a_id: a,
        unit_b_id: b,
        win_a: winA,
        draw,
        win_b: winB,
        quantity_a: quantityA,
        quantity_b: quantityB,
        result,
        pass_id: passId,
        winner_unit_id: passId,
        status: status as MatchStatus,
        source_row: sourceRow,
        raw_data: raw,
      })
    }

    if (!matches.length && !unresolvedRecords.some((record) => record.round_number === roundIndex + 1)) {
      errors.push(`Round ${roundIndex + 1}: không có Match nào.`)
    }
    rounds.push({ round_number: roundIndex + 1, matches })
  }

  const finalRound = rounds.find((round) => round.round_number === 4)
  if (finalRound) {
    const pairKeys = finalRound.matches.map((match) => [match.unit_a_id, match.unit_b_id].sort((a, b) => a - b).join(':'))
    const duplicates = pairKeys.filter((key, index) => pairKeys.indexOf(key) !== index)
    if (duplicates.length) errors.push('Round 4: có cặp Unit bị lặp Match.')
    const roundUnits = new Set(finalRound.matches.flatMap((match) => [match.unit_a_id, match.unit_b_id]))
    const expected = roundUnits.size * (roundUnits.size - 1) / 2
    if (finalRound.matches.length !== expected) {
      errors.push(`Round 4: có ${finalRound.matches.length} Match, nhưng ${roundUnits.size} Unit cần ${expected} cặp ở Single Match Round Robin.`)
    }
  }

  return {
    rounds,
    unresolvedRecords,
    errors,
    warnings,
    units: allUnits.size,
    totalMatches: rounds.reduce((sum, round) => sum + round.matches.length, 0),
  }
}
