export interface Project {
  id: number;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectFile {
  id: number;
  projectId: number;
  name: string;
  language: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectWithFiles extends Project {
  files: ProjectFile[];
}

export interface CreateProjectBody {
  name: string;
  description?: string;
}

export interface CreateProjectFileBody {
  name: string;
  language: string;
  content?: string;
}

export interface UpdateProjectFileBody {
  name?: string;
  content?: string;
  language?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}
