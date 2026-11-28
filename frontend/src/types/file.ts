export interface FileNode {
  name: string;
  path: string;
  is_directory: boolean;
  size?: number;
  children?: FileNode[];
}

export interface OpenFile {
  path: string;
  name: string;
  content: string;
  language: string;
  isDirty?: boolean;
}
