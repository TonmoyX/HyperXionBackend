/**
 * Markdown is stored as plain text and rendered + sanitized by the frontends.
 * The API strips raw <script>/<iframe>/<style> blocks and inline event handlers on write
 * as defense in depth so unrestricted HTML/JS never persists.
 */
export function cleanMarkdown(input: string | null | undefined): string | null | undefined {
  if (input === undefined || input === null) return input;
  return input
    .replace(/<\s*(script|iframe|object|embed|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|style)[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}
