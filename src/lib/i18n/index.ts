import { esDict, type Dictionary } from './es'
import { enDict } from './en'

export type Locale = 'es' | 'en'
export type { Dictionary }

export function getDictionary(locale: Locale = 'es'): Dictionary {
  return locale === 'en' ? enDict : esDict
}
