const createError = require('http-errors');

const Task = require('./task.model');
const taskRepository = require('./task.repository');
const projectRepository = require('../project/project.repository');
const User = require('../user/user.model');

// Check if a User belogs to a Project
const isProjectMember = (project, userId) => {
    const isOwner = String(project.owner) === String(userId);

    const isMember = project.members.some((member) => {
        return String(member._id || member) === String(userId);
    });

    return isOwner || isMember;
}

// Fetch project and verify user access
const getAuthorizedProject = async (projectId, userId) => {
    const project = await projectRepository.findProjectById(projectId);

    if (!project) {
        throw createError(404, 'Project not found');
    }

    if (!isProjectMember(project, userId)) {
        throw createError(403, 'You are not authorized to access this project');
    }

    return project;
};

// Fetch task and verify project access
const getAuthorizedTask = async (taskId, userId) => {
    const task = await taskRepository.findTaskById(taskId);

    if (!task) {
        throw createError(404, 'Task not found');
    }

    const projectId = task.project?._id || task.project;

    const project = await getAuthorizedProject(projectId, userId);

    return { task, project };
};

// Create Task Service
exports.createTaskService = async (data, userId) => {
    const { project, assignedTo, taskTitle, description, priority, dueDate } = data;

    // Verify project and requester access
    const existingProject = await getAuthorizedProject(project, userId);

    // Verify assigned user exists
    const assignedUser = await User.findById(assignedTo);

    if (!assignedUser) {
        throw createError(404, 'Assigned user not found');
    }

    // Verify assigned user belongs to project
    const isAssignedMember = existingProject.members.some(member => {
        return String(member._id || member) === String(assignedTo);
    });

    const isAssignedOwner = String(existingProject.owner) === String(assignedTo);

    if (!isAssignedMember && !isAssignedOwner) {
        throw createError(400, 'Assigned user must belong to this project');
    }

    // Create task
    const task = await taskRepository.createTask({
        taskTitle,
        description,
        project,
        assignedTo,
        createdBy: userId,
        priority,
        dueDate
    });

    return task;
};

// Get All Tasks Of A Project
exports.getProjectTasksService = async (projectId, userId) => {
    await getAuthorizedProject(projectId, userId);

    return await taskRepository.findTaskByProject(projectId);
};

// Get Single Task
exports.getSingleTaskService = async (taskId, userId) => {
    const { task } = await getAuthorizedTask(taskId, userId);

    return task;
};

// Update Task Details
exports.updateTaskService = async (taskId, data, userId) => {
    const { task, project } = await getAuthorizedTask(taskId, userId);

    const isOwner = String(project.owner) === String(userId);

    const isCreator = String(task.createdBy._id || task.createdBy) === String(userId);

    if (!isOwner && !isCreator) {
        throw createError(403, 'You are not authorized to update this task');
    }

    // Validate new assignee if provided
    if (data.assignedTo) {
        const isMember = project.members.some(member => {
            return String(member._id || member) === String(data.assignedTo);
        });

        const isProjectOwner = String(project.owner) === String(data.assignedTo);

        if (!isMember && !isProjectOwner) {
            throw createError(400, 'Assigned user must belong to this project');
        }

        const assignedUser = await User.findById(data.assignedTo);

        if (!assignedUser) {
            throw createError(404, 'Assigned user not found');
        }
    }

    return await taskRepository.updateTask(taskId, data);
};

// Update Task Status
exports.updateTaskStatusService = async (taskId, status, userId) => {
    const { task, project } = await getAuthorizedTask(taskId, userId);

    const isOwner = String(project.owner) === String(userId);

    const isAssignee = String(task.assignedTo._id || task.assignedTo) === String(userId);

    if (!isOwner && !isAssignee) {
        throw createError(403, 'You are not authorized to update this task status');
    }

    return await taskRepository.updateTaskStatus(taskId, status);
};

// Delete Task
exports.deleteTaskService = async (taskId, userId) => {
    const { task, project } = await getAuthorizedTask(taskId, userId);

    const isOwner = String(project.owner) === String(userId);

    const isCreator = String(task.createdBy._id || task.createdBy) === String(userId);

    if (!isOwner && !isCreator) {
        throw createError(403, 'You are not authorized to delete this task');
    }

    return await taskRepository.deleteTask(taskId);
};