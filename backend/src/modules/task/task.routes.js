const express = require('express');
const router = express.Router();

const taskController = require('./task.controller');
const authMiddleware = require('../../middleware/auth.middleware');

const { createTaskValidation, updateTaskValidation, updateTaskStatusValidation, taskIdValidation, projectIdValidation } = require('./task.validation');

// Reusable Joi validation middleware
const validate = (schema, property = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[property], {
            abortEarly: false,
            convert: true
        });

        if (error) {
            return res.status(400).json({
                status: 400,
                message: 'Validation failed',
                errors: error.details.map(detail => detail.message)
            });
        }

        req[property] = value;
        next();
    };
};

// Protect all Task routes
router.use(authMiddleware);

// Create Task
router.post('/', validate(createTaskValidation), taskController.createTask);

// Get All Tasks Of A Project
router.get('/project/:projectId', validate(projectIdValidation, 'params'), taskController.getProjectTasks);

// Get Single Task
router.get('/:taskId', validate(taskIdValidation, 'params'), taskController.getSingleTask);

// Update Task
router.patch('/:taskId', validate(taskIdValidation, 'params'), validate(updateTaskValidation), taskController.updateTask);

// Update Task Status
router.patch('/:taskId/status', validate(taskIdValidation, 'params'), validate(updateTaskStatusValidation),taskController.updateTaskStatus);

// Delete Task
router.delete('/:taskId', validate(taskIdValidation, 'params'), taskController.deleteTask);

module.exports = router;