// Makes user text safe to use inside a MongoDB $regex (so "(" or "." cannot break a search)
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
