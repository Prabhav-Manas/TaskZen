const Joi = require('joi');
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

// Create Task Validation
exports.createTaskValidation = Joi.object({
    taskTitle: Joi.string().trim().min(3).max(150).required(),
    description: Joi.string().trim().max(2000).allow('', null),
    project: Joi.string().pattern(objectIdPattern).required(),
    assignedTo: Joi.string().pattern(objectIdPattern).required(),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
    dueDate: Joi.date().iso().allow(null)
});

// Update Task Validation
exports.updateTaskValidation = Joi.object({
    taskTitle: Joi.string().trim().min(3).max(150),
    description: Joi.string().trim().max(2000).allow('', null),
    assignedTo: Joi.string().pattern(objectIdPattern),
    priority: Joi.string().valid('low', 'medium', 'high'),
    dueDate: Joi.date().iso().allow(null)
}).min(1);

// Update Task Status Validation
exports.updateTaskStatusValidation = Joi.object({
    status: Joi.string().valid('pending', 'in-progress', 'completed').required()
});

// Task ID / Project ID Validation
exports.taskIdValidation = Joi.object({
    taskId: Joi.string().pattern(objectIdPattern).required()
});

exports.projectIdValidation = Joi.object({
    projectId: Joi.string().pattern(objectIdPattern).required()
});