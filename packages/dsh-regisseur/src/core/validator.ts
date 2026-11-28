/**
 * Deterministic Closed `StudioTailToolSchema` Validator (`studio_call_tool`).
 * Accepts a normal `args` JSON object directly, with `argsJson` string fallback.
 */
import type {
  StudioTailToolPropertySchema,
  StudioTailToolSchema,
} from '../shared/types.ts'

export type TailToolValidationResult =
  | {
      readonly ok: true
      readonly value: Record<string, unknown>
    }
  | {
      readonly ok: false
      readonly code: 'REGISSEUR_INVALID_ARGS_JSON' | 'REGISSEUR_INVALID_TOOL_ARGS'
      readonly message: string
      readonly violations: readonly string[]
      readonly expectedSchema: StudioTailToolSchema
    }

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function describeType(v: unknown): string {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  if (typeof v === 'number' && !Number.isFinite(v)) return 'non-finite number'
  return typeof v
}

function validateScalarType(
  expectedType: 'string' | 'number' | 'integer' | 'boolean',
  value: unknown,
): boolean {
  switch (expectedType) {
    case 'string':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number' && Number.isFinite(value)
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value)
    case 'boolean':
      return typeof value === 'boolean'
  }
}

function validateProperty(
  path: string,
  prop: StudioTailToolPropertySchema,
  value: unknown,
  violations: string[],
): void {
  if (prop.type === 'array') {
    if (!Array.isArray(value)) {
      violations.push(`Property "${path}": expected array, got ${describeType(value)}`)
      return
    }
    if (prop.items) {
      for (let i = 0; i < value.length; i++) {
        const item = value[i]
        const itemPath = `${path}[${i}]`
        if (!validateScalarType(prop.items.type, item)) {
          violations.push(
            `Property "${itemPath}": expected ${prop.items.type}, got ${describeType(item)}`,
          )
          continue
        }
        if (prop.items.enum && typeof item === 'string' && !prop.items.enum.includes(item)) {
          violations.push(
            `Property "${itemPath}": value "${item}" not in enum [${prop.items.enum.join(', ')}]`,
          )
        }
      }
    }
    return
  }

  if (!validateScalarType(prop.type, value)) {
    violations.push(`Property "${path}": expected ${prop.type}, got ${describeType(value)}`)
    return
  }

  if (prop.enum && typeof value === 'string' && !prop.enum.includes(value)) {
    violations.push(
      `Property "${path}": value "${value}" not in enum [${prop.enum.join(', ')}]`,
    )
  }

  if (typeof value === 'number') {
    if (prop.minimum !== undefined && value < prop.minimum) {
      violations.push(`Property "${path}": value ${value} is less than minimum ${prop.minimum}`)
    }
    if (prop.maximum !== undefined && value > prop.maximum) {
      violations.push(`Property "${path}": value ${value} exceeds maximum ${prop.maximum}`)
    }
  }
}

export function validateTailToolArgs(
  schema: StudioTailToolSchema,
  rawArgs: unknown,
  rawArgsJson?: unknown,
): TailToolValidationResult {
  let candidate: Record<string, unknown>

  const hasNonEmptyArgsJson = typeof rawArgsJson === 'string' && rawArgsJson.trim() !== ''
  if (isPlainObject(rawArgs) && (Object.keys(rawArgs).length > 0 || !hasNonEmptyArgsJson)) {
    candidate = rawArgs
  } else if (hasNonEmptyArgsJson) {
    let parsed: unknown
    try {
      parsed = JSON.parse(rawArgsJson)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      return {
        ok: false,
        code: 'REGISSEUR_INVALID_ARGS_JSON',
        message: `Invalid JSON in argsJson: ${msg}. Prefer passing a plain JSON object in "args".`,
        violations: [`Invalid JSON in argsJson: ${msg}`],
        expectedSchema: schema,
      }
    }
    if (!isPlainObject(parsed)) {
      return {
        ok: false,
        code: 'REGISSEUR_INVALID_TOOL_ARGS',
        message: 'Decoded argsJson must be a JSON object',
        violations: ['Expected args object'],
        expectedSchema: schema,
      }
    }
    candidate = parsed
  } else if (rawArgs === undefined && schema.required.length === 0) {
    candidate = {}
  } else {
    return {
      ok: false,
      code: 'REGISSEUR_INVALID_TOOL_ARGS',
      message: `Expected "args" object matching schema (required: [${schema.required.join(', ')}])`,
      violations: ['Expected args object'],
      expectedSchema: schema,
    }
  }

  const violations: string[] = []
  const allowedKeys = Object.keys(schema.properties)
  const allowedSet = new Set(allowedKeys)

  for (const key of Object.keys(candidate)) {
    if (!allowedSet.has(key)) {
      const allowedLabel = allowedKeys.length > 0 ? allowedKeys.join(', ') : '(none)'
      violations.push(`Unknown property "${key}"; allowed: ${allowedLabel}`)
    }
  }

  for (const reqKey of schema.required) {
    const v = candidate[reqKey]
    if (v === undefined || v === null) {
      violations.push(`Missing required property "${reqKey}"`)
    }
  }

  const cleaned: Record<string, unknown> = {}
  for (const key of allowedKeys) {
    const val = candidate[key]
    if (val === undefined) continue
    if (val === null) {
      // If required, already flagged above; if optional, explicit null violates scalar/array type
      if (!schema.required.includes(key)) {
        const prop = schema.properties[key]!
        violations.push(`Property "${key}": expected ${prop.type}, got null`)
      }
      continue
    }
    const prop = schema.properties[key]!
    validateProperty(key, prop, val, violations)
    cleaned[key] = val
  }

  if (violations.length > 0) {
    return {
      ok: false,
      code: 'REGISSEUR_INVALID_TOOL_ARGS',
      message: `Invalid tool arguments (${violations.length} violation${violations.length === 1 ? '' : 's'}): ${violations.join('; ')}`,
      violations,
      expectedSchema: schema,
    }
  }

  return {
    ok: true,
    value: cleaned,
  }
}
