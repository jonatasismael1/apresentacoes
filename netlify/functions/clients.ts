import { getStore } from '@netlify/blobs';

const STORE_NAME = 'dbe-presentations';
const STORE_KEY = 'clients-v1';

interface ClientRecord {
  id: string;
  name?: string;
  segment?: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
  [key: string]: unknown;
}

interface ClientsState {
  clients: ClientRecord[];
  updatedAt: string;
}

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

const isRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

const isClient = (value: unknown): value is ClientRecord => (
  isRecord(value) && typeof value.id === 'string'
);

const getClientTime = (client: ClientRecord) => (
  new Date(client.updatedAt || client.createdAt || 0).getTime()
);

const normalizeClient = (client: ClientRecord): ClientRecord => {
  const now = new Date().toISOString();
  return {
    ...client,
    createdAt: client.createdAt || now,
    updatedAt: client.updatedAt || client.createdAt || now,
  };
};

const mergeClients = (existing: ClientRecord[], incoming: ClientRecord[]) => {
  const byId = new Map<string, ClientRecord>();

  existing.map(normalizeClient).forEach(item => {
    byId.set(item.id, item);
  });

  incoming.map(normalizeClient).forEach(item => {
    const current = byId.get(item.id);
    if (!current || getClientTime(item) >= getClientTime(current)) {
      byId.set(item.id, item);
    }
  });

  return Array.from(byId.values())
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
};

const getState = async (): Promise<ClientsState> => {
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  const stored = await store.get(STORE_KEY, { type: 'json' });

  if (isRecord(stored) && Array.isArray(stored.clients)) {
    return {
      clients: stored.clients.filter(isClient).map(normalizeClient),
      updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : new Date().toISOString(),
    };
  }

  return {
    clients: [],
    updatedAt: new Date().toISOString(),
  };
};

const saveState = async (clients: ClientRecord[]) => {
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  const state = {
    clients,
    updatedAt: new Date().toISOString(),
  };
  await store.setJSON(STORE_KEY, state);
  return state;
};

export default async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: jsonHeaders });
  }

  if (request.method === 'GET') {
    const state = await getState();
    return Response.json(state.clients, { headers: jsonHeaders });
  }

  if (request.method === 'POST') {
    const body: unknown = await request.json();
    const incoming = Array.isArray(body) ? body.filter(isClient) : isClient(body) ? [body] : [];

    if (incoming.length === 0) {
      return Response.json({ status: 'error', message: 'Payload invalido' }, {
        status: 400,
        headers: jsonHeaders,
      });
    }

    const current = await getState();
    const nextClients = mergeClients(current.clients, incoming);
    const nextState = await saveState(nextClients);

    return Response.json({
      status: 'ok',
      updatedAt: nextState.updatedAt,
      count: nextState.clients.length,
    }, { headers: jsonHeaders });
  }

  return Response.json({ status: 'error', message: 'Metodo nao permitido' }, {
    status: 405,
    headers: jsonHeaders,
  });
};

export const config = {
  path: '/api/clients',
};
