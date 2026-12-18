// REPOSITORIO de reseñas · MongoDB
// Es el ÚNICO archivo que usa el modelo Review: la sintaxis de MongoDB ($in, sort, skip, limit) solo se escribe aquí.
const Review = require("../models/review");

// P2.1 · create ejecuta las validaciones del modelo
const create = (data) => Review.create(data);

// Una reseña por reserva (bookingId es único): sirve para responder 409 antes de crear
const findByBooking = (bookingId) => Review.findOne({ bookingId });

// P3.1 · Una página de reseñas de un tour: filtra → ordena → salta → limita (sin __v ni userId)
const findPageByTour = (tourId, { sortField, sortOrder, skip, limit }) => {
  const sort = { [sortField]: sortOrder };
  if (sortField === "rating") sort._id = -1; // desempate: orden estable entre páginas
  return Review.find({ tour: tourId }).sort(sort).skip(skip).limit(limit).select("-__v -userId");
};

// P3.2 · Total con el MISMO filtro, para calcular las páginas
const countByTour = (tourId) => Review.countDocuments({ tour: tourId });

module.exports = { create, findByBooking, findPageByTour, countByTour };
