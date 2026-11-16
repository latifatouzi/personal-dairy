// Un identifiant d'adresse n'est valable que s'il ne contient que des chiffres
export function parseId(value) {
  return /^\d{1,15}$/.test(value) ? Number(value) : null
}

export function sendInvalid(res, errors) {
  return res.status(400).json({ error: 'Please check the form.', fields: errors })
}