const taskService = require('./task.service');

// Create Task
exports.createTask = async (req, res, next) => {
    try {
        const task = await taskService.createTaskService(
            req.body,
            req.user.id
        );

        return res.status(201).json({
            status: 201,
            message: 'Task created successfully',
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// Get All Tasks Of A Project
exports.getProjectTasks = async (req, res, next) => {
    try {
        const tasks = await taskService.getProjectTasksService(
            req.params.projectId,
            req.user.id
        );

        return res.status(200).json({
            status: 200,
            message: 'Tasks fetched successfully',
            data: tasks
        });
    } catch (error) {
        next(error);
    }
};

// Get Single Task
exports.getSingleTask = async (req, res, next) => {
    try {
        const task = await taskService.getSingleTaskService(
            req.params.taskId,
            req.user.id
        );

        return res.status(200).json({
            status: 200,
            message: 'Task fetched successfully',
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// Update Task
exports.updateTask = async (req, res, next) => {
    try {
        const task = await taskService.updateTaskService(
            req.params.taskId,
            req.body,
            req.user.id
        );

        return res.status(200).json({
            status: 200,
            message: 'Task updated successfully',
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// Update Task Status
exports.updateTaskStatus = async (req, res, next) => {
    try {
        const { status } = req.body;

        const task = await taskService.updateTaskStatusService(
            req.params.taskId,
            status,
            req.user.id
        );

        return res.status(200).json({
            status: 200,
            message: 'Task status updated successfully',
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// Delete Task
exports.deleteTask = async (req, res, next) => {
    try {
        await taskService.deleteTaskService(
            req.params.taskId,
            req.user.id
        );

        return res.status(200).json({
            status: 200,
            message: 'Task deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};