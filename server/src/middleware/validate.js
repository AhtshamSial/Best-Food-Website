import { AppError } from '../utils/AppError.js'

// validate({ body, query, params }) checks the request with zod schemas.
// Clean, converted values are placed on req.valid (we never use raw req.body in controllers).
export const validate = (schemas) => (req, res, next) => {
  const valid = {}

  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue

    const result = schemas[key].safeParse(req[key])
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      throw new AppError(400, details[0].message, details)
    }
    valid[key] = result.data
  }

  req.valid = valid
  next()
}
