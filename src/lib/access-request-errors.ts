type SignupError = { code?: string | undefined; name?: string | undefined };

export function accessRequestError(error: SignupError): string {
  if (error.code === "weak_password" || error.name === "AuthWeakPasswordError") {
    return "Dit wachtwoord is te zwak of komt voor in bekende datalekken. Kies een langer, uniek wachtwoord dat u nergens anders gebruikt, bijvoorbeeld een wachtwoordzin met meerdere willekeurige woorden.";
  }
  return "Aanvraag kon niet worden verstuurd. Probeer het later opnieuw.";
}