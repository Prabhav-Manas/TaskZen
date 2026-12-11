const Task = require('./task.model');

// CREATE TASK
exports.createTask = async(taskData) => {
    return await Task.create(taskData);
}

// FIND TASK BY ID
exports.findTaskById = async(taskId) => {
    return await Task.findById(taskId).populate('project', 'name status').populate('assignedTo','fullname email').populate('createdBy', 'fullname email');
}

// FIND ALL TASKS OFA PROJECT
exports.findTaskByProject = async(projectId) => {
    return await Task.find({project: projectId}).populate('assignedTo', 'fullname email').populate('createdBy', 'fullname email').sort({createdAt: -1});
}

// FIND TASK ASSIGNED TO A USER
exports.findTasksByAssignee = async(userId) => {
    return (await Task.find({assignedTo: userId}).populate('project', 'name status').populate('createdBy', 'fullname email')).toSorted({createdAt: -1});
}

// UPDATE TASK
exports.updateTask = async(taskId, updateData) => {
    return await Task.findByIdAndUpdate(
        taskId,
        {$set: updateData},
        {
            new:true,
            runValidators:true
        }
    ).populate('project', 'name status').populate('assignedTo', 'fullname email').populate('createdBy', 'fullname email');
}

// UPDATE TASK STATUS
exports.updateTaskStatus = async(taskId, status) => {
    return await Task.findByIdAndUpdate(
        taskId,
        {$set: {status}},
        {
            new:true,
            runValidators:true
        }
    );
}

// DELETE TASK
exports.deleteTask = async(taskId) => {
    return await Task.findByIdAndDelete(taskId);
}

// DELETE ALL TASKS Of A PROJECT
exports.deleteTasksByProject = async(projectId) => {
    return await Task.deleteMany({project: projectId});
}