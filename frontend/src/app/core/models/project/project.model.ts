export interface ProjectMember {
  _id: string;
  fullname: string;
  email: string;
}

export interface Project {
  _id: string;
  name: string;
  description?: string;
  status?: string;
  members: ProjectMember[];
  owners?: any;
  color: string;
  totalTasks: number;
  completedTasks: number;
  createdAt?: string;
  updatedAt?: string;
}
