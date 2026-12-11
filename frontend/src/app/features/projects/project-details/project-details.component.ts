import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormGroup, FormBuilder, FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Project, ProjectMember } from 'src/app/core/models/project/project.model';
import { CreateTaskRequest, CreateTaskResponse, ProjectTasksResponse, SingleTaskResponse, Task, TaskPriority, TaskStatus, UpdateTaskRequest } from 'src/app/core/models/task/task.model';
import { LoaderService } from 'src/app/core/services/loader/loader.service';
import { PopUpService } from 'src/app/core/services/pop-up/pop-up.service';
import { ProjectService } from 'src/app/core/services/project/project.service';
import { TaskService } from 'src/app/core/services/task/task.service';



type TaskSortOption = 'newest' | 'oldest' | 'dueDate' | 'priority';

@Component({
  selector: 'app-project-details',
  templateUrl: './project-details.component.html',
  styleUrls: ['./project-details.component.css']
})
export class ProjectDetailsComponent implements OnInit{
  project!:Project
  private projectId!: string;
  private refreshSub!: Subscription;
  isModalOpen:boolean=false;
  taskForm!: FormGroup;
  tasks:Task[]=[];
  isTasksLoading:boolean=false;
  isTaskSubmitting:boolean=false;
  selectedMember: ProjectMember | null = null;

  // View Single Task Details
  isViewTaskModalOpen:boolean = false;
  isTaskDetailsLoading:boolean = false;
  selectedTask: Task | null = null;

  // Edit Task
  isEditTaskModalOpen = false;
  isTaskUpdating = false;
  editingTaskId: string | null = null;

  // Update Task Status
  isUpdatingTaskStatus = false;
  updatingTaskId: string | null = null;

  // DELETE TASK
  isDeleteTaskModalOpen = false;
  isDeletingTask = false;
  deletingTask: Task | null = null;

  // TASK STATUS FILTERING
  selectedStatus: 'all' | TaskStatus = 'all';

  // TASK PRIORITY FILTERING
  selectedPriority: 'all' | TaskPriority = 'all';

  // SEARCH TASK BY TITLE
  searchTaskTitle:string = '';

  // TASK SORTING
  selectedSort: TaskSortOption = 'newest';

  constructor(
    private route:ActivatedRoute, 
    private fb:FormBuilder, 
    private projectService:ProjectService, 
    private loaderService:LoaderService, 
    private router:Router, 
    private popupService:PopUpService,
    private taskService:TaskService){
      this.taskForm = this.fb.group({
        taskTitle: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
        description: ['', Validators.maxLength(2000)],
        assignedTo: ['', Validators.required],
        dueDate: [''],
        priority: ['medium', Validators.required]
      });
    }

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('id')!;

    if (this.projectId) {
      this.fetchProject();
    }

    this.refreshSub = this.projectService.projectRefresh$.subscribe(() => {
      this.fetchProject();
    });
  }

  fetchProject() {
    this.loaderService.show('Loading')
    this.projectService.getSingleProject(this.projectId).subscribe({
      next: (res) => {
        if (res.status === 200) {
          this.project = res.project;
          this.loaderService.hide();

          this.fetchProjectTasks();
        }
      },
      error: (err) => {
        console.log('Error fetching project:', err);
        this.loaderService.hide();
      }
    });
  }

  onClickEdit(event:Event){
    event.stopPropagation();
    this.projectService.emitEditProject(this.project);
  }

  onDeleteProject(project:Project){
    this.loaderService.show('Deleting');

    this.projectService.deleteProject(project._id).subscribe({next:(res:any)=>{
      if(res.status===200){
        this.loaderService.hide();
        this.popupService.show('Deleted', 'Project deleted successfully!', 'success')
        this.router.navigate(['/']);
      }
    }, error:(error)=>{
      console.log('Error in deleting project:=>', error);
      this.loaderService.hide();
      this.popupService.show('Error', 'Failed to delete project!', 'danger');
    }})
  }

  onAddMember(){
    this.projectService.emitEditProject(this.project);
  }

  onAddTask(member:ProjectMember){
    this.selectedMember = member;

    this.taskForm.reset({
      taskTitle:'',
      description:'',
      assignedTo:member._id,
      dueDate:'',
      priority:'medium'
    })

    this.isModalOpen=true;
  }

  closemodal(){
    this.isModalOpen=false;

    this.selectedMember = null;

    this.taskForm.reset({
      taskTitle:'',
      description:'',
      assignedTo:'',
      dueDate:'',
      priority:'medium'
    });
  }

  fetchProjectTasks(){
    if(!this.project._id) return;

    this.isTasksLoading = true;

    this.taskService.getProjectTasks(this.project._id).subscribe({next:(response:ProjectTasksResponse) => {
      this.tasks = response.data;
      this.isTasksLoading = false;

      console.log("Project Tasks:=>", this.tasks);
    }, error:(error) => {
      this.isTasksLoading = false;

      console.log("Error in feching project tasks:=>", error);

      this.popupService.show('Error', error.error?.message || 'Failed to fetch project tasks', 'danger');
    }})
  }

  onSubmitTask(){
    if(this.taskForm.invalid){
      this.taskForm.markAllAsTouched();
      return;
    }

    if(!this.project?._id){
      this.popupService.show('Error', 'Project information is unavailable.', 'danger');
      return;
    }

    if(this.isTaskSubmitting){
      return;
    }

    const formValue = this.taskForm.getRawValue();

    const taskData:CreateTaskRequest = {
      taskTitle: formValue.taskTitle.trim(),
      description: formValue.description.trim() || '',
      project: this.project._id,
      assignedTo: formValue.assignedTo,
      priority: formValue.priority,
      ...(formValue.dueDate ? {dueDate: formValue.dueDate} : {})
    };

    this.isTaskSubmitting = true;
    this.loaderService.show('Creating Task');

    this.taskService.createTask(taskData).subscribe({next:(response:CreateTaskResponse) => {
      this.isTaskSubmitting = false;
      this.loaderService.hide();

      if(response.status === 201){
        this.closemodal();

        this.popupService.show('Success', response.message, 'success');

        this.fetchProjectTasks();

        console.log("Created Task:=>", response.data);
      }
    }, error:(error) => {
      this.isTaskSubmitting = false;
      this.loaderService.hide();

      console.log("Task creation Error:=>", error);

      this.popupService.show('Error', error.error?.message || 'Failed to Create Task', 'danger');
    }})
  }

  onViewTask(taskId: string): void {
    this.selectedTask = null;
    this.isViewTaskModalOpen = true;
    this.isTaskDetailsLoading = true;

    this.taskService.getSingleTask(taskId).subscribe({next: (response: SingleTaskResponse) => {
        this.selectedTask = response.data;

        this.isTaskDetailsLoading = false;
      }, error: (error) => {
        this.isTaskDetailsLoading = false;

        console.log('Error fetching task details:', error);
        this.isViewTaskModalOpen = false;

        this.popupService.show('Error', error.error?.message || 'Failed to fetch task details.', 'danger');
      }
    });
  }

  closeViewTaskModal(): void {
    this.isViewTaskModalOpen = false;
    this.selectedTask = null;
  }

  onEditTask(task: Task): void {
    this.editingTaskId = task._id;

    this.taskForm.reset({
      taskTitle: task.taskTitle,
      description: task.description || '',
      assignedTo: task.assignedTo._id,
      dueDate: task.dueDate
        ? task.dueDate.substring(0, 10)
        : '',
      priority: task.priority
    });

    this.isEditTaskModalOpen = true;
  }

  onUpdateTask(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    if (!this.editingTaskId || this.isTaskUpdating) {
      return;
    }

    const formValue = this.taskForm.getRawValue();

    const taskData: UpdateTaskRequest = {
      taskTitle: formValue.taskTitle.trim(),
      description: formValue.description?.trim() || '',
      assignedTo: formValue.assignedTo,
      priority: formValue.priority,
      dueDate: formValue.dueDate || null
    };

    this.isTaskUpdating = true;
    this.loaderService.show('Updating Task');

    this.taskService.updateTask(this.editingTaskId, taskData).subscribe({next: (response) => {
        this.isTaskUpdating = false;
        this.loaderService.hide();

        if (response.status === 200) {
          this.closeEditTaskModal();

          this.popupService.show('Success', response.message, 'success');

          this.fetchProjectTasks();
        }
      }, error: (error) => {
        this.isTaskUpdating = false;
        this.loaderService.hide();

        console.log('Task update error:', error);

        this.popupService.show('Error', error.error?.message || 'Failed to update task.', 'danger');
      }
    });
  }

  closeEditTaskModal(): void {
    this.isEditTaskModalOpen = false;
    this.editingTaskId = null;

    this.taskForm.reset({
      taskTitle: '',
      description: '',
      assignedTo: '',
      dueDate: '',
      priority: 'medium'
    });
  }

  onUpdateTaskStatus(taskId: string, status: TaskStatus): void {
    if (this.isUpdatingTaskStatus) {
      return;
    }

    const task = this.tasks.find(item => item._id === taskId);

    if (!task || task.status === status) {
      return;
    }

    const previousStatus = task.status;

    this.isUpdatingTaskStatus = true;
    this.updatingTaskId = taskId;

    this.taskService.updateTaskStatus(taskId, { status }).subscribe({next: (response) => {
        this.isUpdatingTaskStatus = false;
        this.updatingTaskId = null;

        if (response.status === 200) {
          this.popupService.show('Success', response.message, 'success');

          this.fetchProjectTasks();
        }
      }, error: (error) => {
        this.isUpdatingTaskStatus = false;
        this.updatingTaskId = null;

        console.log('Task status update error:', error);

        this.popupService.show('Error', error.error?.message || 'Failed to update task status.', 'danger');
      }
    });
  }

  onDeleteTask(task: Task): void {
    this.deletingTask = task;
    this.isDeleteTaskModalOpen = true;
  }

  confirmDeleteTask(): void {
    if (!this.deletingTask || this.isDeletingTask) {
      return;
    }

    this.isDeletingTask = true;
    this.loaderService.show('Deleting Task');

    this.taskService.deleteTask(this.deletingTask._id).subscribe({next: (response) => {
        this.isDeletingTask = false;
        this.loaderService.hide();

        if (response.status === 200) {
          const deletedTaskId = this.deletingTask?._id;

          this.closeDeleteTaskModal();

          // Close the details modal if it is showing the deleted task.
          if (this.selectedTask?._id === deletedTaskId) {
            this.closeViewTaskModal();
          }

          this.popupService.show('Success', response.message, 'success');

          this.fetchProjectTasks();
        }
      }, error: (error) => {
        this.isDeletingTask = false;
        this.loaderService.hide();

        console.log('Task deletion error:', error);

        this.popupService.show('Error', error.error?.message || 'Failed to delete task.', 'danger');
      }
    });
  }

  closeDeleteTaskModal(): void {
    this.isDeleteTaskModalOpen = false;
    this.deletingTask = null;
  }

  // COMBINED TASK FILTERING
  get filteredTasks(): Task[] {
    const searchTerm = this.searchTaskTitle.trim().toLowerCase();

    const filtered = this.tasks.filter(task => {
      const matchesStatus = this.selectedStatus === 'all' || task.status === this.selectedStatus;

      const matchesPriority = this.selectedPriority === 'all' || task.priority === this.selectedPriority;

      const matchesSearch = task.taskTitle.toLowerCase().includes(searchTerm);

      return matchesStatus && matchesPriority && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      switch (this.selectedSort) {
        case 'newest':
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();

        case 'oldest':
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();

        case 'dueDate':
          return new Date(a.dueDate || '9999-12-31').getTime() - new Date(b.dueDate || '9999-12-31').getTime();

        case 'priority': {
          const priorityOrder: Record<TaskPriority, number> = {
            high: 3,
            medium: 2,
            low: 1
          };

          return priorityOrder[b.priority] - priorityOrder[a.priority];
        }

        default:
          return 0;
      }
    });
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe(); // prevent memory leak
  }
}
