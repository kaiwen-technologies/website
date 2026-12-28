/** Mail apps expect %20 for spaces and CRLF line breaks, so URLSearchParams cannot be used. */
export const mailto = (address: string, subject: string, body: string) =>
  `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`;
