/** A picture description from the dashboard (`<pictureField>Alt`): trimmed; blank or missing means none. Read-only: the app never writes it. */
export function altText(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}
