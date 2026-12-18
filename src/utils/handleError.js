// Traduce los errores del servicio y de Mongoose a respuestas HTTP (lo usan todos los controladores)
const handleError = (res, error) => {
  if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
  // P2.4 · Validaciones del modelo (Mongoose) → 400 con un mensaje por campo
  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({ error: "Datos inválidos", errors });
  }
  // P2.4 · Índice único repetido: dos peticiones a la vez pasaron el findByBooking → 409
  if (error.code === 11000) {
    return res.status(409).json({ error: "Esta reserva ya tiene una reseña" });
  }
  console.error(error);
  return res.status(500).json({ error: "Error interno del servidor" });
};

module.exports = handleError;
