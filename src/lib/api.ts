interface ScriptVersion {
  id: string;
  version: number;
  content: string;
  changeNote: string;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
}

interface ScriptError {
  id: string;
  errorMessage: string;
  version: number | null;
  fixed: boolean;
  fixDescription: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export async function fetchScriptVersions(scriptId: string): Promise<ScriptVersion[]> {
  const res = await fetch(`/api/admin/scripts/${scriptId}/versions`);
  if (!res.ok) throw new Error('Failed to fetch versions');
  return await res.json();
}

export async function fetchScriptErrors(scriptId: string): Promise<ScriptError[]> {
  const res = await fetch(`/api/admin/scripts/${scriptId}/errors`);
  if (!res.ok) throw new Error('Failed to fetch errors');
  return await res.json();
}
