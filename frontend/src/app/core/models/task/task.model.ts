export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskStatus = 'pending' | 'in-progress' | 'completed';

export interface TaskUser {
  _id: string;
  fullname: string;
  email: string;
}

export interface Task {
  _id: string;
  taskTitle: string;
  description?: string;
  project: string | {
    _id: string;
    name: string;
    status?: string;
  };
  assignedTo: TaskUser;
  createdBy: TaskUser;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTaskRequest {
  taskTitle: string;
  description?: string;
  project: string;
  assignedTo: string;
  priority: TaskPriority;
  dueDate?: string | null;
}

export interface CreateTaskResponse{
  status: number,
  message: string,
  data: CreatedTask
}

export interface CreatedTask{
  _id:string,
  taskTitle:string,
  description:string,
  project:string,
  assignedTo:string,
  createdBy:string,
  priority:TaskPriority,
  status:TaskStatus,
  dueDate:string | null,
  createdAt:string,
  updatedAt:string
}

export interface ProjectTasksResponse{
  status:number,
  message:string,
  data:Task[]
}

export interface SingleTaskResponse{
  status:number,
  message:string,
  data:Task
}

export interface UpdateTaskRequest {
  taskTitle?: string;
  description?: string;
  assignedTo?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface UpdateTaskResponse{
  status:number,
  message:string,
  data:Task
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export interface UpdateTaskStatusResponse{
  status:number,
  message:string,
  data:CreatedTask
}

export interface DeleteTaskResponse{
  status:number,
  message:string
}