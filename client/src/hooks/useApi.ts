import { useStore } from '../store/useStore';

const BASE = '/api';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error || res.statusText);
  }
  return res.json() as Promise<T>;
}

async function putJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error || res.statusText);
  }
  return res.json() as Promise<T>;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error || res.statusText);
  }
  return res.json() as Promise<T>;
}

export function useApi() {
  const { setScanResult, setSkills, setAgents, setCommands, setPlugins, setLoading } =
    useStore();

  const loadScan = async () => {
    const data = await fetchJson<Parameters<typeof setScanResult>[0]>(`${BASE}/scan`);
    setScanResult(data);
    return data;
  };

  const loadSkills = async () => {
    setLoading(true, 'skills');
    try {
      const data = await fetchJson<Parameters<typeof setSkills>[0]>(`${BASE}/skills`);
      setSkills(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const loadAgents = async () => {
    setLoading(true, 'agents');
    try {
      const data = await fetchJson<Parameters<typeof setAgents>[0]>(`${BASE}/agents`);
      setAgents(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const loadCommands = async () => {
    setLoading(true, 'commands');
    try {
      const data = await fetchJson<Parameters<typeof setCommands>[0]>(`${BASE}/commands`);
      setCommands(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const loadPlugins = async () => {
    setLoading(true, 'plugins');
    try {
      const data = await fetchJson<Parameters<typeof setPlugins>[0]>(`${BASE}/plugins`);
      setPlugins(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const loadConfig = async (type: 'claudemd' | 'settings') => {
    return fetchJson<{ content: string; exists: boolean }>(`${BASE}/config/${type}`);
  };

  const saveConfig = async (type: 'claudemd' | 'settings', content: string) => {
    return putJson<{ success: boolean }>(`${BASE}/config/${type}`, { content });
  };

  const saveSkill = async (name: string, content: string, filePath?: string) => {
    return putJson<{ success: boolean; filePath: string }>(`${BASE}/skills/${name}`, {
      content,
      filePath,
    });
  };

  const saveCommand = async (name: string, content: string) => {
    return putJson<{ success: boolean }>(`${BASE}/commands/${name}`, { content });
  };

  const togglePlugin = async (name: string, enabled: boolean) => {
    return postJson<{ success: boolean }>(`${BASE}/plugins/${name}/toggle`, { enabled });
  };

  const exportPreview = async (config: unknown) => {
    return postJson<{ files: unknown[]; totalFiles: number }>(`${BASE}/export/preview`, config);
  };

  const exportRun = async (config: unknown) => {
    return postJson<{ success: boolean; exported: string[]; targetDir: string }>(
      `${BASE}/export/run`,
      config
    );
  };

  const loadAll = async () => {
    await Promise.all([loadScan(), loadSkills(), loadAgents(), loadCommands(), loadPlugins()]);
  };

  return {
    loadScan,
    loadSkills,
    loadAgents,
    loadCommands,
    loadPlugins,
    loadConfig,
    saveConfig,
    saveSkill,
    saveCommand,
    togglePlugin,
    exportPreview,
    exportRun,
    loadAll,
  };
}
