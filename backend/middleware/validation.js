const Joi = require('joi');

// Validation schemas
const schemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string()
      .min(8)
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])'))
      .required()
      .messages({
        'string.pattern.base':
          'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      }),
    phone: Joi.string().pattern(new RegExp('^[0-9]{10,15}$')).optional().allow(''),
    dateOfBirth: Joi.date().max('now').optional().allow(''),
    address: Joi.string().max(500).optional().allow(''),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  createAppointment: Joi.object({
    doctorId: Joi.string().required(),
    date: Joi.string().required(),
    timeSlot: Joi.string()
      .pattern(new RegExp('^([01]?[0-9]|2[0-3]):[0-5][0-9]$'))
      .required(),
    notes: Joi.string().max(1000).optional().allow(''),
  }),

  updateAppointment: Joi.object({
    date: Joi.string().optional(),
    timeSlot: Joi.string()
      .pattern(new RegExp('^([01]?[0-9]|2[0-3]):[0-5][0-9]$'))
      .optional(),
    notes: Joi.string().max(1000).optional().allow(''),
  }),

  cancelAppointment: Joi.object({
    reason: Joi.string().max(500).optional().allow(''),
  }),
};

// Validation middleware factory
const validate = (schemaName) => {
  return (req, res, next) => {
    const schema = schemas[schemaName];

    if (!schema) {
      return res.status(500).json({
        success: false,
        message: 'Validation schema not found',
      });
    }

    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    req.body = value;
    next();
  };
};

module.exports = { validate, schemas };
