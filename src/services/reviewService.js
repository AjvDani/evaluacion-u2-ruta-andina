const bookingRepository = require("../repositories/bookingRepository");
const reviewRepository = require("../repositories/reviewRepository");
const tourRepository = require("../repositories/tourRepository");
const httpError = require("../utils/httpError");

// POST /api/reviews: crear en MongoDB validando PostgreSQL
const createReview = async (userId, { bookingId, rating, comment, tags } = {}) => {
  // P2.2 · No hay FK entre las dos bases: estas reglas las garantiza el servicio
  const booking = await bookingRepository.findByIdWithUser(bookingId);
  if (!booking) throw httpError(404, "La reserva no existe");
  if (booking.userId !== userId) throw httpError(403, "La reserva no es tuya");
  if (!booking.tourId) throw httpError(409, "La reserva no tiene tour");
  if (await reviewRepository.findByBooking(booking.id)) throw httpError(409, "Esta reserva ya tiene una reseña");

  return reviewRepository.create({
    bookingId: booking.id,
    userId, // sale del token, nunca del body
    travelerName: booking.user.name, // copia del nombre desde PostgreSQL
    tour: booking.tourId, // el String de PostgreSQL vuelve a ser ObjectId
    rating,
    comment,
    tags,
  });
};

// GET /api/tours/:id/reviews?page=1&limit=10&sort=-createdAt
const SORTABLE_FIELDS = ["createdAt", "rating"];
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// "2" → 2; vacío → valor por defecto; "0", "-1", "abc" → 400
const toPositiveInt = (value, name, fallback) => {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw httpError(400, `${name} debe ser un entero positivo`);
  return n;
};

const listTourReviews = async (tourId, query = {}) => {
  // P3.3 · 1) El tour: formato válido y existente
  if (!tourRepository.isValidId(tourId)) throw httpError(400, "Id de tour inválido");
  if (!(await tourRepository.existsById(tourId))) throw httpError(404, "El tour no existe");

  // 2) Página y límite (limit se recorta a MAX_LIMIT)
  const page = toPositiveInt(query.page, "page", 1);
  const limit = Math.min(toPositiveInt(query.limit, "limit", DEFAULT_LIMIT), MAX_LIMIT);

  // 3) Orden: "-createdAt" → campo createdAt, descendente
  const sort = String(query.sort ?? "-createdAt");
  const sortField = sort.replace(/^-/, "");
  const sortOrder = sort.startsWith("-") ? -1 : 1;
  if (!SORTABLE_FIELDS.includes(sortField)) {
    throw httpError(400, `Solo se puede ordenar por: ${SORTABLE_FIELDS.join(", ")}`);
  }

  // 4) Página y total EN PARALELO: ninguna consulta depende de la otra
  const [data, total] = await Promise.all([
    reviewRepository.findPageByTour(tourId, { sortField, sortOrder, skip: (page - 1) * limit, limit }),
    reviewRepository.countByTour(tourId),
  ]);
  return { data, total, page, limit, pages: Math.ceil(total / limit) };
};

module.exports = { createReview, listTourReviews };
