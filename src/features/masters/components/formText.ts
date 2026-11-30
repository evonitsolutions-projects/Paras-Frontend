/** Trimmed text value of a named form control. */
export const formText = (form: HTMLFormElement, name: string): string =>
  String(new FormData(form).get(name) ?? '').trim();
