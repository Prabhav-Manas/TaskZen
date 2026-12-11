import { Injectable } from '@angular/core';
import { ApiService } from '../api/api.service';
import { CreateTaskRequest, CreateTaskResponse, DeleteTaskResponse, ProjectTasksResponse, SingleTaskResponse, UpdateTaskRequest, UpdateTaskResponse, UpdateTaskStatusRequest, UpdateTaskStatusResponse } from '../../models/task/task.model';

@Injectable({
  providedIn: 'root'
})
export class TaskService {

  constructor(private api:ApiService) { }

  // CREATE TASK
  createTask(data:CreateTaskRequest){
    return this.api.post<CreateTaskResponse>('tasks', data);
  }

  // GET ALL TASKS OF A PROJECT
  getProjectTasks(projectId:string){
    return this.api.get<ProjectTasksResponse>(`tasks/project/${projectId}`);
  }

  // GET A SINGLE TASK
  getSingleTask(taskId:string){
    return this.api.get<SingleTaskResponse>(`tasks/${taskId}`);
  }

  // UPDATE TASK DETAILS
  updateTask(taskId:string, data:UpdateTaskRequest){
    return this.api.patch<UpdateTaskResponse>(`tasks/${taskId}`, data);
  }

  // UPDATE TASK STATUS
  updateTaskStatus(taskId:string, data:UpdateTaskStatusRequest){
    return this.api.patch<UpdateTaskStatusResponse>(`tasks/${taskId}/status`, data);
  }

  // DELETE TASK
  deleteTask(taskId:string){
    return this.api.delete<DeleteTaskResponse>(`tasks/${taskId}`);
  }
}
