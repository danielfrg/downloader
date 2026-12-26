/** Only what a folder can have: lowercase letters and numbers, with single dashes between them. */
export const toFolder = (text: string) => whileTyping(text).replace(/-$/, "");

/** The same, but it can end with a dash, because more can come after it. */
export function whileTyping(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f']/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 100);
}
