import { api } from './api';
import { FileNode, OpenFile } from '../types/file';

export const fileService = {
  async getTree(): Promise<FileNode[]> {
    const res = await api.get<FileNode[]>('/files/tree');
    return res.data;
  },

  async readFile(path: string): Promise<OpenFile> {
    const res = await api.get<OpenFile>('/files/read', {
      params: { path },
    });
    return res.data;
  },

  async saveFile(path: string, content: string): Promise<{ success: boolean; bytes_written: number }> {
    const res = await api.post('/files/save', { path, content });
    return res.data;
  },

  async createFile(path: string, isDirectory: boolean = false): Promise<{ success: boolean; path: string; is_directory: boolean }> {
    const res = await api.post('/files/create', { path, is_directory: isDirectory });
    return res.data;
  },

  async deleteFile(path: string): Promise<{ success: boolean; path: string }> {
    const res = await api.delete('/files', { params: { path } });
    return res.data;
  },

  async renameFile(oldPath: string, newPath: string): Promise<{ success: boolean; old_path: string; new_path: string }> {
    const res = await api.post('/files/rename', { old_path: oldPath, new_path: newPath });
    return res.data;
  },

  async searchFiles(query: string, matchCase: boolean = false): Promise<{
    matches: Array<{
      path: string;
      line_number: number;
      line_content: string;
      match_start: number;
      match_end: number;
    }>;
    total_matches: number;
    files_scanned: number;
  }> {
    const res = await api.post('/files/search', { query, match_case: matchCase });
    return res.data;
  },

  async replaceInFiles(query: string, replacement: string, matchCase: boolean = false, paths?: string[]): Promise<{
    success: boolean;
    modified_files: string[];
    total_replacements: number;
  }> {
    const res = await api.post('/files/replace-in-files', {
      query,
      replacement,
      match_case: matchCase,
      paths,
    });
    return res.data;
  },
};
