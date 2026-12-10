export const minimumPasswordLength = 8;
export const passwordRequirements = "Use 8 or more characters with a letter, a number, and a special character.";

export function isValidNewPassword(password: string) {
  return Array.from(password).length >= minimumPasswordLength
    && /\p{L}/u.test(password)
    && /\p{Nd}/u.test(password)
    && /[\p{P}\p{S}]/u.test(password);
}
